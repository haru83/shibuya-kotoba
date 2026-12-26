(function () {
  const THREE = window.THREE;

  const BREED_SKILLS = {
    shiba: {
      nameJa: '言霊突進', nameKo: '언령 돌진',
      dmgMult: 1.4, color: 0x8fb4c2, stunSec: 0.6, healHp: 0, bonusYen: 0
    },
    poodle: {
      nameJa: 'ラッキースター', nameKo: '럭키 스타 볼트',
      dmgMult: 1.25, color: 0xe9b44c, stunSec: 0.4, healHp: 0, bonusYen: 48
    },
    beagle: {
      nameJa: '追跡ブレイク', nameKo: '추적 브레이크',
      dmgMult: 1.3, color: 0x8fc79b, stunSec: 1.5, healHp: 0, bonusYen: 0
    },
    pomeranian: {
      nameJa: 'ふわふわヒール', nameKo: '솜사탕 힐 버스트',
      dmgMult: 1.15, color: 0xff8fab, stunSec: 0.5, healHp: 18, bonusYen: 0
    }
  };

  let voiceLines = [];
  let decks = {};
  let bubbleEl = null;
  let bubbleTimer = 0;
  let bubbleCategory = null;

  let autoAtkCd = 2.8;
  let commandCd = 0;
  let feedBuffTimer = 0;
  const FEED_BUFF_SEC = 90;
  // Cycle 613: re-feeding only resets the timer to 90s (no stacking),
  // so with most of the buff left and bond already maxed a snack buys
  // almost nothing. Below this remaining time the extension is real.
  const FEED_NO_BENEFIT_REMAINING_SEC = 60;
  function petFeedNoBenefitDecision(remainingSec, bondLevel) {
    const remaining = Number.isFinite(Number(remainingSec)) ? Math.max(0, Number(remainingSec)) : 0;
    const level = Number.isFinite(Number(bondLevel)) ? Number(bondLevel) : 1;
    return {
      blocked: remaining >= FEED_NO_BENEFIT_REMAINING_SEC && level >= 6,
      remainingSec: Math.ceil(remaining),
      extensionSec: Math.max(0, Math.ceil(FEED_BUFF_SEC - remaining))
    };
  }
  let lunge = null; // { startX, startZ, targetX, targetZ, t, dur, hitApplied, isSpecial, onImpact }

  function createShuffledDeck(items) {
    let pool = [];
    let lastId = null;
    function refill() {
      pool = items.slice();
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp;
      }
      if (pool.length > 1 && pool[pool.length - 1].id === lastId) {
        const tmp = pool[0]; pool[0] = pool[pool.length - 1]; pool[pool.length - 1] = tmp;
      }
    }
    return {
      next() {
        if (!items.length) return null;
        if (!pool.length) refill();
        const picked = pool.pop();
        lastId = picked.id;
        return picked;
      }
    };
  }

  function rebuildDecks() {
    const byCat = { study: [], attack: [], feed: [], cheer: [] };
    for (const l of voiceLines) {
      if (byCat[l.category]) byCat[l.category].push(l);
    }
    // Study talk mixes study + cheer phrases for rich non-repeating learning!
    // Cycle 16 bond level-up lines reuse feed+cheer recordings (no new audio).
    decks = {
      study: createShuffledDeck(byCat.study.concat(byCat.cheer)),
      attack: createShuffledDeck(byCat.attack),
      feed: createShuffledDeck(byCat.feed),
      cheer: createShuffledDeck(byCat.cheer),
      bond: createShuffledDeck(byCat.feed.concat(byCat.cheer))
    };
  }

  function loadVoices() {
    return fetch('data/pet_voices.json')
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (json && Array.isArray(json.lines) && json.lines.length) {
          voiceLines = json.lines;
          rebuildDecks();
        }
      })
      .catch(() => {});
  }

  function init(fxLayer) {
    loadVoices();
    if (bubbleEl && bubbleEl.parentNode) bubbleEl.parentNode.removeChild(bubbleEl);
    if (fxLayer) {
      bubbleEl = document.createElement('div');
      bubbleEl.id = 'pet-study-bubble';
      bubbleEl.className = 'pet-study-bubble hidden';
      fxLayer.appendChild(bubbleEl);
    }
  }

  function getActiveBreed() {
    const Study = window.KotobaStudy;
    return (Study && Study.profile && Study.profile.activeCharacter) || 'shiba';
  }

  // Cycle 16 pet bond: level comes from the study profile (derived
  // from pts there); pet-system only reads it for combat scaling.
  function getBondLevel() {
    const Study = window.KotobaStudy;
    if (Study && Study.getPetBond) return Study.getPetBond(getActiveBreed()).level || 1;
    return 1;
  }
  function bondDamageMult(level) {
    const lv = Math.max(1, Math.min(6, Number(level) || 1));
    return 1 + (lv - 1) * 0.08; // Lv6 = +40%
  }
  function getSkill() {
    const base = BREED_SKILLS[getActiveBreed()] || BREED_SKILLS.shiba;
    const lv = getBondLevel();
    if (lv < 4 && lv < 6) return base;
    // Lv4+: breed signature effect +50%. Lv6: ★ title prefix.
    const fx = lv >= 4 ? 1.5 : 1;
    return {
      ...base,
      nameJa: lv >= 6 ? '★' + base.nameJa : base.nameJa,
      nameKo: lv >= 6 ? '★' + base.nameKo : base.nameKo,
      stunSec: +(base.stunSec * fx).toFixed(2),
      healHp: Math.round(base.healHp * fx),
      bonusYen: Math.round(base.bonusYen * fx)
    };
  }

  function getBreedAudioUrl(line) {
    if (!line || !line.id) return null;
    const breed = getActiveBreed();
    const valid = ['shiba', 'poodle', 'beagle', 'pomeranian'].includes(breed) ? breed : 'shiba';
    return `assets/audio/pet/${valid}/${line.id}.mp3`;
  }

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function translatePetLine(line) {
    const i18n = window.KotobaI18n;
    const locale = (i18n && i18n.locale) || 'ko';
    const raw = (locale === 'en' && line.en) ? line.en : (line.ko || '');
    return (i18n && i18n.t && raw) ? i18n.t(raw) : raw;
  }

  // Cycle 330: pet speaks automatically (no replay/listen button).
  // Attack speech renders a compact passerby-style bubble with ONLY
  // the Japanese line (ruby-annotated) + Korean/English translation
  // (no tip pill or word card). Study/feed bubbles stay compact too.
  function speakLine(category, opts) {
    const deck = decks[category] || decks.study;
    const line = deck ? deck.next() : null;
    if (!line) return null;

    const isAttack = category === 'attack';
    const audioUrl = getBreedAudioUrl(line);
    const showDuration = (opts && opts.duration)
      || (category === 'study' ? 5.2 : (isAttack ? 2.8 : 3.8));
    if (bubbleEl) {
      const Study = window.KotobaStudy;
      // Cycle 293: reading as ruby on the sentence itself, not a
      // duplicate reading line below (same as quest story scenes).
      // Pet readings cover only the key phrase, so exact alignment
      // often fails; fall back to the engine kanji index annotator.
      let jpHtml = line.ja;
      if (Study && Study.buildRubyHtml && line.reading) {
        jpHtml = Study.buildRubyHtml(line.ja, line.reading, Study.profile.pitchAccentOn);
      }
      if (Study && Study.annotateKanjiHtml && !jpHtml.includes('<ruby')) {
        jpHtml = Study.annotateKanjiHtml(line.ja, Study.profile.pitchAccentOn);
      }
      const transText = translatePetLine(line);
      const tipText = (!isAttack && line.tip)
        ? ((window.KotobaI18n && window.KotobaI18n.t) ? window.KotobaI18n.t(line.tip) : line.tip)
        : '';
      const tipHtml = tipText ? `<span class="psb-tip">${escHtml(tipText)}</span>` : '';
      bubbleEl.innerHTML = `<span class="psb-jp">${jpHtml}</span><span class="psb-ko">${escHtml(transText)}</span>${tipHtml}`;
      bubbleEl.classList.toggle('pet-attack-bubble', isAttack);
      bubbleEl.classList.remove('hidden');
      bubbleEl.style.opacity = '1';
      bubbleTimer = showDuration;
      bubbleCategory = category || 'study';
    }

    if (window.KotobaSound && (!opts || opts.playAudio !== false)) {
      window.KotobaSound.playVoice(audioUrl, line.ja);
    }
    return { ...line, audio: audioUrl };
  }

  function hideBubble() {
    bubbleTimer = 0;
    bubbleCategory = null;
    if (bubbleEl) {
      bubbleEl.classList.add('hidden');
      bubbleEl.classList.remove('pet-attack-bubble');
    }
  }

  function isAttackBubbleActive() {
    return !!(bubbleTimer > 0 && bubbleCategory === 'attack');
  }

  function computePetDamage(isSpecial) {
    const Rpg = window.KotobaRpg;
    const stats = Rpg ? Rpg.getComputedStats() : { atk: 20 };
    const skill = getSkill();
    const buffMult = feedBuffTimer > 0 ? 1.3 : 1.0;
    const base = Math.max(10, stats.atk * (isSpecial ? 1.15 : 0.62));
    return Math.round(base * skill.dmgMult * buffMult * bondDamageMult(getBondLevel()));
  }

  function startLunge(petPos, tx, tz, isSpecial, onImpact) {
    lunge = {
      startX: petPos.x,
      startZ: petPos.z,
      targetX: tx,
      targetZ: tz,
      t: 0,
      dur: isSpecial ? 0.52 : 0.44,
      hitApplied: false,
      isSpecial: !!isSpecial,
      onImpact
    };
  }

  function commandAttack(petPos, player, hooks) {
    if (commandCd > 0) {
      return { ok: false, cooldown: commandCd };
    }
    // Cycle 599: a practice dash (no target -- peaceful villages,
    // roads, interiors, or combat with nothing in range) must not
    // burn the 4.2s command cooldown; only a real hit does. The
    // lunge itself gates repeat practice dashes.
    if (lunge) {
      return { ok: false, cooldown: 0, busy: true };
    }
    const skill = getSkill();
    const target = hooks && hooks.findTarget ? hooks.findTarget(19.0) : null;
    if (target) commandCd = 4.2;

    const line = speakLine('attack', { duration: 2.8 });

    if (target) {
      const dmg = computePetDamage(true);
      startLunge(petPos, target.x, target.z, true, () => {
        if (hooks && hooks.onHitTarget) {
          hooks.onHitTarget(target, dmg, skill, true);
        }
      });
      return { ok: true, hasTarget: true, skill, dmg, line };
    } else {
      // Playful practice spin-dash forward in peaceful town!
      const fx = player.x + Math.sin(player.yaw) * 4.5;
      const fz = player.z + Math.cos(player.yaw) * 4.5;
      startLunge(petPos, fx, fz, true, () => {
        if (hooks && hooks.onPlayfulBurst) hooks.onPlayfulBurst(fx, fz, skill);
      });
      return { ok: true, hasTarget: false, skill, dmg: 0, line };
    }
  }

  function feedPet(hooks) {
    feedBuffTimer = FEED_BUFF_SEC;
    const line = speakLine('feed', { duration: 4.5 });
    if (hooks && hooks.onFeed) hooks.onFeed(line);
    return { ok: true, line, buffSec: FEED_BUFF_SEC };
  }

  function talkStudy() {
    const line = speakLine('study', { duration: 5.5 });
    return { ok: !!line, line };
  }

  function update(dt, time, petPos, shibaPet, projectToScreen, isCombat, hooks) {
    if (commandCd > 0) commandCd = Math.max(0, commandCd - dt);
    if (feedBuffTimer > 0) feedBuffTimer = Math.max(0, feedBuffTimer - dt);

    // 1. Autonomous periodic pet attack in combat modes!
    if (isCombat && !lunge) {
      autoAtkCd -= dt;
      if (autoAtkCd <= 0) {
        const target = hooks && hooks.findTarget ? hooks.findTarget(13.5) : null;
        if (target) {
          // Cycle 16: bond Lv3+ tightens the auto-attack cadence.
          const bonded = getBondLevel() >= 3;
          autoAtkCd = feedBuffTimer > 0 ? (bonded ? 2.6 : 3.0) : (bonded ? 3.4 : 3.9);
          const skill = getSkill();
          const dmg = computePetDamage(false);
          startLunge(petPos, target.x, target.z, false, () => {
            if (hooks && hooks.onHitTarget) {
              hooks.onHitTarget(target, dmg, skill, false);
            }
          });
          // Occasionally cheer with a recorded voice line (30% chance if no bubble active)
          if (bubbleTimer <= 0 && Math.random() < 0.32) {
            speakLine('attack', { duration: 2.4 });
          }
        } else {
          autoAtkCd = 0.8;
        }
      }
    }

    // 2. Animate lunge dash arc if active
    let overridingPos = false;
    if (lunge) {
      overridingPos = true;
      lunge.t += dt;
      const p = Math.min(1, lunge.t / lunge.dur);
      // Outbound 0 -> 0.52, Return 0.52 -> 1.0
      if (p < 0.52) {
        const k = p / 0.52;
        const ease = 1 - Math.pow(1 - k, 2);
        petPos.x = lunge.startX + (lunge.targetX - lunge.startX) * ease;
        petPos.z = lunge.startZ + (lunge.targetZ - lunge.startZ) * ease;
        petPos.y = Math.sin(k * Math.PI) * (lunge.isSpecial ? 1.55 : 0.95);
        petPos.yaw = Math.atan2(lunge.targetX - lunge.startX, lunge.targetZ - lunge.startZ);
      } else {
        if (!lunge.hitApplied) {
          lunge.hitApplied = true;
          if (lunge.onImpact) lunge.onImpact();
        }
        const k = (p - 0.52) / 0.48;
        petPos.x = lunge.targetX + (lunge.startX - lunge.targetX) * k;
        petPos.z = lunge.targetZ + (lunge.startZ - lunge.targetZ) * k;
        petPos.y = Math.sin(k * Math.PI) * 0.65;
        petPos.yaw = Math.atan2(lunge.startX - lunge.targetX, lunge.startZ - lunge.targetZ);
      }
      if (shibaPet && shibaPet.root) {
        shibaPet.root.position.set(petPos.x, petPos.y, petPos.z);
        shibaPet.root.rotation.y = petPos.yaw;
      }
      if (p >= 1) {
        petPos.y = 0;
        lunge = null;
      }
    }

    // 3. Position & fade floating Pet Speech Bubble cleanly above the 3D pet!
    if (bubbleEl && bubbleTimer > 0) {
      bubbleTimer -= dt;
      if (bubbleTimer <= 0) {
        bubbleCategory = null;
        bubbleEl.classList.add('hidden');
        bubbleEl.classList.remove('pet-attack-bubble');
      } else if (projectToScreen) {
        const sp = projectToScreen(new THREE.Vector3(petPos.x, (petPos.y || 0) + 1.65, petPos.z));
        if (sp.visible) {
          const clampX = Math.min(104, Math.round(window.innerWidth * 0.27));
          bubbleEl.style.display = 'flex';
          bubbleEl.style.left = Math.max(clampX, Math.min(window.innerWidth - clampX, sp.x)) + 'px';
          bubbleEl.style.top = Math.max(84, Math.min(window.innerHeight - 150, sp.y)) + 'px';
          bubbleEl.style.opacity = bubbleTimer < 0.45 ? String(Math.max(0, bubbleTimer / 0.45)) : '1';
        } else {
          bubbleEl.style.display = 'none';
        }
      }
    }

    return {
      overridingPos,
      commandCd,
      feedBuffActive: feedBuffTimer > 0,
      feedBuffRemaining: Math.ceil(feedBuffTimer)
    };
  }

  window.ShibuyaPet = {
    init,
    update,
    commandAttack,
    feedPet,
    petFeedNoBenefitDecision,
    talkStudy,
    speakLine,
    hideBubble,
    isAttackBubbleActive,
    getSkill,
    getBondLevel,
    bondDamageMult,
    computePetDamage,
    getVoiceCount: () => voiceLines.length,
    getState: () => ({
      commandCd: +commandCd.toFixed(2),
      feedBuffTimer: +feedBuffTimer.toFixed(1),
      lunging: !!lunge,
      voiceCount: voiceLines.length,
      bubbleVisible: !!(bubbleEl && !bubbleEl.classList.contains('hidden')),
      bubbleCategory,
      isAttackBubble: isAttackBubbleActive()
    })
  };
})();
