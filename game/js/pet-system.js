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

  let autoAtkCd = 2.8;
  let commandCd = 0;
  let feedBuffTimer = 0;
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

  function speakLine(category, opts) {
    const deck = decks[category] || decks.study;
    const line = deck ? deck.next() : null;
    if (!line) return null;

    const audioUrl = getBreedAudioUrl(line);
    const showDuration = (opts && opts.duration) || (category === 'study' ? 5.6 : 4.2);
    if (bubbleEl) {
      const tipHtml = line.tip ? `<span class="psb-tip">${line.tip}</span>` : '';
      const spkIco = window.KotobaIcon ? window.KotobaIcon('volume') : '🔊';
      // Cycle 293: reading as ruby on the sentence itself, not a
      // duplicate reading line below (same as quest story scenes).
      const Study = window.KotobaStudy;
      // Pet readings cover only the key phrase, so exact alignment
      // often fails; fall back to the engine kanji index annotator.
      let jpHtml = line.ja;
      if (Study && Study.buildRubyHtml && line.reading) {
        jpHtml = Study.buildRubyHtml(line.ja, line.reading, Study.profile.pitchAccentOn);
      }
      if (Study && Study.annotateKanjiHtml && !jpHtml.includes('<ruby')) {
        jpHtml = Study.annotateKanjiHtml(line.ja, Study.profile.pitchAccentOn);
      }
      bubbleEl.innerHTML = `
        <div class="psb-top-row">
          <span class="psb-jp">${jpHtml}</span>
          <button type="button" class="pet-listen-btn" aria-label="성우 음성 다시 듣기" title="다시 듣기">${spkIco}</button>
        </div>
        <span class="psb-ko">${line.ko}</span>
        ${tipHtml}
      `;
      const replayBtn = bubbleEl.querySelector('.pet-listen-btn');
      if (replayBtn) {
        replayBtn.addEventListener('pointerdown', (e) => {
          e.stopPropagation();
          e.preventDefault();
          bubbleTimer = Math.max(bubbleTimer, 4.6);
          replayBtn.classList.add('playing');
          if (window.KotobaSound) {
            window.KotobaSound.playVoice(audioUrl, line.ja, () => {
              replayBtn.classList.remove('playing');
            });
          }
        });
      }
      bubbleEl.classList.remove('hidden');
      bubbleEl.style.opacity = '1';
      bubbleTimer = showDuration;
    }

    if (window.KotobaSound && (!opts || opts.playAudio !== false)) {
      const replayBtn = bubbleEl ? bubbleEl.querySelector('.pet-listen-btn') : null;
      if (replayBtn) replayBtn.classList.add('playing');
      window.KotobaSound.playVoice(audioUrl, line.ja, () => {
        if (replayBtn) replayBtn.classList.remove('playing');
      });
    }
    return { ...line, audio: audioUrl };
  }

  function hideBubble() {
    bubbleTimer = 0;
    if (bubbleEl) bubbleEl.classList.add('hidden');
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
    const skill = getSkill();
    const target = hooks && hooks.findTarget ? hooks.findTarget(19.0) : null;
    commandCd = 4.2;

    const line = speakLine('attack', { duration: 3.6 });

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
    feedBuffTimer = 90.0;
    const line = speakLine('feed', { duration: 4.5 });
    if (hooks && hooks.onFeed) hooks.onFeed(line);
    return { ok: true, line, buffSec: 90 };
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
            speakLine('attack', { duration: 3.0 });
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

    // 3. Position & fade floating Pet Study Speech Bubble cleanly above the 3D pet!
    if (bubbleEl && bubbleTimer > 0) {
      bubbleTimer -= dt;
      if (bubbleTimer <= 0) {
        bubbleEl.classList.add('hidden');
      } else if (projectToScreen) {
        const sp = projectToScreen(new THREE.Vector3(petPos.x, (petPos.y || 0) + 1.65, petPos.z));
        if (sp.visible) {
          bubbleEl.style.display = 'flex';
          bubbleEl.style.left = Math.max(110, Math.min(window.innerWidth - 110, sp.x)) + 'px';
          bubbleEl.style.top = Math.max(96, Math.min(window.innerHeight - 130, sp.y)) + 'px';
          bubbleEl.style.opacity = bubbleTimer < 0.5 ? String(Math.max(0, bubbleTimer / 0.5)) : '1';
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
    talkStudy,
    speakLine,
    hideBubble,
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
      bubbleVisible: !!(bubbleEl && !bubbleEl.classList.contains('hidden'))
    })
  };
})();
