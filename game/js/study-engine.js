(function () {
  const STORAGE_KEY = 'kotoba_shibuya_profile_v1';
  // Cycle 50: multi-tab save sync (save-sync.js, loaded before this).
  const Sync = (typeof window !== 'undefined' && window.KotobaSaveSync) || null;
  const TIMEZONE = 'Asia/Seoul';
  // Cycle 15: save-format version + review-session / new-card pacing.
  // Existing saves have no version field; they migrate in place (fields
  // below are additive, due cards are never touched by the migration).
  const PROFILE_VERSION = 2;
  const REVIEW_SESSION_GOAL = 10;
  const NEW_CARD_DAILY_LIMIT = 10;
  // Cycle 26 multi-mode review. Recognition keeps the classic flip card;
  // the other modes produce an objective answer, so the FSRS rating can
  // be calibrated instead of trusting self-assessment alone.
  const REVIEW_MODES = ['recognition', 'listening', 'cloze', 'typing', 'reverse'];
  const REVIEW_MODE_LABELS = {
    recognition: '단어 보기', listening: '듣고 고르기', cloze: '예문 빈칸',
    typing: '읽기 타이핑', reverse: '뜻 보고 고르기'
  };
  const REVIEW_LOG_LIMIT = 300;
  // Cycle 32: quiz outcomes outside the review session (sign, parry,
  // lesson modals, level test, daily words, death quiz) also feed the
  // answer log, tagged by source so weakness stats cover all play.
  const QUIZ_SOURCE_LABELS = {
    sign: '간판 퀴즈', parry: '패링', keigo: '경어 퀴즈', anime: '애니 퀴즈',
    diary: '일기 퀴즈', leveltest: '레벨 테스트', daily: '오늘의 단어',
    death: '사망 퀴즈', combat: '전투 회상', chant: '영창', dungeon: '던전 퀴즈', codex: '도감 퀴즈'
  };
  const QUIZ_SIGNAL_COOLDOWN_MS = 5 * 60 * 1000;
  // Cycle 79: one miss signal per card per window. A wrong answer
  // before the card is due resets the learning step once; repeats
  // inside the window (session requeue, another quiz source) are the
  // same evidence, not new forgetting, so they stay practice-only
  // instead of compounding FSRS stability/difficulty damage.
  const EARLY_MISS_WINDOW_MS = 10 * 60 * 1000;
  // Cycle 27 weekly goal: a Mon-Sun (KST) promise instead of a daily
  // cliff — 4 active days + 30 reviews, one reward claim per week.
  const WEEKLY_ACTIVE_TARGET = 4;
  const WEEKLY_REVIEW_TARGET = 30;
  // Cycle 33: weekly goal gains a combat leg (kills/gathers/distinct
  // dungeon floors) so the action half of the game feeds the same
  // Mon-Sun promise as reviews, instead of only the study half.
  const WEEKLY_COMBAT_TARGET = 20;
  const WEEKLY_REWARD = { stamps: 4, yen: 1500 };
  const LEARNING_QUEST_TYPES = ['QUIZ', 'LESSON', 'REVIEW', 'DIARY'];
  const COMBAT_QUEST_TYPES = ['HUNT', 'DUNGEON', 'GATHER'];
  // Cycle 28: stratified level test + repeat-reward cooldowns. Band
  // weights make easy-only correct answers cap out below the top
  // ranks; full rewards for the level test (1/day) and diary writing
  // (3/day) stop unlimited repeat farming of the study economy.
  const LEVEL_TEST_BAND_WEIGHTS = { easy: 1, mid: 2, hard: 3 };
  const LEVEL_TEST_FULL_REWARD_PER_DAY = 1;
  const DIARY_FULL_REWARD_PER_DAY = 3;
  // Cycle 612: decayed diary reward is XP-only and capped too.
  // It used to pay yen + purification on every resubmit with no
  // daily cap, so tapping submit farmed the economy (the button
  // even promised only +5 XP). Full 3 + decayed 5, then feedback
  // only.
  const DIARY_DECAY_REWARD_PER_DAY = 5;
  // Cycle 31: sign quiz / purge / dungeon final boss full-reward caps per KST
  // day. Beyond the cap the activity still plays (and still teaches)
  // but pays decayed XP only, so the yen/stamp economy cannot be
  // farmed by repeating the fastest loop.
  const SIGN_FULL_REWARD_PER_DAY = 5;
  const PURGE_FULL_REWARD_PER_DAY = 1;
  const BOSS_FULL_REWARD_PER_DAY = 1;
  // Cycle 42: ougi/chant paid stamps+yen with questType DIARY on
  // every cast — unlimited stamp minting that also kept the learning
  // streak alive with zero study. Full reward 5/day, then XP only,
  // and no questType so it never fills diary progress or the streak.
  const CHANT_FULL_REWARD_PER_DAY = 5;
  // Cycle 57: the restored scramble arena is one finite four-enemy
  // bout. Four full-reward kills per KST day cover exactly one bout;
  // repeat practice still advances HUNT goals but pays token XP only.
  const ARENA_FULL_REWARD_PER_DAY = 4;
  // Cycle 67: boss parry paid full {xp20, stamp1, yen800} on every
  // success, and the dungeon boss re-triggers parry every 15s while
  // parry damage can never drop it below 1 HP — an endless ~3
  // stamps/min farm that buys the whole wardrobe in ~1.5h. Full
  // parry reward 5/day (same cap as sign/chant), then the existing
  // x0.4 decay. World and dungeon share the counter.
  const PARRY_FULL_REWARD_PER_DAY = 5;
  // Cycle 614: the decayed parry reward itself was uncapped
  // (yen 320 + purification 2 every ~15s re-trigger), so the
  // dungeon boss still farmed the economy after the full cap.
  // Decayed parry is now XP-only, capped per day like diary decay;
  // the stagger/damage effect of the parry itself never changes.
  const PARRY_DECAY_REWARD_PER_DAY = 5;
  // Cycle 106: first-completion grammar/idiom codex quizzes pay full
  // rewards five times per KST day; repeats pay nothing.
  const CODEX_QUIZ_FULL_REWARD_PER_DAY = 5;
  // Cycle 615: repeat lesson completions (keigo/anime/diary reopen)
  // paid +5 XP with no daily cap, so reopening one finished lesson
  // and tapping the known answer farmed XP forever. Repeat tier is
  // capped per day like diary/parry decay; first completions and
  // FSRS signals are unchanged.
  const LESSON_DECAY_REWARD_PER_DAY = 5;
  // Cycle 616: sign/chant/purge decayed rewards were uncapped +5 XP
  // on every repeat after the full cap. Each activity now gets the
  // same bounded decay tier (5/day), then practice pays nothing.
  const SIGN_DECAY_REWARD_PER_DAY = 5;
  const CHANT_DECAY_REWARD_PER_DAY = 5;
  const PURGE_DECAY_REWARD_PER_DAY = 5;
  // Cycle 617: the remaining decayed tiers were uncapped too —
  // level-test retakes (+5 XP), arena repeat kills (+3 XP) and
  // boss re-kills (+24 XP, yen 2400, purification 8) paid on every
  // repeat. Bounded decay tiers like the rest; arena decay covers
  // two repeat bouts (4 enemies each), boss decay two re-kills.
  // Codex-quiz decay stays uncapped: it pays only on first
  // completion of finite content, so it cannot be farmed.
  const LEVEL_TEST_DECAY_REWARD_PER_DAY = 5;
  const ARENA_DECAY_REWARD_PER_DAY = 8;
  const BOSS_DECAY_REWARD_PER_DAY = 2;
  // Cycle 623: the poodle lucky-star special paid bonus yen
  // (48, or 72 at bond Lv.4+) on every special hit with no daily
  // cap and no floor farmMult -- a tanky target on an exhausted
  // floor minted yen forever. Bounded hits per day like the
  // other reward tiers; damage/stun never change.
  const PET_LUCKY_YEN_HITS_PER_DAY = 20;
  // Cycle 39 beginner track: the 812-word codex had no greetings,
  // question words, directions or core verbs, and a new deck was
  // seeded with the first four vocab rows (ward-office paperwork).
  // Basics are a 40-word, five-stage curriculum at the front of
  // vocab.json; new players start with stage 1 and add the next
  // five in order instead of drawing advanced words at random.
  const BEGINNER_CATEGORY = 'basics';
  const BEGINNER_STARTER_COUNT = 8;
  const BEGINNER_BATCH_SIZE = 5;

  const CHARACTERS = [
    { id: 'shiba', name: '시바견', icon: 'dog', description: '충직하고 당당한 기본 마스코트', base: 'assets/mascot/shiba-base.webp' },
    { id: 'poodle', name: '몽실이 푸들', icon: 'dog', description: '폭신폭신 사랑스러운 푸들', base: 'assets/mascot/poodle-base.webp' },
    { id: 'beagle', name: '장난꾸러기 비글', icon: 'dog', description: '에너지 넘치는 유쾌한 비글', base: 'assets/mascot/beagle-base.webp' },
    { id: 'pomeranian', name: '솜사탕 포메', icon: 'paw', description: '동글동글 귀여운 포메라니안', base: 'assets/mascot/pomeranian-base.webp' }
  ];

  // --- XP & LEVEL SYSTEM (from 왕왕일본어 xp.ts) ---
  // Cycle 38: prestige tail. Lv.1-10 thresholds are unchanged (old
  // saves keep their level), but the cap used to end progression at
  // 3,200 XP (~18 days of daily quests + reviews): after that XP was
  // a dead number and costume unlocks topped out at Lv.6. Lv.11-30
  // gaps grow 900 -> 6,900 (Lv.20 = 19,650 XP, Lv.30 = 65,550 XP;
  // at ~180 XP/day that is ~109 / ~364 days), so level-ups, titles
  // and the level-up stamp reward keep arriving for a year of play.
  const LEVEL_THRESHOLDS = [0, 100, 250, 450, 700, 1000, 1400, 1900, 2500, 3200,
    4100, 5100, 6250, 7550, 9050, 10750, 12650, 14750, 17050, 19650,
    22550, 25750, 29250, 33050, 37150, 41750, 46850, 52450, 58650, 65550];
  const MAX_LEVEL = 30;
  const LEVEL_TITLES = {
    1: '초보 왕왕이',
    2: '공부하는 왕왕이',
    3: '경어 능력자',
    4: '마스터 왕왕이',
    5: '일본어 학자',
    6: '전설의 대마왕',
    7: '시부야 언령사',
    8: '어휘 대가',
    9: '경어 현자',
    10: '신화의 만렙 왕왕이',
    11: '스크램블의 수호자',
    12: '언령 검객',
    13: '밤거리의 현자',
    14: '요요기의 바람',
    15: '미궁의 등불',
    16: '경어 대가',
    17: '시부야의 별',
    18: '언령 대술사',
    19: '교차로의 전설',
    20: '시부야 대현자',
    21: '언령왕의 그림자',
    22: '밤하늘의 안내자',
    23: '미궁 정복자',
    24: '일본어 대가',
    25: '시부야의 태양',
    26: '언령 황제',
    27: '전설 너머의 왕왕이',
    28: '시부야 신화',
    29: '언령의 화신',
    30: '영원한 시부야 왕왕이'
  };

  // --- FSRS-5 (cycle 35: real formulas + default weights) ---
  // The pre-cycle-35 scheduler was a lookalike: exponential forgetting
  // curve, rating multipliers, stability that always grew (even on
  // Hard), no interval cap (Easy x9 on time = 599 days), and no
  // same-day learning steps. This is the published FSRS-5 model
  // (open-spaced-repetition default weights, requested retention
  // 0.9, so interval = stability), with Anki-style learning steps.
  // Cycle 46 workload governor: a fixed 90-day cap cannot coexist
  // with a 10-card session once the collection matures — 852 vocab
  // cards alone imply >=9.5 mature reviews/day at a 90-day cap, and
  // the full registerable word set (2,872 unique keys across vocab +
  // lesson vocab) implies >=31.9/day before young cards and lapses.
  // The cap therefore scales with the active review deck: enough
  // headroom for about six mature reviews/day, never below the old
  // 90 days and never above a year. High-stability cards stop being
  // pulled in artificially early just because the deck grew.
  const FSRS_W = [0.40255, 1.18385, 3.173, 15.69105, 7.1949, 0.5345,
    1.4604, 0.0046, 1.54575, 0.1192, 1.01925, 1.9395, 0.11, 0.29605,
    2.2698, 0.2315, 2.9898, 0.51655, 0.6621];
  const FSRS_DECAY = -0.5;
  const FSRS_FACTOR = 19 / 81;
  const FSRS_MAX_INTERVAL_DAYS = 90; // floor for small decks
  const FSRS_MAX_INTERVAL_CEILING_DAYS = 365;
  const FSRS_MATURE_REVIEWS_PER_DAY = 6;
  const FSRS_MIN_STABILITY = 0.1;
  // Cycle 275: desired retention was hard-wired to the FSRS
  // default 0.9 (interval = stability), so a player drowning in
  // reviews and a player who wants near-perfect recall got the
  // same schedule. Anki exposes this as desired retention; here
  // three steps (0.85 relaxed / 0.9 default / 0.95 thorough).
  // Interval factor from the FSRS forgetting curve
  // R(t,S) = (1 + FACTOR*t/S)^DECAY solved for t at R = retention:
  // t = S/FACTOR * (retention^(1/DECAY) - 1). At 0.9 the factor is
  // exactly 1, so existing schedules are unchanged until the
  // player picks another step. Only future graduations move;
  // already-scheduled due dates are never rewritten.
  /*RETENTION-CORE-START*/
  const FSRS_RETENTION_STEPS = [0.85, 0.9, 0.95];
  function normalizeFsrsRetention(value) {
    const v = Number(value);
    if (!Number.isFinite(v)) return 0.9;
    for (const step of FSRS_RETENTION_STEPS) {
      if (Math.abs(v - step) < 0.001) return step;
    }
    return 0.9;
  }
  function retentionIntervalFactor(retention) {
    const r = normalizeFsrsRetention(retention);
    // DECAY -0.5 / FACTOR 19/81 mirror FSRS_DECAY / FSRS_FACTOR.
    return (Math.pow(r, -2) - 1) / (19 / 81);
  }
  /*RETENTION-CORE-END*/
  // Cycle 278: daily new-card limit. Promotion was hard-wired to
  // NEW_CARD_DAILY_LIMIT (10/day) for everyone, so a casual player
  // who only has five minutes and an intensive player cramming for
  // a test got the same inflow. Three steps (5 relaxed / 10
  // default / 20 intensive). The forecast taper and the session
  // cap scale with the chosen limit so the default step reproduces
  // the old quota exactly, a smaller limit also stops sooner when
  // next week is loaded, and a larger limit is not silently
  // re-capped by the 10-card session goal.
  /*NEW-CARD-LIMIT-CORE-START*/
  const NEW_CARD_LIMIT_STEPS = [5, 10, 20];
  function normalizeNewCardDailyLimit(value) {
    const v = Number(value);
    return NEW_CARD_LIMIT_STEPS.includes(v) ? v : 10;
  }
  function newCardQuotaDecision(input) {
    const o = input || {};
    const limit = normalizeNewCardDailyLimit(o.limit);
    const promotedToday = Math.max(0, Math.floor(Number(o.promotedToday) || 0));
    const dueToday = Math.max(0, Math.floor(Number(o.dueToday) || 0));
    const futureAverage = Math.max(0, Number(o.futureAverage) || 0);
    const futurePeak = Math.max(0, Number(o.futurePeak) || 0);
    const sessionGoal = Math.max(1, Math.floor(Number(o.sessionGoal) || 10));
    let forecastQuota = limit;
    if (futureAverage >= limit * 0.9 || futurePeak >= limit * 1.6) forecastQuota = 0;
    else if (futureAverage >= limit * 0.75 || futurePeak >= limit * 1.3) {
      forecastQuota = Math.round(limit * 0.2);
    } else if (futureAverage >= limit * 0.6 || futurePeak >= limit * 1.1) {
      forecastQuota = Math.round(limit * 0.5);
    }
    const promotionQuota = Math.max(0, Math.min(
      limit - promotedToday,
      Math.max(sessionGoal, limit) - dueToday,
      forecastQuota));
    return { limit, forecastQuota, promotionQuota };
  }
  /*NEW-CARD-LIMIT-CORE-END*/
  // Cycle 284: review session size. One session was hard-wired to
  // REVIEW_SESSION_GOAL (10 cards) for everyone: a player with two
  // minutes faced the same sitting as one clearing a 100-card
  // backlog, who had to restart a fresh session every 10 cards.
  // Three steps (5 light / 10 default / 20 intensive); the default
  // reproduces the old session exactly. Session framing (return
  // summary, guided CTA, schedule guide, new-card promotion cap)
  // reads the same size so the numbers never disagree.
  /*SESSION-SIZE-CORE-START*/
  const REVIEW_SESSION_SIZE_STEPS = [5, 10, 20];
  function normalizeReviewSessionSize(value) {
    const v = Number(value);
    return REVIEW_SESSION_SIZE_STEPS.includes(v) ? v : 10;
  }
  function reviewSessionPlanDecision(input) {
    const o = input || {};
    const size = normalizeReviewSessionSize(o.size);
    const dueCount = Math.max(0, Math.floor(Number(o.dueCount) || 0));
    return {
      size,
      sessionCount: Math.min(size, dueCount),
      backlogSessions: dueCount > 0 ? Math.ceil(dueCount / size) : 0
    };
  }
  /*SESSION-SIZE-CORE-END*/
  // Cycle 285: easy days (rest weekdays). The scheduler treated
  // every weekday alike, so a player who never studies on Sundays
  // still had cards land there and pile onto Monday overshot.
  // Anki's FSRS easy-days setting covers this; here the player
  // marks rest weekdays and new graduations avoid landing on them
  // inside the fuzz window (short intervals step forward past
  // them). Already-scheduled due dates are never rewritten, and
  // learning-step minutes are untouched. Weekday is KST, matching
  // every other day boundary in the game.
  /*EASY-DAYS-CORE-START*/
  function normalizeEasyWeekdays(value) {
    if (!Array.isArray(value)) return [];
    const days = [...new Set(value
      .map((v) => Math.floor(Number(v)))
      .filter((v) => Number.isFinite(v) && v >= 0 && v <= 6))]
      .sort((a, b) => a - b);
    // All seven days marked is no schedule at all; treat as unset.
    return days.length >= 7 ? [] : days;
  }
  function kstWeekdayOfMs(ms) {
    const t = Number(ms);
    if (!Number.isFinite(t)) return -1;
    // KST is UTC+9, no DST. Epoch day 0 (1970-01-01) was Thursday.
    const dayIndex = Math.floor((t + 9 * 3600000) / 86400000);
    return ((dayIndex + 4) % 7 + 7) % 7;
  }
  function isEasyDueDay(nowMs, offsetDays, easyWeekdays) {
    const days = normalizeEasyWeekdays(easyWeekdays);
    if (!days.length) return false;
    const base = kstWeekdayOfMs(nowMs);
    if (base < 0) return false;
    const offset = Math.floor(Number(offsetDays) || 0);
    return days.includes(((base + offset) % 7 + 7) % 7);
  }
  // Penalty added to a candidate interval's load score: large
  // enough that any non-rest day in the window beats any rest
  // day, small enough to stay a plain number.
  function easyDayPenalty(nowMs, offsetDays, easyWeekdays) {
    return isEasyDueDay(nowMs, offsetDays, easyWeekdays) ? 100000 : 0;
  }
  /*EASY-DAYS-CORE-END*/
  // Cycle 276: leech cards. lapses were tracked and fed weakness
  // scaffolding, but a card forgotten again and again was never
  // surfaced as such — it just kept coming due and eating the
  // session. Anki tags these as leeches; here lapses >= 4 marks
  // the card in deck management (with a filter + suspend hint)
  // and crossing a multiple of the threshold toasts once.
  /*LEECH-CORE-START*/
  const LEECH_LAPSE_THRESHOLD = 4;
  function leechDecision(card) {
    const lapses = Math.max(0, Math.floor(Number(card && card.lapses) || 0));
    return { leech: lapses >= LEECH_LAPSE_THRESHOLD, lapses,
      threshold: LEECH_LAPSE_THRESHOLD };
  }
  function leechCrossed(prevLapses, nextLapses) {
    const prev = Math.max(0, Math.floor(Number(prevLapses) || 0));
    const next = Math.max(0, Math.floor(Number(nextLapses) || 0));
    return next > prev
      && Math.floor(next / LEECH_LAPSE_THRESHOLD)
        > Math.floor(prev / LEECH_LAPSE_THRESHOLD);
  }
  /*LEECH-CORE-END*/
  // Cycle 277: review ahead. Once today's due cards were done the
  // only offer was seeding new words — tomorrow's cards could not
  // be pulled forward, so a player who knows tomorrow is busy (or
  // simply has time now) had no way to clear them early. Anki's
  // custom-study "review ahead" covers this. Only review-state
  // cards due within the next 24h qualify: learning/relearning
  // steps are minute-scale timed measurements (cycle 70 early
  // practice rules), and a wider window would let cramming
  // inflate intervals. Grading early is sound FSRS — elapsed time
  // is measured from lastReviewAt, so a shorter gap simply earns
  // a smaller stability gain — and the graded card reschedules
  // out of the window, so it cannot be farmed repeatedly.
  /*AHEAD-CORE-START*/
  const REVIEW_AHEAD_WINDOW_MS = 24 * 60 * 60 * 1000;
  function reviewAheadDecision(card, nowMs) {
    const now = Number(nowMs);
    const dueMs = Number(card && card.dueMs);
    if (!card || card.suspended || card.queueState === 'waiting'
      || !Number.isFinite(now) || !Number.isFinite(dueMs)) {
      return { ahead: false, dueInMs: NaN };
    }
    const state = ['new', 'learning', 'review', 'relearning'].includes(card.state)
      ? card.state : (card.reps > 0 ? 'review' : 'new');
    if (state !== 'review') return { ahead: false, dueInMs: dueMs - now };
    const dueInMs = dueMs - now;
    return { ahead: dueInMs > 0 && dueInMs <= REVIEW_AHEAD_WINDOW_MS, dueInMs };
  }
    /*AHEAD-CORE-END*/
  // Cycle 279: Anki export. The collected deck lived only inside
  // the game save, so a player who also studies in Anki (or wants
  // a plain-text backup of their words) had to retype everything.
  // Pure TSV builder in Anki's import format: header directives
  // (tab separator, Basic notetype, deck name, tags column) so
  // importing needs no manual field mapping. Fields are
  // HTML-escaped and tab/newline-flattened; tags are space-free.
  /*ANKI-CORE-START*/
  function ankiField(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/[\t\r\n]+/g, ' ').trim();
  }
  function ankiTag(value) {
    return String(value == null ? '' : value).trim()
      .replace(/[\s\t\r\n]+/g, '_').replace(/^_+|_+$/g, '');
  }
  function ankiExportText(cards) {
    const rows = (Array.isArray(cards) ? cards : [])
      .filter((c) => c && String(c.word || '').trim())
      .slice()
      .sort((a, b) => String(a.word).localeCompare(String(b.word), 'ja'));
    const lines = ['#separator:tab', '#html:true', '#notetype:Basic',
      '#deck:시부야 코토바', '#columns:Front\tBack\tTags', '#tags column:3'];
    for (const c of rows) {
      const reading = String(c.reading || '').trim();
      const front = ankiField(c.word)
        + (reading && reading !== String(c.word).trim()
          ? `<br>(${ankiField(reading)})` : '');
      const back = [c.meaning, c.exampleJa, c.exampleKo]
        .map(ankiField).filter(Boolean).join('<br>');
      const tags = ['shibuya-kotoba', ankiTag(c.categoryLabel),
        ankiTag(c.topicLabel), ankiTag(c.cardType),
        c.suspended ? 'suspended' : '',
        (Number(c.lapses) || 0) >= 4 ? 'leech' : '']
        .filter(Boolean).filter((t, i, a) => a.indexOf(t) === i).join(' ');
      lines.push(`${front}\t${back}\t${tags}`);
    }
    return { text: lines.join('\n') + '\n', count: rows.length };
  }
  /*ANKI-CORE-END*/
  // Cycle 280: custom words. The deck only grew from content the
  // game itself contains, so a word met in an anime, a novel, or
  // real life could not be studied here at all. Pure validation
  // for a player-typed card: Japanese headword and a meaning are
  // required (a meaning-less card cannot be quizzed), the reading
  // is optional but must be kana when given (typing mode grades
  // against it), lengths are capped well inside the save
  // sanitizer's limits, and control/bidi characters are stripped.
  // The card enters through registerWord like every other source,
  // so queueing, daily promotion caps, and duplicate merging all
  // apply unchanged; queuePriority 88 puts a word the player
  // chose ahead of bulk collection but behind the beginner track.
  /*CUSTOM-CORE-START*/
  function customWordClean(value, maxChars) {
    const text = String(value == null ? '' : value)
      .replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, ' ')
      .replace(/\s+/g, ' ').trim();
    return [...text].slice(0, maxChars).join('');
  }
  function customWordDecision(input) {
    const src = input && typeof input === 'object' ? input : {};
    const word = customWordClean(src.word, 80);
    const reading = customWordClean(src.reading, 80);
    const meaning = customWordClean(src.meaning, 300);
    const exampleJa = customWordClean(src.exampleJa, 400);
    if (!word) return { ok: false, error: 'word-empty' };
    if ([...word].length > 60) return { ok: false, error: 'word-too-long' };
    if (!/[\u3040-\u30ff\u3400-\u9fff\uf900-\ufaff]/.test(word)) {
      return { ok: false, error: 'word-no-japanese' };
    }
    if (reading && !/^[\u3040-\u30ffー・]+$/.test(reading)) {
      return { ok: false, error: 'reading-not-kana' };
    }
    if (!meaning) return { ok: false, error: 'meaning-empty' };
    if ([...meaning].length > 200) return { ok: false, error: 'meaning-too-long' };
    if ([...exampleJa].length > 300) return { ok: false, error: 'example-too-long' };
    return { ok: true, error: '', entry: {
      word, reading, meaning, exampleJa,
      source: '내가 추가한 단어', categoryLabel: '내 단어',
      cardType: 'vocab', queuePriority: 88 } };
  }
  // Cycle 281: only a card the player typed themselves may be
  // edited or deleted; game content cards keep their authored
  // meaning (suspend is the tool for those).
  function customCardDecision(card) {
    return !!(card && typeof card === 'object'
      && card.source === '내가 추가한 단어');
  }

  // Cycle 282: bulk word-list import. The single-word form made
  // adding a list met outside the game (anime episode vocab, a
  // spreadsheet, an Anki export) one-card-at-a-time work. Pure
  // line parser: tab/comma/pipe fields word[, reading], meaning
  // [, example]; two fields mean word+meaning. Our own Anki TSV
  // export round-trips too (front word<br>(reading), back
  // meaning<br>exampleJa<br>exampleKo, tags ignored, #-headers
  // skipped). Every line goes through customWordDecision, exact
  // word+reading repeats inside the list are dropped, and the
  // batch is capped so a pasted novel cannot flood the deck.
  const CUSTOM_LIST_MAX = 100;
  function customListField(value) {
    let text = String(value == null ? '' : value).trim();
    if (text.length >= 2 && text.startsWith('"') && text.endsWith('"')) {
      text = text.slice(1, -1).replace(/""/g, '"').trim();
    }
    return text.replace(/&lt;/g, '<').replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"').replace(/&amp;/g, '&');
  }
  function customWordListDecision(text) {
    const entries = []; const invalid = []; const seen = new Set();
    let duplicates = 0; let overflow = 0; let total = 0;
    const lines = String(text == null ? '' : text).split(/\r\n|\r|\n/);
    lines.forEach((raw, index) => {
      const line = raw.trim();
      if (!line || line.startsWith('#')) return;
      total++;
      if (entries.length + invalid.length >= CUSTOM_LIST_MAX) { overflow++; return; }
      const fields = (line.includes('\t') ? line.split('\t')
        : line.includes('|') ? line.split('|') : line.split(','))
        .map(customListField);
      if (fields.length > 2 && fields[fields.length - 1].includes('shibuya-kotoba')) fields.pop();
      let input;
      if (/<br\s*\/?>/i.test(fields[0]) || (fields[1] && /<br\s*\/?>/i.test(fields[1]))) {
        const front = fields[0].split(/<br\s*\/?>/i).map(customListField);
        const back = (fields[1] || '').split(/<br\s*\/?>/i).map(customListField);
        const paren = /^\((.*)\)$/.exec(front[1] || '');
        input = { word: front[0], reading: paren ? paren[1] : '',
          meaning: back[0] || '', exampleJa: back[1] || '' };
      } else if (fields.length <= 2) {
        input = { word: fields[0], reading: '', meaning: fields[1] || '', exampleJa: '' };
      } else {
        input = { word: fields[0], reading: fields[1], meaning: fields[2],
          exampleJa: fields.slice(3).join(' ') };
      }
      const decision = customWordDecision(input);
      if (!decision.ok) { invalid.push({ line: index + 1, error: decision.error }); return; }
      const key = decision.entry.word + '|' + decision.entry.reading;
      if (seen.has(key)) { duplicates++; return; }
      seen.add(key);
      entries.push(decision.entry);
    });
    return { entries, invalid, duplicates, overflow, total };
  }
  /*CUSTOM-CORE-END*/
  // Cycle 283: postpone the whole schedule. A trip or a busy week
  // meant every due card piled up and landed as one impossible
  // session on return, with all intervals overshot at once.
  // Anki players solve this with postpone/vacation add-ons. Only
  // review-state (and already-promoted new) cards shift, by whole
  // days, preserving their relative spacing; learning/relearning
  // steps are minute-scale measurements and stay put so they are
  // simply due on return, waiting cards keep queueing under the
  // daily promotion cap, and suspended cards are untouched.
  // lastReviewAt is deliberately not moved: elapsed time keeps
  // counting, so FSRS grades the real gap on return instead of
  // pretending the break never happened.
  /*POSTPONE-CORE-START*/
  const POSTPONE_DAY_STEPS = [1, 3, 7];
  function normalizePostponeDays(value) {
    const n = Math.floor(Number(value));
    return POSTPONE_DAY_STEPS.includes(n) ? n : 0;
  }
  function postponeDecision(card, days, nowMs) {
    const d = normalizePostponeDays(days);
    const now = Number(nowMs);
    const dueMs = Number(card && card.dueMs);
    if (!card || card.suspended || card.queueState === 'waiting'
      || !d || !Number.isFinite(now) || !Number.isFinite(dueMs)) {
      return { shift: false, newDueMs: NaN };
    }
    const state = ['new', 'learning', 'review', 'relearning'].includes(card.state)
      ? card.state : (card.reps > 0 ? 'review' : 'new');
    if (state !== 'review' && state !== 'new') {
      return { shift: false, newDueMs: NaN };
    }
    const capMs = now + 365 * 86400000;
    return { shift: true,
      newDueMs: Math.min(dueMs + d * 86400000, capMs) };
  }
  /*POSTPONE-CORE-END*/
  const LEARNING_STEPS_MIN = [1, 10];
  const RELEARNING_STEPS_MIN = [10];
  const CARD_STATES = ['new', 'learning', 'review', 'relearning'];
  // Cycle 35: grammar/keigo-expression cards used to share the deck
  // with vocab cards indistinguishable (grammar reading = 'N3'), so
  // typing/cloze modes and word-choice distractors could be assigned
  // to them. cardType separates them; old saves infer it from source.
  const CARD_TYPES = ['vocab', 'grammar', 'keigo', 'idiom'];
  const CARD_TYPE_LABELS = { vocab: '단어', grammar: '문법', keigo: '경어 표현', idiom: '관용구' };

  // --- QUEST TEMPLATES (from 왕왕일본어 quest-logic.ts, adapted to Shibuya Game) ---
  // Cycle 177: the selectable pools were tiny — EASY picks only
  // learning types (4 templates), MEDIUM only combat types (3),
  // HARD any (5) — so the same daily quest returned every few
  // days, and 5 templates (EASY hunt/gather, MEDIUM quiz/lesson/
  // review) could never be picked at all. Every template below is
  // selectable: EASY 12 (3 per learning type), MEDIUM 9 (3 per
  // combat type), HARD 12 (every type covered, incl. diary/gather
  // which HARD lacked). Requirements/rewards stay inside the bands
  // the guides promise (EASY xp 15-20/yen 800-1000/stamps 2,
  // MEDIUM xp 30-35/yen 1600-1800/stamps 3, HARD xp 50-55/
  // yen 2800-3200/stamps 5).
  const QUEST_TEMPLATES = [
    { type: 'QUIZ', requirement: 2, rewardStamps: 2, xpReward: 15, yenReward: 800, difficulty: 'EASY', title: '시부야 해독 입문', description: '간판 해독·퀴즈 2회 정답', icon: 'bolt' },
    { type: 'QUIZ', requirement: 3, rewardStamps: 2, xpReward: 18, yenReward: 900, difficulty: 'EASY', title: '간판 퀴즈 헌터', description: '간판 해독·퀴즈 3회 정답', icon: 'target' },
    { type: 'QUIZ', requirement: 2, rewardStamps: 2, xpReward: 15, yenReward: 800, difficulty: 'EASY', title: '거리의 표지판', description: '간판·패링·퀴즈 2회 정답', icon: 'pin' },
    { type: 'LESSON', requirement: 1, rewardStamps: 2, xpReward: 20, yenReward: 1000, difficulty: 'EASY', title: '실전 회화 첫걸음', description: 'NPC 경어 회화 또는 애니 퀴즈 1회 완료', icon: 'chat' },
    { type: 'LESSON', requirement: 2, rewardStamps: 2, xpReward: 20, yenReward: 1000, difficulty: 'EASY', title: '경어 마라톤', description: '경어 레슨·회화 2회 완료', icon: 'walk' },
    { type: 'LESSON', requirement: 1, rewardStamps: 2, xpReward: 18, yenReward: 900, difficulty: 'EASY', title: '오늘의 한 장면', description: '일기·애니·경어 레슨 1회 완료', icon: 'film' },
    { type: 'REVIEW', requirement: 3, rewardStamps: 2, xpReward: 15, yenReward: 800, difficulty: 'EASY', title: '기억의 언령', description: 'FSRS 단어 복습 3개 완료', icon: 'repeat' },
    { type: 'REVIEW', requirement: 5, rewardStamps: 2, xpReward: 18, yenReward: 900, difficulty: 'EASY', title: '단어 수집가', description: 'FSRS 단어 복습 5개 완료', icon: 'book' },
    { type: 'REVIEW', requirement: 4, rewardStamps: 2, xpReward: 15, yenReward: 800, difficulty: 'EASY', title: '망각과의 약속', description: 'FSRS 단어 복습 4개 완료', icon: 'bookmark' },
    { type: 'DIARY', requirement: 1, rewardStamps: 2, xpReward: 20, yenReward: 1000, difficulty: 'EASY', title: '시부야 한 줄 일기', description: '일본어 작문·첨삭 1회 완료', icon: 'pen' },
    { type: 'DIARY', requirement: 1, rewardStamps: 2, xpReward: 18, yenReward: 900, difficulty: 'EASY', title: '오늘의 기록', description: '일본어 작문·첨삭 1회 완료', icon: 'note' },
    { type: 'DIARY', requirement: 1, rewardStamps: 2, xpReward: 20, yenReward: 1000, difficulty: 'EASY', title: '한 문장의 용기', description: '일본어 작문·첨삭 1회 완료', icon: 'pen' },

    { type: 'HUNT', requirement: 8, rewardStamps: 3, xpReward: 30, yenReward: 1600, difficulty: 'MEDIUM', title: '언령 토벌대', description: '몬스터 8마리 처치', icon: 'sword' },
    { type: 'HUNT', requirement: 6, rewardStamps: 3, xpReward: 30, yenReward: 1600, difficulty: 'MEDIUM', title: '요요기 순찰', description: '몬스터 6마리 처치 (이름 단어가 복습 덱에 등록돼요)', icon: 'paw' },
    { type: 'HUNT', requirement: 10, rewardStamps: 3, xpReward: 35, yenReward: 1800, difficulty: 'MEDIUM', title: '교차로 경비대', description: '몬스터 10마리 처치', icon: 'target' },
    { type: 'DUNGEON', requirement: 2, rewardStamps: 3, xpReward: 35, yenReward: 1800, difficulty: 'MEDIUM', title: '미궁 탐사', description: '던전 서로 다른 층 2곳 진입', icon: 'flame' },
    { type: 'DUNGEON', requirement: 3, rewardStamps: 3, xpReward: 35, yenReward: 1800, difficulty: 'MEDIUM', title: '층계 산책', description: '던전 서로 다른 층 3곳 진입', icon: 'walk' },
    { type: 'DUNGEON', requirement: 2, rewardStamps: 3, xpReward: 32, yenReward: 1700, difficulty: 'MEDIUM', title: '심층 정찰', description: '던전 서로 다른 층 2곳 진입', icon: 'eye' },
    { type: 'GATHER', requirement: 6, rewardStamps: 3, xpReward: 30, yenReward: 1600, difficulty: 'MEDIUM', title: '재료 비축', description: '재료 6회 채집', icon: 'bag' },
    { type: 'GATHER', requirement: 4, rewardStamps: 3, xpReward: 30, yenReward: 1600, difficulty: 'MEDIUM', title: '숲길 채집', description: '재료 4회 채집 (재료 단어가 복습 덱에 등록돼요)', icon: 'bag' },
    { type: 'GATHER', requirement: 8, rewardStamps: 3, xpReward: 35, yenReward: 1800, difficulty: 'MEDIUM', title: '요요기 장보기', description: '재료 8회 채집', icon: 'snack' },

    { type: 'REVIEW', requirement: 10, rewardStamps: 5, xpReward: 50, yenReward: 2800, difficulty: 'HARD', title: '기억력 천재', description: 'FSRS 단어 복습 10개 완료', icon: 'star' },
    { type: 'REVIEW', requirement: 12, rewardStamps: 5, xpReward: 55, yenReward: 3200, difficulty: 'HARD', title: '언령 도서관', description: 'FSRS 단어 복습 12개 완료', icon: 'book' },
    { type: 'LESSON', requirement: 3, rewardStamps: 5, xpReward: 55, yenReward: 3200, difficulty: 'HARD', title: '시부야 정화 마스터', description: '경어·일기·애니 레슨 3회 완료', icon: 'trophy' },
    { type: 'LESSON', requirement: 2, rewardStamps: 5, xpReward: 50, yenReward: 3000, difficulty: 'HARD', title: '회화 삼매경', description: '경어·일기·애니 레슨 2회 완료', icon: 'chat' },
    { type: 'QUIZ', requirement: 8, rewardStamps: 5, xpReward: 50, yenReward: 3000, difficulty: 'HARD', title: '언령 퀴즈왕', description: '간판·패링·퀴즈 8회 정답', icon: 'flame' },
    { type: 'QUIZ', requirement: 6, rewardStamps: 5, xpReward: 50, yenReward: 2800, difficulty: 'HARD', title: '간판 해독왕', description: '간판 해독·퀴즈 6회 정답', icon: 'bolt' },
    { type: 'DIARY', requirement: 2, rewardStamps: 5, xpReward: 55, yenReward: 3200, difficulty: 'HARD', title: '일기 두 편', description: '일본어 작문·첨삭 2회 완료', icon: 'pen' },
    { type: 'HUNT', requirement: 15, rewardStamps: 5, xpReward: 50, yenReward: 3000, difficulty: 'HARD', title: '시부야 수호자', description: '몬스터 15마리 처치', icon: 'trophy' },
    { type: 'HUNT', requirement: 12, rewardStamps: 5, xpReward: 50, yenReward: 2800, difficulty: 'HARD', title: '언령 사냥꾼', description: '몬스터 12마리 처치', icon: 'sword' },
    { type: 'DUNGEON', requirement: 4, rewardStamps: 5, xpReward: 55, yenReward: 3200, difficulty: 'HARD', title: '심층 공략', description: '던전 서로 다른 층 4곳 진입', icon: 'flame' },
    { type: 'DUNGEON', requirement: 3, rewardStamps: 5, xpReward: 50, yenReward: 3000, difficulty: 'HARD', title: '미궁 종단', description: '던전 서로 다른 층 3곳 진입', icon: 'compass' },
    { type: 'GATHER', requirement: 12, rewardStamps: 5, xpReward: 55, yenReward: 3200, difficulty: 'HARD', title: '숲의 창고지기', description: '재료 12회 채집', icon: 'bag' }
  ];

  // --- SVG ICON HELPER (References inline #k-ico-* sprite in index.html) ---
  function iconHtml(name, extraClass) {
    const cls = extraClass ? `ui-ico ${extraClass}` : 'ui-ico';
    return `<svg class="${cls}" aria-hidden="true"><use href="#k-ico-${name}"></use></svg>`;
  }
  window.KotobaIcon = iconHtml;

  // --- UTILS ---
  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function clamp(v, min, max) {
    return Math.min(Math.max(v, min), max);
  }

  // Cycle 92: Asia/Seoul is UTC+9 with no DST in the modern range.
  // The weekly-goal derivation converts up to 300 review-log entries
  // on every phone-home/title render; Intl locale/time-zone
  // formatting for each one dominated that render (~87ms/call for
  // getWeeklyGoal in the mature-deck headless bench). Shift by the
  // fixed offset and read UTC fields instead. Outside 1989..9999
  // (historical offsets / unrepresentable years) keep Intl.
  const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
  function toDateStr(date) {
    const d = date || new Date();
    const ms = d && typeof d.getTime === 'function' ? d.getTime() : NaN;
    if (Number.isFinite(ms)) {
      const shifted = new Date(ms + KST_OFFSET_MS);
      const year = shifted.getUTCFullYear();
      if (year >= 1989 && year <= 9999) {
        return `${year}-${String(shifted.getUTCMonth() + 1).padStart(2, '0')}-${String(shifted.getUTCDate()).padStart(2, '0')}`;
      }
    }
    if (!Number.isFinite(ms)) return '';
    try {
      return d.toLocaleDateString('en-CA', { timeZone: TIMEZONE });
    } catch (e) {
      try { return d.toISOString().slice(0, 10); } catch (e2) { return ''; }
    }
  }

  function dateToSeed(date) {
    return parseInt(toDateStr(date).replace(/-/g, ''), 10) || 20260101;
  }

  // Cycle 27 date arithmetic on KST date strings (YYYY-MM-DD). Parsing
  // as UTC midnight keeps day diffs exact regardless of device zone.
  function parseDateStr(str) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(str || ''));
    if (!m) return null;
    const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
    return Number.isNaN(d.getTime()) ? null : d;
  }
  function formatDateStr(d) {
    return d.toISOString().slice(0, 10);
  }
  function addDaysToDateStr(str, days) {
    const d = parseDateStr(str);
    if (!d) return '';
    d.setUTCDate(d.getUTCDate() + days);
    return formatDateStr(d);
  }
  function diffDateStr(fromStr, toStr) {
    const a = parseDateStr(fromStr);
    const b = parseDateStr(toStr);
    if (!a || !b) return null;
    return Math.round((b - a) / 86400000);
  }
  // Monday of the week containing the given KST date string.
  function weekStartForDateStr(str) {
    const d = parseDateStr(str);
    if (!d) return '';
    const dow = (d.getUTCDay() + 6) % 7; // Mon=0 .. Sun=6
    d.setUTCDate(d.getUTCDate() - dow);
    return formatDateStr(d);
  }
  function dateStrFromIso(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? '' : toDateStr(d);
  }

  function createSeededRng(seed) {
    // Cycle 177: date seeds are raw YYYYMMDD integers, so
    // consecutive days differ by 1 and the first LCG output moved
    // by only 1664525/2^32 ~= 0.0004 per day — the EASY daily
    // quest (first pick) stayed the same for weeks and the word
    // of the day crawled through the vocab list one index at a
    // time. Mix the seed (splitmix32 finalizer) before the LCG so
    // neighbouring seeds decorrelate; still fully deterministic,
    // so same-day picks are identical for everyone.
    let s = seed >>> 0;
    s ^= s >>> 16;
    s = Math.imul(s, 0x7feb352d);
    s ^= s >>> 15;
    s = Math.imul(s, 0x846ca68b);
    s ^= s >>> 16;
    s = s >>> 0;
    if (!s) s = 1;
    return function () {
      s = (1664525 * s + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  // --- RUBY & PITCH ACCENT PARSER (from 왕왕일본어 rubyParser.ts) ---
  const KANJI_RE = /[一-龯㐀-䶿]/;

  function isKanji(ch) {
    return KANJI_RE.test(ch);
  }

  function parseMonoRubyHtml(input, showPitch) {
    if (!input) return '';
    const regex = /\[([^|\]]+)\|([^|\]\n]+)(?:\|(high|low))?\]|([^[\n]+)/g;
    let out = '';
    let match;
    while ((match = regex.exec(input)) !== null) {
      if (match[1]) {
        const text = match[1];
        const ruby = match[2];
        const pitch = match[3] || 'high';
        if (isKanji(text)) {
          const cls = showPitch && pitch === 'high' ? ' class="pitch-high"' : '';
          out += `<ruby${cls}>${escapeHtml(text)}<rt>${escapeHtml(ruby)}</rt></ruby>`;
        } else {
          out += escapeHtml(text);
        }
      } else if (match[4]) {
        out += escapeHtml(match[4]);
      }
    }
    return out;
  }

  // Cycle 41: furigana alignment by DP instead of first-anchor search.
  // The old greedy anchor (first occurrence of the kana after a kanji
  // run) broke whenever the kanji reading itself started with that
  // kana (韓国から -> 来 got 「んこくからき」): 20% of vocab examples
  // and 41% of keigo turns displayed a wrong reading. Segments are
  // consuming runs (kanji/digits/letters, incl. ヶ), kana literals
  // that must match the pronunciation in order, and punctuation that
  // may or may not appear in the pronunciation. If no alignment
  // exists (text/pronunciation data mismatch), fall back per clause,
  // then to plain text — no furigana beats wrong furigana.
  const RUBY_CONSUME_RE = /[一-龯㐀-䶿々ヶ0-9０-９a-zA-Z％%]/;
  const RUBY_KANA_RE = /[ぁ-んァ-ヶー]/;
  function rubyNormChar(ch) {
    const c = ch.codePointAt(0);
    return (c >= 0x30A1 && c <= 0x30F6) ? String.fromCodePoint(c - 0x60) : ch;
  }
  function rubyNormStr(str) { return [...str].map(rubyNormChar).join(''); }
  function alignRubySegmentsCompute(text, pronunciation) {
    const segs = [];
    let i = 0;
    while (i < text.length) {
      const type = RUBY_CONSUME_RE.test(text[i]) ? 'c'
        : (RUBY_KANA_RE.test(text[i]) ? 'k' : 'p');
      let j = i;
      while (j < text.length) {
        const t = RUBY_CONSUME_RE.test(text[j]) ? 'c'
          : (RUBY_KANA_RE.test(text[j]) ? 'k' : 'p');
        if (t !== type) break;
        j++;
      }
      segs.push({ text: text.slice(i, j), type });
      i = j;
    }
    const P = rubyNormStr(pronunciation);
    // Cycle 129: the score is additive per segment
    // (|rubyLen - textCodepoints*2|), so the DP keeps the best
    // suffix score + a linked node instead of building up to 10
    // full solution arrays per state and re-scoring each with a
    // reduce. Selection semantics are unchanged: consume lengths
    // are tried ascending, at most 10 valid lengths are considered,
    // lowest total score wins, ties keep the shortest length
    // (the old stable sort over ascending lengths). Long keigo
    // lines were the cold-cost tail (~5.7ms desktop, far worse
    // headless) on first sight of each pair.
    for (const seg of segs) {
      if (seg.type === 'c') seg.cpLen = [...seg.text].length;
      else seg.lit = rubyNormStr(seg.text);
    }
    const memo = new Map();
    const stride = P.length + 1;
    function solve(si, pi) {
      if (si === segs.length) return pi === P.length ? END_NODE : null;
      const key = si * stride + pi;
      if (memo.has(key)) return memo.get(key);
      const seg = segs[si];
      let res = null;
      if (seg.type === 'k') {
        if (P.startsWith(seg.lit, pi)) {
          const rest = solve(si + 1, pi + seg.lit.length);
          if (rest) res = { score: rest.score, seg: { text: seg.text }, next: rest };
        }
      } else if (seg.type === 'p') {
        if (P.startsWith(seg.lit, pi)) {
          const rest = solve(si + 1, pi + seg.lit.length);
          if (rest) res = { score: rest.score, seg: { text: seg.text }, next: rest };
        }
        if (!res) {
          const rest = solve(si + 1, pi);
          if (rest) res = { score: rest.score, seg: { text: seg.text }, next: rest };
        }
      } else {
        let valid = 0;
        for (let len = 1; pi + len <= P.length; len++) {
          const rest = solve(si + 1, pi + len);
          if (rest) {
            valid++;
            const score = Math.abs(len - seg.cpLen * 2) + rest.score;
            if (!res || score < res.score) {
              res = { score, seg: { text: seg.text, ruby: pronunciation.slice(pi, pi + len) }, next: rest };
            }
            if (valid >= 10) break;
          }
        }
      }
      memo.set(key, res);
      return res;
    }
    const head = solve(0, 0);
    if (!head) return null;
    const out = [];
    for (let node = head; node && node.seg; node = node.next) out.push(node.seg);
    return out;
  }
  const END_NODE = { score: 0, seg: null, next: null };
  // Cycle 96: alignment is a pure function of (text, pronunciation)
  // but the DP costs ~0.39ms for a typical keigo dialogue line and
  // up to ~3.6ms for long ones (headless) — paid again on every
  // parry prompt and every re-render of the same line. Cache the
  // segment list by exact input pair; callers only read it.
  const rubyAlignCache = new Map();
  function alignRubySegments(text, pronunciation) {
    const key = `${text}\u0000${pronunciation}`;
    let out = rubyAlignCache.get(key);
    if (out === undefined) {
      out = alignRubySegmentsCompute(text, pronunciation);
      if (rubyAlignCache.size > 6000) rubyAlignCache.clear();
      rubyAlignCache.set(key, out);
    }
    return out;
  }
  function buildRubyHtml(text, pronunciation, showPitch) {
    if (!text) return '';
    if (!pronunciation || text === pronunciation) return escapeHtml(text);
    let raw = alignRubySegments(text, pronunciation);
    if (!raw) {
      // Clause fallback: align each 。、！？ clause separately so one
      // mismatched clause does not strip furigana from the rest.
      const splitClauses = (str) => str.split(/(?<=[。、！？])/).filter(Boolean);
      const textClauses = splitClauses(text);
      const pronClauses = splitClauses(pronunciation);
      if (textClauses.length > 1 && textClauses.length === pronClauses.length) {
        raw = [];
        for (let c = 0; c < textClauses.length; c++) {
          const part = alignRubySegments(textClauses[c], pronClauses[c]);
          if (part) raw.push(...part);
          else raw.push({ text: textClauses[c] });
        }
      }
    }
    if (!raw) return escapeHtml(text);
    let kanjiIndex = 0;
    return raw.map((seg) => {
      if (seg.ruby) {
        const isHigh = showPitch && (kanjiIndex % 2 === 0);
        kanjiIndex++;
        const cls = isHigh ? ' class="pitch-high"' : '';
        return `<ruby${cls}>${escapeHtml(seg.text)}<rt>${escapeHtml(seg.ruby)}</rt></ruby>`;
      }
      return escapeHtml(seg.text);
    }).join('');
  }


  // Cycle 290 (user feedback): quiz surfaces rendered options,
  // questions and explanations as plain text, so kanji in them had
  // no furigana even though the headword prompts did (grammar
  // options 276/400, keigo options 1,578, diary questions 617,
  // anime options 78 carry kanji). Build a word->reading index
  // from every aligned pair the game already ships (vocab/idiom/
  // anime/diary headwords and examples, keigo dialogue alignment,
  // grammar mono-ruby tokens) and annotate plain quiz text with
  // longest-match ruby. Unknown kanji stay plain: no furigana
  // beats wrong furigana (cycle 41 rule). Reading-test surfaces
  // (review card front before reveal) never call this.
  let kanjiIndexCache = null;
  function kanjiReadingIndex() {
    const pools = [db.vocab, db.idioms, db.grammar, db.keigo,
      db.animeQuotes, db.diaries];
    if (kanjiIndexCache
      && kanjiIndexCache.pools.every((pool, i) => pool === pools[i])) {
      return kanjiIndexCache.index;
    }
    const index = new Map();
    // Cycle 294 (user report): the commuter quiz option
    // 少し通していただけますか got 通=つう (from a diary token
    // 交通-style reading) instead of とお, while the dialogue
    // above it showed the authored reading. First-wins indexing
    // let one context-bound reading claim a surface that other
    // shipped data reads differently (通 = つう/とお/かよ,
    // 分 = ぷん/わ, 入 = い/はい...). A surface with conflicting
    // readings is ambiguous: drop it rather than guess (no
    // furigana beats wrong furigana). The stem entries below
    // (通し=とおし, 分か=わか) keep the common verb/adjective
    // contexts covered with the reading their okurigana proves.
    const ambiguous = new Set();
    const add = (word, reading) => {
      const w = String(word || '').trim();
      const r = String(reading || '').trim();
      if (!w || !r || w === r || !KANJI_RE.test(w)) return;
      if (!/^[ぁ-んァ-ヶー]+$/.test(r)) return;
      // Cycle 320: reject alignment artifacts starting with mora-only
      // kana (ん/っ/small kana/ー) or head/tail kana mismatches
      // (e.g. diary token お湯=>ゆ, 人形焼=>んぎょうやき, 言い返し=>いいかえ).
      if (/^[んっゃゅょぁぃぅぇぉー]/.test(r)) return;
      if (w.startsWith('を')) return;
      const firstCh = w[0];
      if (/[ぁ-ん]/.test(firstCh) && !r.startsWith(firstCh)) return;
      const lastCh = w[w.length - 1];
      if (/[ぁ-ん]/.test(lastCh) && !r.endsWith(lastCh)) return;
      if (ambiguous.has(w)) return;
      const prev = index.get(w);
      if (prev === undefined) index.set(w, r);
      else if (prev !== r) {
        index.delete(w); ambiguous.add(w);
        // A stem conflict (降り=おり/ふり, 張っ=はっ/ぱっ) proves
        // the bare kanji is context-bound too: drop its entry so
        // 降りる never falls back to 降=ふ.
        const chars = [...w];
        if (chars.length >= 2 && KANJI_RE.test(chars[0])
          && /^[ぁ-んァ-ヶー]$/.test(chars[1])) {
          index.delete(chars[0]);
          ambiguous.add(chars[0]);
        }
      }
    };
    // Stem entry: kanji segment + the okurigana kana after it.
    // The kana pins the reading (通して -> 通し=とおし,
    // 分かります -> 分か=わか, 入りました -> 入り=はいり vs
    // 入れて -> 入れ=いれ), so longest-match picks the reading
    // this context actually uses. Two kana are added as well:
    // one kana sometimes still collides (分かり vs 分かち,
    // 降りる=おりる vs 降り出す=ふりだす) and the longer stem
    // is the one the conjugation proves.
    const addStem = (text, ruby, nextText) => {
      // Only a leading kana run counts as okurigana.
      const lead = [];
      for (const c of [...String(nextText || '')]) {
        if (lead.length >= 2 || !/^[ぁ-んァ-ヶー]$/.test(c)) break;
        lead.push(c);
      }
      if (!lead.length) return;
      add(text + lead[0], ruby + lead[0]);
      if (lead.length === 2) {
        add(text + lead.join(''), ruby + lead.join(''));
      }
    };
    const addAligned = (text, pronunciation) => {
      if (!text || !pronunciation) return;
      const segs = alignRubySegments(text, pronunciation);
      if (!segs) return;
      // Segment-derived single-kanji readings are context-bound
      // (解 = と in 解く, かい in 了解): only multi-char segments
      // are safe bare entries; single kanji enter via their
      // okurigana stem instead.
      segs.forEach((seg, i) => {
        if (!seg.ruby) return;
        if ([...seg.text].length >= 2) add(seg.text, seg.ruby);
        const next = segs[i + 1];
        if (next && !next.ruby) addStem(seg.text, seg.ruby, next.text);
      });
    };
    for (const v of db.vocab || []) {
      add(v.word, v.reading);
      addAligned(v.exampleJa, v.exampleReading);
    }
    for (const i of db.idioms || []) {
      add(i.idiom, i.reading);
      addAligned(i.exampleJa, i.exampleReading);
    }
    for (const q of db.animeQuotes || []) {
      addAligned(q.quoteJa, q.quoteReading);
      for (const v of q.vocabulary || []) add(v.word, v.reading);
    }
    for (const d of db.diaries || []) {
      const tokens = d.contentJp || [];
      tokens.forEach((t, i) => {
        if (!t.ruby) return;
        add(t.text, t.ruby);
        // Diary tokens split okurigana into the next token
        // (起|きました, 空|いて): the stem entry keeps the
        // context reading after the bare kanji goes ambiguous.
        const next = tokens[i + 1];
        if (next && !next.ruby) addStem(t.text, t.ruby, next.text);
      });
      for (const v of d.vocabulary || []) add(v.word, v.reading);
    }
    for (const g of db.grammar || []) {
      const texts = [g.quiz && g.quiz.question,
        ...(g.comparisonPoints || []).map((c) => c.exampleJa)];
      for (const text of texts) {
        for (const m of String(text || '')
          .matchAll(/\[([^|\]]+)\|([^|\]\n]+)(?:\|(?:high|low))?\]/g)) {
          add(m[1], m[2]);
        }
      }
    }
    for (const lesson of db.keigo || []) {
      for (const line of lesson.dialogue || []) {
        addAligned(line.text, line.pronunciation);
      }
      for (const v of lesson.vocab || []) {
        add(v.word, v.reading || deriveKeigoReading(lesson, v));
      }
    }
    // Authored word(reading) glosses inside quiz text itself
    // (diary explanations are full of them) are exact entries.
    const glossTexts = [];
    for (const g of db.grammar || []) {
      if (g.quiz) glossTexts.push(g.quiz.question, g.quiz.explanation);
    }
    for (const q of db.animeQuotes || []) {
      if (q.quiz) glossTexts.push(q.quiz.question, q.quiz.explanation);
    }
    for (const d of db.diaries || []) {
      for (const q of d.quiz || []) glossTexts.push(q.question, q.explanation);
    }
    for (const text of glossTexts) {
      for (const m of String(text || '')
        .matchAll(/([一-龯㐀-䶿々ヶぁ-んァ-ヶー]{1,10})\(([ぁ-んァ-ヶー]+)\)/g)) {
        if ([...m[1]].length >= 2) add(m[1], m[2]);
      }
    }
    // Standard readings for compounds the shipped data never
    // aligns as a unit (quiz options are their only appearance).
    const overrides = {
      'お疲れ様': 'おつかれさま', '了解': 'りょうかい', '天才': 'てんさい',
      '申す': 'もうす', '申し訳': 'もうしわけ', '紛失': 'ふんしつ',
      '出産': 'しゅっさん', '喰らう': 'くらう', '厳しい': 'きびしい',
      '申します': 'もうします', 'お先に': 'おさきに', '芸能人': 'げいのうじん',
      '誠に': 'まことに', '喰らえ': 'くらえ',
      // Rendaku / keigo contexts the index cannot prove alone:
      // いつ頃 is always ごろ, 私ども always わたくしども, and
      // 鋭い is するどい (わるい is 狡い, a different word).
      'いつ頃': 'いつごろ', '私ども': 'わたくしども',
      '鋭い': 'するどい', '何な': 'なんな',
      // Alignment artifacts minted 用意い=よううい from
      // ご用意いただく; pin the real reading at both lengths.
      '用意': 'ようい', '用意い': 'よういい',
      '用意いた': 'よういいた',
      'ご用意いただく': 'ごよういいただく',
      // Cycle 303 (user report): Meiji Jingu shrine-visit quiz
      // option 初詣 fell back to 初=はじ + bare 詣 because the
      // vocab example alignment (初詣=はつもう, 神社=でじんじゃ)
      // conflicted with keigo (初詣=はつもうで) and marked 初詣
      // ambiguous. Pin shrine vocabulary readings here so they
      // stay stable and cannot regress.
      '初詣': 'はつもうで', '神社': 'じんじゃ',
      '巫女': 'みこ', '作法': 'さほう', '参拝': 'さんぱい',
      // Cycle 320: full yomigana audit pins — Asakusa incense/worship,
      // regional zone compounds, and rendaku/poisoned readings.
      '氷': 'こおり', 'かき氷': 'かきごおり',
      '通って': 'とおって', '通る': 'とおる',
      '十分ほど': 'じゅっぷんほど', '十五分ほど': 'じゅうごふんほど',
      '落ち着いた': 'おちついた', '落ち着い': 'おちつい',
      '落ち着く': 'おちつく', '落ち着': 'おちつ',
      '町並み': 'まちなみ', '街並み': 'まちなみ', '町並': 'まちな',
      'ゴミ箱': 'ごみばこ', '通り沿い': 'とおりぞい', '川沿い': 'かわぞい',
      '兄ちゃん': 'にいちゃん',
      // Asakusa incense / Senso-ji / Nakamise / Skytree
      '常香炉': 'じょうこうろ', 'お線香': 'おせんこう', '線香': 'せんこう',
      '煙': 'けむり', '浴びる': 'あびる', '浴びて': 'あびて', '浴び': 'あび',
      '賢く': 'かしこく', '賢い': 'かしこい', '柏手': 'かしわで',
      '浅草寺': 'せんそうじ', '浅草': 'あさくさ',
      '仲見世': 'なかみせ', '仲見世通り': 'なかみせどおり',
      '雷門': 'かみなりもん', '五重塔': 'ごじゅうのとう',
      '人力車': 'じんりきしゃ', '人形焼き': 'にんぎょうやき', '人形焼': 'にんぎょうやき',
      '焼きたて': 'やきたて', '食べ歩き': 'たべあるき',
      '突き当たり': 'つきあたり', '本堂': 'ほんどう',
      '隅田川': 'すみだがわ', '下町': 'したまち',
      '展望台': 'てんぼうだい', '富士山': 'ふじさん',
      '一袋': 'ひとふくろ', '何番線': 'なんばんせん', '一番線': 'いちばんせん',
      '銀座線': 'ぎんざせん', '手を合わせる': 'てをあわせる',
      '手を合わせて': 'てをあわせて', '合わせる': 'あわせる', '合わせて': 'あわせて',
      // Harajuku / Meiji Jingu
      '原宿': 'はらじゅく', '明治神宮': 'めいじじんぐう',
      '竹下通り': 'たけしたどおり', '代々木公園': 'よよぎこうえん',
      '路地': 'ろじ', '機種': 'きしゅ', '商売繁盛': 'しょうばいはんじょう',
      '猫耳': 'ねこみみ', '新刊': 'しんかん', '木陰': 'こかげ',
      '絵馬': 'えま', '鳥居': 'とりい', '拝殿': 'はいでん',
      'お似合い': 'おにあい', '似合って': 'にあって', '似合い': 'にあい',
      // Kyoto / Fushimi / Gion
      '祇園': 'ぎおん', '祇園祭': 'ぎおんまつり', '花見小路': 'はなみこうじ',
      '千本鳥居': 'せんぼんとりい', '御朱印': 'ごしゅいん', '授与所': 'じゅよしょ',
      '竹林': 'ちくりん', '小道': 'こみち', '宇治抹茶': 'うじまっちゃ',
      '生菓子': 'なまがし', 'お品書き': 'おしながき', '茶の湯': 'ちゃのゆ',
      '一期一会': 'いちごいちえ', '着付け': 'きつけ',
      '苔色': 'こけいろ', '紺色': 'こんいろ', '紅葉': 'もみじ',
      '関西空港': 'かんさいくうこう',
      // Osaka / Dotonbori
      '道頓堀': 'どうとんぼり', '戎橋': 'えびすばし',
      '大阪梅田': 'おおさかうめだ', '梅田': 'うめだ',
      '阪急線': 'はんきゅうせん', '京阪線': 'けいはんせん',
      '淀屋橋': 'よどやばし', '準急': 'じゅんきゅう',
      'たこ焼き': 'たこやき', 'お好み焼き': 'おこのみやき',
      '豚玉': 'ぶただま', '串カツ': 'くしかつ', '二度づけ': 'にどづけ',
      '飴ちゃん': 'あめちゃん', '漫才': 'まんざい', '遊覧船': 'ゆうらんせん',
      '青のり': 'あおのり', 'かつお節': 'かつおぶし', '鉄板': 'てっぱん',
      // Cycle 462: Kuromon crab lesson — 市場 is the food market
      // (いちば), not the stock market (しじょう); 海の幸 is a set phrase.
      '市場': 'いちば', '海の幸': 'うみのさち',
      // Cycle 464: Heiwa kijimuna lesson — Tomari port, Heiwa-dori.
      '泊': 'とまり', '平和通り': 'へいわどおり', '船': 'ふね',
      // Okinawa
      '那覇': 'なは', '那覇空港': 'なはくうこう', '羽田空港': 'はねだくうこう',
      '国際通り': 'こくさいどおり', '首里城': 'しゅりじょう',
      '沖縄そば': 'おきなわそば', '紅生姜': 'べにしょうが', '黒糖': 'こくとう',
      '琉球ガラス': 'りゅうきゅうガラス', '琉球': 'りゅうきゅう',
      '三線': 'さんしん', '島唄': 'しまうた', '救命胴衣': 'きゅうめいどうい',
      '珊瑚': 'さんご', '預け荷物': 'あずけにもつ', '保安検査': 'ほあんけんさ',
      '搭乗券': 'とうじょうけん', '搭乗口': 'とうじょうぐち',
      '航空券': 'こうくうけん', '透明度': 'とうめいど',
      // Sapporo
      '札幌': 'さっぽろ', '新千歳空港': 'しんちとせくうこう',
      '大通公園': 'おおどおりこうえん', '大通会場': 'おおどおりかいじょう',
      '雪まつり': 'ゆきまつり', '雪像': 'せつぞう', '時計台': 'とけいだい',
      '柴犬': 'しばいぬ', '氷点下': 'ひょうてんか', '吹雪い': 'ふぶい', '吹雪': 'ふぶき',
      '通る証': 'とおるあかし',
      '雪見露天風呂': 'ゆきみろてんぶろ', '雪灯籠': 'ゆきどうろう',
      '氷雪': 'ひょうせつ', '除雪': 'じょせつ', '欠航': 'けっこう',
      '防寒着': 'ぼうかんぎ', '路面凍結': 'ろめんとうけつ',
      '裏起毛': 'うらきもう', '試し履き': 'ためしばき',
      '厚手': 'あつで', '手ぶら': 'てぶら', '二条風': 'にじょうふう',
      '味噌ラーメン': 'みそラーメン', '生ラム': 'なまラム',
      '鉄鍋': 'てつなべ', '火傷': 'やけど',
      '特急': 'とっきゅう', '防水': 'ぼうすい', '商店街': 'しょうてんがい',
      '見上げ': 'みあげ', '前掛け': 'まえかけ', '似合う': 'にあう',
      '似合っ': 'にあっ', '息苦し': 'いきぐるし', '座席': 'ざせき',
      '通路側': 'つうろがわ', '東側': 'ひがしがわ', '日差し': 'ひざし',
      '手袋': 'てぶくろ', '屋根': 'やね', '黒門風': 'くろもんふう',
      '牧志風': 'まきしふう', '百個': 'ひゃっこ', '三袋': 'さんふくろ'
    };
    for (const [w, r] of Object.entries(overrides)) {
      ambiguous.delete(w);
      index.set(w, r);
    }
    kanjiIndexCache = { pools, index };
    return index;
  }
  function annotatePlainKanji(text, showPitch) {
    const index = kanjiReadingIndex();
    const KANJI_RUN_RE = /[一-龯㐀-䶿々ヶ]/;
    let out = '';
    let i = 0;
    let prevMatched = false;
    // Cycle 489 (user feedback): authored parenthetical readings
    // (自動販売機(じどうはんばいき), 往復(おうふく)) render as yomigana
    // ruby on the word, never as a bracketed reading after it.
    // Cycle 624: village lesson rules author the same gloss with a
    // space (片道 (かたみち) vs 往復 (おうふく), 84 spots); the space
    // form slipped past and showed ruby + bracketed reading doubled.
    const PAREN_READING_RE = /^([おご]?[一-龯㐀-䶿々ヶ][一-龯㐀-䶿々ヶぁ-んァ-ヶー]*?)\s*[(（]([ぁ-んァ-ヶー]+)[)）]/;
    while (i < text.length) {
      const paren = PAREN_READING_RE.exec(text.slice(i));
      if (paren && KANJI_RE.test(paren[1])) {
        const ruby = buildRubyHtml(paren[1], paren[2], showPitch);
        out += ruby.includes('<ruby') ? ruby
          : `<ruby>${escapeHtml(paren[1])}<rt>${escapeHtml(paren[2])}</rt></ruby>`;
        prevMatched = true;
        i += paren[0].length;
        continue;
      }
      let matched = null;
      // Match may start with kana (お疲れ様, ご提案): try every
      // position, but the candidate must contain kanji.
      for (let len = Math.min(10, text.length - i); len >= 1; len--) {
        const cand = text.slice(i, i + len);
        if (!KANJI_RE.test(cand)) continue;
        // Cycle 320: never slice into an unindexed multi-kanji run
        // from the left (after an unmatched bare kanji, prevents
        // 特|急が->特いそが, 防|水で->防みずで, 黒門|風の->黒門かぜの)
        // or match a lone bare kanji before another kanji.
        if (!prevMatched && i > 0 && KANJI_RUN_RE.test(cand[0])
          && KANJI_RUN_RE.test(text[i - 1])) {
          continue;
        }
        if (len === 1 && ((i > 0 && KANJI_RUN_RE.test(text[i - 1]))
          || (i + 1 < text.length && KANJI_RUN_RE.test(text[i + 1])))) {
          continue;
        }
        const reading = index.get(cand);
        if (reading) { matched = { cand, reading }; break; }
      }
      if (matched) {
        out += buildRubyHtml(matched.cand, matched.reading, showPitch);
        prevMatched = true;
        i += matched.cand.length;
      } else {
        out += escapeHtml(text[i]);
        prevMatched = false;
        i++;
      }
    }
    return out;
  }
  // Annotate plain quiz text (question / option / explanation).
  // Mono-ruby markup [漢字|よみ] keeps its authored reading; the
  // unmarked remainder gets index-based furigana.
  function annotateKanjiHtml(text, showPitch) {
    const str = String(text == null ? '' : text);
    if (!KANJI_RE.test(str)) return escapeHtml(str);
    const parts = str.split(/(\[[^|\]]+\|[^|\]\n]+(?:\|(?:high|low))?\])/g);
    return parts.map((part) => {
      if (/^\[[^|\]]+\|/.test(part)) return parseMonoRubyHtml(part, showPitch);
      return annotatePlainKanji(part, showPitch);
    }).join('');
  }
  // Cycle 290: explanation enrichment. Every quiz explanation now
  // names the key words in the question (word + reading + meaning)
  // and the grammar point it tests, assembled from the content
  // data instead of hand-writing thousands of explanations.
  function quizKeyWords(words, limit) {
    const seen = new Set();
    const rows = [];
    for (const w of words || []) {
      if (!w || !w.word || seen.has(w.word)) continue;
      seen.add(w.word);
      const reading = w.reading
        || kanjiReadingIndex().get(String(w.word).trim()) || '';
      rows.push(`${w.word}${reading && reading !== w.word ? `(${reading})` : ''}`
        + `${w.meaning ? ` — ${w.meaning}` : ''}`);
      if (rows.length >= (limit || 3)) break;
    }
    return rows;
  }
  function quizExplanationExtras(words, grammarPoints) {
    const T = (str) => (typeof window !== 'undefined' && window.KotobaI18n)
      ? window.KotobaI18n.t(str) : str;
    // Cycle 292: structured lines, not one running sentence —
    // the explanation renderer turns the section titles into
    // headings and each ・ line into a list item (user feedback:
    // a single line of words/grammar was fatiguing to read).
    const parts = [];
    const keyWords = quizKeyWords(words, 3);
    if (keyWords.length) {
      parts.push(T('주요 단어'));
      for (const row of keyWords) parts.push(`・${row}`);
    }
    const grammarRows = [];
    for (const g of (grammarPoints || []).slice(0, 2)) {
      if (!g) continue;
      const rule = g.rule || g.pattern || g.title || '';
      const expl = g.explanation || g.meaning || g.summary || '';
      if (rule && expl) grammarRows.push(`・${rule} — ${T(expl)}`);
      else if (expl) grammarRows.push(`・${T(expl)}`);
    }
    if (grammarRows.length) {
      parts.push(T('문법 포인트'));
      parts.push(...grammarRows);
    }
    return parts.length ? `\n${parts.join('\n')}` : '';
  }
  // Vocab entries from the global deck whose headword appears in
  // the given texts (grammar questions name their key words but
  // carry no vocab list of their own).
  function vocabInTexts(texts, limit) {
    const hay = (texts || []).filter(Boolean).join('\n');
    if (!hay) return [];
    return (db.vocab || [])
      .filter((v) => v.word && v.word.length >= 2 && hay.includes(v.word))
      .sort((a, b) => b.word.length - a.word.length)
      .slice(0, limit || 3);
  }

  function renderRubySegmentsHtml(segments, showPitch) {
    if (!Array.isArray(segments)) return '';
    let idx = 0;
    return segments.map((s) => {
      if (s.ruby) {
        const cls = showPitch && (idx++ % 2 === 0) ? ' class="pitch-high"' : '';
        return `<ruby${cls}>${escapeHtml(s.text)}<rt>${escapeHtml(s.ruby)}</rt></ruby>`;
      }
      return escapeHtml(s.text);
    }).join('');
  }

  // --- FSRS-5 CORE (cycle 35) ---
  function fsrsInitStability(rating) {
    return Math.max(FSRS_MIN_STABILITY, FSRS_W[rating - 1]);
  }
  function fsrsInitDifficulty(rating) {
    return clamp(FSRS_W[4] - Math.exp(FSRS_W[5] * (rating - 1)) + 1, 1, 10);
  }
  function fsrsRetrievability(elapsedDays, stability) {
    const t = Math.max(0, Number(elapsedDays) || 0);
    const s0 = Math.max(FSRS_MIN_STABILITY, Number(stability) || FSRS_MIN_STABILITY);
    return Math.pow(1 + FSRS_FACTOR * t / s0, FSRS_DECAY);
  }
  function fsrsNextDifficulty(difficulty, rating) {
    // Cycle 41: FSRS-5 linear damping — the grade step shrinks as D
    // approaches 10 ((10-D)/9), so one lapse cannot slam D from
    // 5.25 to 8.15 and Hard x3 cannot saturate it at the cap.
    const delta = difficulty - FSRS_W[6] * (rating - 3) * (10 - difficulty) / 9;
    const reverted = FSRS_W[7] * fsrsInitDifficulty(4) + (1 - FSRS_W[7]) * delta;
    return clamp(reverted, 1, 10);
  }
  function fsrsRecallStability(stability, difficulty, retrievability, rating) {
    const hardPenalty = rating === 2 ? FSRS_W[15] : 1;
    const easyBonus = rating === 4 ? FSRS_W[16] : 1;
    const growth = Math.exp(FSRS_W[8]) * (11 - difficulty)
      * Math.pow(stability, -FSRS_W[9])
      * (Math.exp(FSRS_W[10] * (1 - retrievability)) - 1)
      * hardPenalty * easyBonus;
    return stability * (1 + growth);
  }
  function fsrsPostLapseStability(stability, difficulty, retrievability) {
    const s = FSRS_W[11] * Math.pow(difficulty, -FSRS_W[12])
      * (Math.pow(stability + 1, FSRS_W[13]) - 1)
      * Math.exp(FSRS_W[14] * (1 - retrievability));
    return Math.min(s, stability);
  }
  // Same-day reviews use the short-term formula. Hard (2) must not
  // grow stability (the pre-cycle-35 "rating 2 trap": pressing Hard
  // on a word you barely know still pushed it days away), and Good
  // in a learning step grows it so graduation intervals are earned.
  function fsrsShortTermStability(stability, rating) {
    let sinc = Math.exp(FSRS_W[17] * (rating - 3 + FSRS_W[18]));
    if (rating >= 2) sinc = Math.max(sinc, 1);
    return stability * sinc;
  }
  function cardStateOf(card) {
    if (card && CARD_STATES.includes(card.state)) return card.state;
    return card && card.reps > 0 ? 'review' : 'new';
  }
  // Cycle 35 card-type inference for pre-cycle-35 saves. Keigo lesson
  // vocab also carries source "경어 (레슨 제목)", so an expression card
  // is only inferred when the meaning IS the lesson title (the
  // keigoQuizSrsWord fallback shape); vocab glosses stay vocab.
  function inferCardType(entry) {
    if (!entry) return 'vocab';
    if (CARD_TYPES.includes(entry.cardType)) return entry.cardType;
    const source = String(entry.source || '');
    if (source === '헷갈리는 문법' || source.startsWith('문법')) return 'grammar';
    if (/^관용구\s*\(/.test(source)) return 'idiom';
    const keigo = /^경어\s*\((.+)\)$/.exec(source);
    if (keigo && String(entry.meaning || '') === keigo[1]) return 'keigo';
    return 'vocab';
  }
  function cardTypeOf(card) {
    return inferCardType(card);
  }

  // --- CYCLE 65 CARD IDENTITY ---
  // The deck used to key cards by headword alone, so homographs
  // (注ぐ つぐ/そそぐ, 辛い からい/つらい), same-reading sense
  // variants (打ち上げ 뒤풀이/발사) and different card types sharing
  // a surface collapsed into one card, and content enrichment merged
  // readings/examples across variants. Identity is now
  // v1|<cardType>|<word>|<normalizedReading>|<senseKey> with each
  // component encodeURIComponent'd. normalizedReading strips spaces
  // and folds katakana to hiragana, so spelling variants of one
  // reading (省エネ しょうえね/しょうエネ) stay one card. senseKey
  // comes only from an explicit entry.senseKey/senseId in the data —
  // never from the meaning string, whose wording variants (窓口
  // 민원 창구/창구) would explode the deck into duplicate cards.
  function normalizedReading(reading) {
    return String(reading || '').replace(/\s+/g, '')
      .replace(/[ァ-ヶ]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0x60));
  }
  function senseKeyOf(entry) {
    if (!entry || typeof entry !== 'object') return '';
    return String(entry.senseKey || entry.senseId || '').trim();
  }
  // Cycle 96: identity keys for dataset entries (keigo/anime/vocab
  // objects are stable for the session) were recomputed on every
  // batch scan — cardForEntryWithDeckIndex + isSeenWord over the
  // 1,008 parry-source vocab entries cost ~10.4ms of deckKeyForEntry
  // alone per full scan (headless), which made a fresh profile's
  // parry the most expensive case (~5.8ms/call). Cache by entry
  // identity, validated against every field the key derives from
  // (word/reading/sense/cardType, plus source/meaning which feed
  // inferCardType), so an in-place mutation can never serve a
  // stale key.
  const deckKeyCache = new WeakMap();
  function deckKeyForEntry(entry) {
    if (!entry || typeof entry !== 'object') return '';
    const cached = deckKeyCache.get(entry);
    if (cached
      && cached.word === entry.word
      && cached.reading === entry.reading
      && cached.senseKey === entry.senseKey
      && cached.senseId === entry.senseId
      && cached.cardType === entry.cardType
      && cached.source === entry.source
      && cached.meaning === entry.meaning) {
      return cached.key;
    }
    const word = String(entry.word || '').trim();
    const key = !word ? '' : ['v1', inferCardType(entry), word,
      normalizedReading(entry.reading), senseKeyOf(entry)]
      .map((part) => encodeURIComponent(part)).join('|');
    deckKeyCache.set(entry, {
      word: entry.word, reading: entry.reading,
      senseKey: entry.senseKey, senseId: entry.senseId,
      cardType: entry.cardType, source: entry.source,
      meaning: entry.meaning, key
    });
    return key;
  }
  // The identity key a deck card lives under. Cards carry cardKey
  // (stamped at registration/migration); fall back to deriving it
  // from the card fields for hand-built cards in tests/callers.
  function cardKeyOf(card) {
    if (!card || typeof card !== 'object') return '';
    if (typeof card.cardKey === 'string' && card.cardKey) return card.cardKey;
    return deckKeyForEntry(card);
  }
  function parseCardKey(key) {
    const parts = String(key || '').split('|');
    if (parts.length !== 5 || parts[0] !== 'v1') return null;
    try {
      const [v, cardType, word, reading, senseKey] = parts.map(decodeURIComponent);
      return { v, cardType, word, reading, senseKey };
    } catch (e) { return null; }
  }
  function isCardKey(key) { return !!parseCardKey(key); }
  // Could this deck card be the same variant as this entry? Type must
  // match; reading/sense may be missing on one side (legacy cards,
  // reading-less registrations) but never contradictory. When the
  // sense is known on only one side, the meanings must match exactly
  // — that is what tells a legacy パンフレット travel card apart
  // from the movie variant instead of adopting it for both.
  function cardMatchesEntry(card, entry) {
    if (!card || !entry || String(card.word || '').trim() !== String(entry.word || '').trim()) return false;
    if (inferCardType(card) !== inferCardType(entry)) return false;
    const cr = normalizedReading(card.reading);
    const er = normalizedReading(entry.reading);
    if (cr && er && cr !== er) return false;
    const cs = senseKeyOf(card);
    const es = senseKeyOf(entry);
    if (cs && es && cs !== es) return false;
    if (!!cs !== !!es) {
      const cm = String(card.meaning || '').trim();
      const em = String(entry.meaning || '').trim();
      if (!cm || !em || cm !== em) return false;
    }
    return true;
  }
  // Cycle 92: parsed nextReviewAt cache. Due/workload/return scans
  // walk the whole deck on render paths and used to construct a
  // Date per card per scan (and per sort comparison). WeakMap keyed
  // by the card object, validated against the source value so an
  // in-place reschedule cannot serve a stale timestamp.
  const cardNextReviewMsCache = new WeakMap();
  function cardNextReviewMs(card) {
    if (!card || !card.nextReviewAt) return NaN;
    let cached = cardNextReviewMsCache.get(card);
    if (!cached || cached.value !== card.nextReviewAt) {
      cached = {
        value: card.nextReviewAt,
        ms: new Date(card.nextReviewAt).getTime()
      };
      cardNextReviewMsCache.set(card, cached);
    }
    return cached.ms;
  }
  // Cycle 352 (G10): a review-state card is due from the start of
  // its due day (04:00 KST, Anki-style rollover), not at the exact
  // time of day it was last graded. Grading at 23:00 with a 1-day
  // interval used to make the card due tomorrow 23:00, so the next
  // morning session missed it while the forecast already counted
  // it as tomorrow's load. Learning/relearning steps are minute
  // measurements and keep their exact time. Existing saves need no
  // migration: cardDueMs derives the day start from nextReviewAt.
  /*DUE-DAY-CORE-START*/
  const DUE_DAY_START_HOUR_KST = 4;
  function dueDayStartMs(nextMs) {
    const t = Number(nextMs);
    if (!Number.isFinite(t)) return NaN;
    const kstDay = Math.floor((t + 9 * 3600000) / 86400000);
    return kstDay * 86400000 + DUE_DAY_START_HOUR_KST * 3600000 - 9 * 3600000;
  }
  // Cycle 353 (G10): the streak study day uses the same 04:00 KST
  // rollover as due cards. Studying 23:30 -> 00:30 used to count as
  // two streak days in one hour (midnight boundary), while the due
  // queue still treated it as one day. Now 00:00-03:59 belongs to
  // the previous study day everywhere the streak is read or written.
  function studyDayStartMs(nowMs) {
    const t = Number(nowMs);
    if (!Number.isFinite(t)) return NaN;
    const start = dueDayStartMs(t);
    return t < start ? start - 86400000 : start;
  }
  function cardDueMs(card) {
    const next = cardNextReviewMs(card);
    if (!Number.isFinite(next) || cardStateOf(card) !== 'review') return next;
    return Math.min(next, dueDayStartMs(next));
  }
  /*DUE-DAY-CORE-END*/
  function studyDayStr(date) {
    const d = date || new Date();
    const ms = d && typeof d.getTime === 'function' ? d.getTime() : NaN;
    if (!Number.isFinite(ms)) return toDateStr(d);
    return toDateStr(new Date(studyDayStartMs(ms) + 3600000));
  }
  // Exact-variant deck lookup for an entry object. Exact identity key
  // first; otherwise a unique compatible card (legacy sense-less /
  // reading-less card), preferring an exact meaning match when
  // several variants are compatible. Ambiguous under-specified
  // entries resolve to null rather than merging into a wrong variant.
  function resolveCompatibleCard(entry, compatible) {
    if (!compatible.length) return null;
    if (compatible.length === 1) return compatible[0];
    const meaning = String(entry.meaning || '').trim();
    const byMeaning = meaning
      ? compatible.filter((c) => String(c.meaning || '').trim() === meaning) : [];
    return byMeaning.length === 1 ? byMeaning[0] : null;
  }
  function cardForEntry(entry) {
    if (!entry || typeof entry !== 'object' || !entry.word) return null;
    const deck = profile.fsrsDeck || {};
    const exact = deck[deckKeyForEntry(entry)];
    if (exact) return exact;
    const compatible = Object.values(deck).filter((c) => cardMatchesEntry(c, entry));
    return resolveCompatibleCard(entry, compatible);
  }
  // Cycle 92: batch lookup index. cardForEntry's exact-key hit is
  // cheap, but a miss scans the whole deck — batch callers over the
  // 852-entry vocab (weighted sign target, uncollected-word pick,
  // codex counts) became O(entries x deck) on a mature deck with
  // many uncollected entries. Build headword -> cards once per
  // batch; resolution rules (exact key, compatible variants,
  // meaning disambiguation) are identical to cardForEntry.
  function deckCardsByWord() {
    const byWord = new Map();
    for (const card of Object.values(profile.fsrsDeck || {})) {
      if (!card || !card.word) continue;
      const word = String(card.word).trim();
      if (!word) continue;
      const list = byWord.get(word);
      if (list) list.push(card);
      else byWord.set(word, [card]);
    }
    return byWord;
  }
  // Cycle 97: exact-key hits never need the headword index; build it
  // only on the first miss in a batch (beginner track / uncollected
  // pick rebuilt a 2,872-entry Map on every today-plan render).
  function lazyDeckIndex() {
    let byWord = null;
    return () => (byWord || (byWord = deckCardsByWord()));
  }
  function cardForEntryWithDeckIndex(entry, byWord) {
    if (!entry || typeof entry !== 'object' || !entry.word) return null;
    const deck = profile.fsrsDeck || {};
    const exact = deck[deckKeyForEntry(entry)];
    if (exact) return exact;
    // Cycle 96: byWord may be a lazy getter so callers whose entries
    // all resolve by exact key never pay the deck-index rebuild.
    const index = typeof byWord === 'function' ? byWord() : byWord;
    const candidates = (index && index.get(String(entry.word).trim())) || [];
    const compatible = candidates.filter((c) => cardMatchesEntry(c, entry));
    return resolveCompatibleCard(entry, compatible);
  }
  // Any-variant lookup for callers that only know the headword
  // (chant tokens, mob names): prefer a due card, then the most
  // progressed one, so the signal lands on a real card key.
  function anyCardForWord(word) {
    const key = String(word || '').trim();
    if (!key) return null;
    const deck = profile.fsrsDeck || {};
    if (deck[key]) return deck[key]; // pre-migration / hand-built deck
    const variants = Object.values(deck).filter((c) => c && String(c.word || '').trim() === key);
    if (!variants.length) return null;
    const nowMs = Date.now();
    const due = variants.filter((c) => !c.suspended && c.queueState !== 'waiting'
      && (!c.nextReviewAt || cardDueMs(c) <= nowMs));
    const live = variants.filter((c) => !c.suspended);
    const pool = due.length ? due : (live.length ? live : variants);
    return pool.slice().sort((a, b) => (Number(b.reps) || 0) - (Number(a.reps) || 0))[0];
  }
  // Resolve a submitReview/isDueWord argument: an identity key, an
  // entry/card object, or a legacy headword (unique variant, else a
  // due variant, else any variant). Returns the deck key or ''.
  function resolveCardKey(keyOrEntry) {
    const deck = profile.fsrsDeck || {};
    if (keyOrEntry && typeof keyOrEntry === 'object') {
      const card = cardForEntry(keyOrEntry);
      return card ? cardKeyOf(card) : deckKeyForEntry(keyOrEntry);
    }
    const key = String(keyOrEntry || '').trim();
    if (!key) return '';
    if (deck[key]) return key;
    if (isCardKey(key)) return key;
    const card = anyCardForWord(key);
    return card ? cardKeyOf(card) : key;
  }
  function cardProgressScore(card) {
    if (!card) return -1;
    const lastMs = card.lastReviewAt ? new Date(card.lastReviewAt).getTime() : 0;
    return (Number(card.reps) || 0) * 1e15
      + (Number(card.stability) || 0) * 1e9
      + (Number(card.intervalDays) || 0) * 1e6
      + (Number.isFinite(lastMs) ? lastMs / 1e6 : 0);
  }

  // Cycle 46: deck-size-aware interval cap (see constants above).
  // Only cards already in the review rotation count — waiting cards
  // are not workload yet, and new/learning cards have not earned a
  // long interval. Accepts a deck object so save sanitization can
  // use it before the profile singleton exists.
  function fsrsMaxIntervalDays(deck) {
    let reviewCards = 0;
    for (const item of Object.values(deck || {})) {
      if (!item || item.suspended || item.queueState === 'waiting') continue;
      if (item.state === 'review' || item.state === 'relearning'
        || Number(item.reps) > 0) reviewCards++;
    }
    return clamp(Math.ceil(reviewCards / FSRS_MATURE_REVIEWS_PER_DAY),
      FSRS_MAX_INTERVAL_DAYS, FSRS_MAX_INTERVAL_CEILING_DAYS);
  }

  // Cycle 46 load balancing inside the FSRS fuzz window. Cards
  // promoted/learned together used to return together because the
  // interval was a deterministic function of stability alone. Like
  // Anki's fuzz + load balancer, the due day may move within a small
  // window (15% up to a week, 10% to 20 days, 5% beyond) toward the
  // least-loaded day; ties stay closest to the nominal interval and
  // a word+rep hash breaks symmetric ties deterministically, so the
  // rating preview and the submitted schedule agree.
  function loadBalancedIntervalDays(nominalDays, maxIntervalDays, opts) {
    const nominal = clamp(Math.round(Number(nominalDays) || 1), 1,
      Math.max(1, Math.floor(Number(maxIntervalDays) || FSRS_MAX_INTERVAL_DAYS)));
    const dueCounts = opts && opts.dueCounts;
    const easyWeekdays = normalizeEasyWeekdays(opts && opts.easyWeekdays);
    const nowMs = Number(opts && opts.nowMs);
    if (nominal < 3 || !dueCounts || typeof dueCounts !== 'object') {
      // Cycle 285: short intervals have no fuzz window, so step
      // forward past rest weekdays (Fri -> Sat/Sun rest -> Mon).
      // Bounded by the interval cap; with no rest days set this is
      // exactly the old behaviour.
      if (!easyWeekdays.length || !Number.isFinite(nowMs)) return nominal;
      let day = nominal;
      const cap = Math.max(nominal,
        Math.floor(Number(maxIntervalDays) || nominal));
      while (day < cap && isEasyDueDay(nowMs, day, easyWeekdays)) day++;
      return day;
    }
    const factor = nominal <= 7 ? 0.15 : nominal <= 20 ? 0.10 : 0.05;
    const delta = Math.max(1, Math.round(nominal * factor));
    const low = Math.max(2, nominal - delta);
    const high = Math.min(maxIntervalDays, nominal + delta);
    const jitterSeed = hashWord(String((opts && opts.wordKey) || '')
      + '|' + Math.max(0, Math.floor(Number(opts && opts.reps) || 0)));
    let best = nominal;
    let bestScore = Infinity;
    for (let day = low; day <= high; day++) {
      const count = Math.max(0, Number(dueCounts[day]) || 0);
      // One fewer card already due that day outweighs any move inside
      // the fuzz window; among equally loaded days prefer nominal.
      const distance = Math.abs(day - nominal) / (delta + 1) * 0.49;
      const jitter = ((jitterSeed + day * 2654435761) % 1000) / 100000;
      const score = count + distance + jitter
        + easyDayPenalty(nowMs, day, easyWeekdays);
      if (score < bestScore) { bestScore = score; best = day; }
    }
    return best;
  }

  function calculateFSRS(currentState, rating, now, opts) {
    const tNow = now || new Date();
    const grade = Math.min(4, Math.max(1, Math.floor(Number(rating) || 3)));
    const prev = currentState || {};
    const state = cardStateOf(prev);
    const step = Math.max(0, Math.floor(Number(prev.step) || 0));
    const prevReps = Math.max(0, Math.floor(Number(prev.reps) || 0));
    const prevLapses = Math.max(0, Math.floor(Number(prev.lapses) || 0));
    const finish = (stability, difficulty, nextState, nextStep, dueMs, intervalDays, lapses) => ({
      stability: Number(clamp(stability, FSRS_MIN_STABILITY, 3650).toFixed(2)),
      difficulty: Number(clamp(difficulty, 1, 10).toFixed(2)),
      reps: prevReps + 1,
      lapses,
      state: nextState,
      step: nextStep,
      intervalDays,
      lastReviewAt: tNow.toISOString(),
      nextReviewAt: new Date(tNow.getTime() + dueMs).toISOString()
    });
    const graduate = (stability, difficulty, lapses) => {
      const maxIntervalDays = clamp(
        Math.floor(Number(opts && opts.maxIntervalDays) || FSRS_MAX_INTERVAL_DAYS),
        1, FSRS_MAX_INTERVAL_CEILING_DAYS);
      const nominalDays = clamp(Math.round(stability
        * retentionIntervalFactor(opts && opts.retention)), 1, maxIntervalDays);
      const intervalDays = loadBalancedIntervalDays(nominalDays, maxIntervalDays, {
        dueCounts: opts && opts.dueCounts,
        wordKey: (opts && opts.wordKey) || prev.word || '',
        reps: prevReps + 1,
        easyWeekdays: opts && opts.easyWeekdays,
        nowMs: tNow.getTime()
      });
      // Cycle 352: land on the due day's 04:00 KST start so the
      // card is available for that day's morning session.
      return finish(stability, difficulty, 'review', 0,
        dueDayStartMs(tNow.getTime() + intervalDays * 86400000) - tNow.getTime(),
        intervalDays, lapses);
    };
    const stepDue = (stability, difficulty, nextState, nextStep, minutes, lapses) =>
      finish(stability, difficulty, nextState, nextStep, minutes * 60000, 0, lapses);

    if (state === 'new') {
      const stability = fsrsInitStability(grade);
      const difficulty = fsrsInitDifficulty(grade);
      if (grade === 1) return stepDue(stability, difficulty, 'learning', 0, LEARNING_STEPS_MIN[0], prevLapses);
      if (grade === 2) return stepDue(stability, difficulty, 'learning', 0, 5, prevLapses);
      if (grade === 3) return stepDue(stability, difficulty, 'learning', 1, LEARNING_STEPS_MIN[1], prevLapses);
      return graduate(stability, difficulty, prevLapses);
    }

    const prevS = Math.max(FSRS_MIN_STABILITY, Number(prev.stability) || 1);
    const prevD = clamp(Number(prev.difficulty) || 5, 1, 10);
    const difficulty = fsrsNextDifficulty(prevD, grade);
    let elapsedDays = 0;
    if (prev.lastReviewAt) {
      elapsedDays = Math.max(0, (tNow.getTime() - new Date(prev.lastReviewAt).getTime()) / 86400000);
    }

    if (state === 'learning' || state === 'relearning') {
      const steps = state === 'learning' ? LEARNING_STEPS_MIN : RELEARNING_STEPS_MIN;
      const stability = fsrsShortTermStability(prevS, grade);
      if (grade === 1) return stepDue(stability, difficulty, state, 0, steps[0], prevLapses);
      if (grade === 2) {
        const minutes = state === 'learning' && step === 0 ? 5 : steps[Math.min(step, steps.length - 1)];
        return stepDue(stability, difficulty, state, Math.min(step, steps.length - 1), minutes, prevLapses);
      }
      if (grade === 3 && step + 1 < steps.length) {
        return stepDue(stability, difficulty, state, step + 1, steps[step + 1], prevLapses);
      }
      return graduate(stability, difficulty, prevLapses);
    }

    // review state
    const retrievability = fsrsRetrievability(elapsedDays, prevS);
    if (grade === 1) {
      const stability = fsrsPostLapseStability(prevS, difficulty, retrievability);
      return stepDue(stability, difficulty, 'relearning', 0,
        RELEARNING_STEPS_MIN[0], prevLapses + 1);
    }
    const stability = elapsedDays < 1
      ? fsrsShortTermStability(prevS, grade)
      : fsrsRecallStability(prevS, difficulty, retrievability, grade);
    return graduate(stability, difficulty, prevLapses);
  }

  function formatIntervalLabel(result, now) {
    if (!result) return '';
    if (result.intervalDays >= 1) return `${result.intervalDays}일`;
    const base = now || new Date();
    const minutes = Math.max(1, Math.round(
      (new Date(result.nextReviewAt).getTime() - base.getTime()) / 60000));
    return `${minutes}분`;
  }
  function formatNextReview(item, now) {
    if (!item || !item.nextReviewAt) return '지금';
    const base = now || new Date();
    const diffMs = cardDueMs(item) - base.getTime();
    if (diffMs <= 0) return '지금';
    if (diffMs < 86400000) return `${Math.max(1, Math.round(diffMs / 60000))}분 후`;
    return `${Math.max(1, Math.round(diffMs / 86400000))}일 후`;
  }
  function setFsrsRetention(value) {
    profile.fsrsRetention = normalizeFsrsRetention(value);
    saveProfile();
    return profile.fsrsRetention;
  }
  function setNewCardDailyLimit(value) {
    profile.newCardDailyLimit = normalizeNewCardDailyLimit(value);
    saveProfile();
    // Raising the limit takes effect today: promote into the freed
    // slots now instead of waiting for the next due-review call.
    // Lowering never demotes cards already promoted today; the
    // quota just reads zero until tomorrow.
    promoteQueuedWords();
    return profile.newCardDailyLimit;
  }
  function getReviewSessionGoal() {
    return normalizeReviewSessionSize(profile.reviewSessionSize);
  }
  function setReviewSessionSize(value) {
    profile.reviewSessionSize = normalizeReviewSessionSize(value);
    saveProfile();
    return profile.reviewSessionSize;
  }
  function setEasyWeekdays(value) {
    profile.easyWeekdays = normalizeEasyWeekdays(value);
    saveProfile();
    return profile.easyWeekdays;
  }
  function getFSRSPreviewIntervals(currentState) {
    const now = new Date();
    const out = {};
    // Same workload options submitReview will use, so the previewed
    // interval is the interval actually scheduled (cycle 46).
    const opts = schedulingOptionsFor(currentState && cardKeyOf(currentState), now);
    for (const r of [1, 2, 3, 4]) {
      out[r] = formatIntervalLabel(calculateFSRS(currentState, r, now, opts), now);
    }
    return out;
  }

  // --- JAPANESE INPUT FILTER (from 왕왕일본어 japaneseInput.ts) ---
  const JP_RANGES = [
    [0x3000, 0x303f], [0x3040, 0x309f], [0x30a0, 0x30ff], [0x31f0, 0x31ff],
    [0x3400, 0x4dbf], [0x4e00, 0x9fff], [0xff10, 0xff19], [0xff21, 0xff3a],
    [0xff41, 0xff5a], [0xf900, 0xfaff]
  ];

  function isJapaneseChar(ch) {
    const code = ch.codePointAt(0);
    if (code === undefined) return false;
    if (code === 0x20 || code === 0x3000 || code === 0x0a || code === 0x0d) return true;
    return JP_RANGES.some(([lo, hi]) => code >= lo && code <= hi);
  }

  function isRomajiInputAllowed(ch) {
    const code = ch.codePointAt(0);
    if (code === undefined) return false;
    if (code === 0x20 || code === 0x3000 || code === 0x0a || code === 0x0d) return true;
    if ((code >= 0x41 && code <= 0x5a) || (code >= 0x61 && code <= 0x7a)) return true;
    if (code >= 0x30 && code <= 0x39) return true;
    return JP_RANGES.some(([lo, hi]) => code >= lo && code <= hi);
  }

  function filterRomajiInput(text) {
    return Array.from(text || '').filter(isRomajiInputAllowed).join('');
  }

  function filterJapaneseOnly(text) {
    return Array.from(text || '').filter(isJapaneseChar).join('');
  }

  // --- OFFLINE RULE-BASED JAPANESE TUTOR (from 왕왕일본어 diaryTutorLogic.ts, regex fixes applied) ---
  function splitSentences(text) {
    return String(text || '')
      .split(/(?<=[。！？\n])/)
      .map((s) => s.trim())
      .filter(Boolean);
  }

  const TUTOR_RULES = [
    {
      id: 'duplicate-particles',
      check(sentence) {
        const issues = [];
        let fixed = sentence;
        if (/がは/.test(fixed)) {
          issues.push('「がは」는 부자연스러운 조사 결합입니다. 문맥에 맞게 「は」 또는 「が」로 수정하세요.');
          fixed = fixed.replace(/がは/g, 'は');
        }
        if (/はが/.test(fixed)) {
          issues.push('「はが」는 부자연스러운 조사 결합입니다. 「は」로 수정하세요.');
          fixed = fixed.replace(/はが/g, 'は');
        }
        if (/([にでをがはとからもへ])\1+/.test(fixed)) {
          issues.push('같은 조사가 연속으로 중복 사용되었습니다.');
          fixed = fixed.replace(/([にでをがはとからもへ])\1+/g, '$1');
        }
        return { issues, fixed };
      }
    },
    {
      id: 'i-adj-past',
      check(sentence) {
        const issues = [];
        let fixed = sentence;
        const patterns = [
          [/いいでした|良いでした/g, 'よかったです'],
          [/([ぁ-ん一-龥]+)いでした/g, '$1かったです']
        ];
        for (const [re, rep] of patterns) {
          if (re.test(fixed)) {
            issues.push("い형용사의 과거형은 '〜い'를 빼고 '〜かったです'를 붙입니다. (예: 美味しいでした → 美味しかったです)");
            fixed = fixed.replace(re, rep);
            break;
          }
        }
        return { issues, fixed };
      }
    },
    {
      id: 'i-adj-neg',
      check(sentence) {
        const issues = [];
        let fixed = sentence;
        if (/いいくない|良いくない/.test(fixed)) {
          issues.push('「いい」의 부정형은 「よくない」입니다.');
          fixed = fixed.replace(/(?:いい|良い)くない/g, 'よくない');
        } else if (/([ぁ-ん一-龥]+)い(くない|くありません|くなかった)/.test(fixed)) {
          issues.push("い형용사의 부정형은 '〜い'를 떼고 '〜くない'를 연결합니다.");
          fixed = fixed.replace(/([ぁ-ん一-龥]+)い(くない|くありません|くなかった)/g, '$1$2');
        }
        return { issues, fixed };
      }
    },
    {
      id: 'target-particles',
      check(sentence) {
        const issues = [];
        let fixed = sentence;
        const checks = [
          [/([ぁ-んァ-ヶ一-龥]+)を((?:好|す)き)/g, '$1が$2', '좋아하는 대상(好き) 앞에는 조사 「を」 대신 「が」를 씁니다.'],
          [/([ぁ-んァ-ヶ一-龥]+)を((?:嫌|きら)い)/g, '$1が$2', '싫어하는 대상(嫌い) 앞에는 조사 「を」 대신 「が」를 씁니다.'],
          [/([ぁ-んァ-ヶ一-龥]+)を((?:上|じょう)手|(?:下|へ)手|得意|苦手)/g, '$1が$2', '능력/능숙 대상 앞에는 조사 「が」를 씁니다.'],
          [/([ぁ-んァ-ヶ一-龥]+)を((?:分か|わか)(?:る|ります|った|りました))/g, '$1が$2', '이해의 대상(分かる) 앞에는 보통 조사 「が」를 씁니다.'],
          [/([ぁ-んァ-ヶ一-龥]+)を((?:会|あ)(?:う|います|った|いました))/g, '$1に$2', '사람을 만날 때는 조사 「に」를 씁니다. (友達に会う)'],
          [/([ぁ-んァ-ヶ一-龥]+)を((?:乗|の)(?:る|ります|った|りました))/g, '$1に$2', '교통수단을 탈 때는 조사 「に」를 씁니다. (電車に乗る)'],
          [/([ぁ-んァ-ヶ一-龥]+)を((?:行|い)(?:く|きます|った|きました))/g, '$1に$2', '목적지로 이동할 때는 조사 「に」 또는 「へ」를 씁니다. (渋谷に行く)']
        ];
        for (const [re, rep, msg] of checks) {
          if (re.test(fixed)) {
            issues.push(msg);
            fixed = fixed.replace(re, rep);
          }
        }
        return { issues, fixed };
      }
    },
    {
      id: 'past-tense',
      check(sentence, ctx) {
        const issues = [];
        let fixed = sentence;
        const hasPast = /今日|昨日|きのう|先週|さっき|去年|先月/.test(sentence + ' ' + (ctx.title || ''));
        if (hasPast) {
          if (/ます([。！？]?)$/.test(fixed)) {
            issues.push('이미 일어난 일을 기록할 때는 과거형(〜ました)이 자연스럽습니다.');
            fixed = fixed.replace(/ます([。！？]?)$/, 'ました$1');
          } else if (/(?:天気|雨|晴れ|休み|仕事|テスト|日)です([。！？]?)$/.test(fixed)) {
            issues.push("과거 상태를 나타낼 때는 '〜でした'로 표현해보세요.");
            fixed = fixed.replace(/です([。！？]?)$/, 'でした$1');
          }
        }
        return { issues, fixed };
      }
    },
    {
      id: 'polite-consistency',
      check(sentence, ctx) {
        const issues = [];
        let fixed = sentence;
        if (/です|ます|ました|でした/.test(ctx.content)) {
          if (/だ([。！？]?)$/.test(fixed) && !/んだ([。！？]?)$/.test(fixed)) {
            issues.push("です/ます체 통일을 위해 '〜だ'를 '〜です'로 맞췄습니다.");
            fixed = fixed.replace(/だ([。！？]?)$/, 'です$1');
          } else if (/だった([。！？]?)$/.test(fixed)) {
            issues.push("정중체 통일을 위해 '〜だった'를 '〜でした'로 맞췄습니다.");
            fixed = fixed.replace(/だった([。！？]?)$/, 'でした$1');
          } else if (/(楽しかった|美味しかった|よかった|嬉しかった)([。！？]?)$/.test(fixed)) {
            issues.push("정중체 통일을 위해 뒤에 'です'를 붙였습니다.");
            fixed = fixed.replace(/(楽しかった|美味しかった|よかった|嬉しかった)([。！？]?)$/, '$1です$2');
          }
        }
        return { issues, fixed };
      }
    }
  ];

  function reviewJapaneseText(title, rawText) {
    const cleaned = filterJapaneseOnly(rawText).trim();
    const jpCharCount = (cleaned.match(/[ぁ-んァ-ヶ一-龥]/g) || []).length;
    if (jpCharCount < 3) {
      return {
        valid: false,
        overallScore: 0,
        overallComment: '일본어(히라가나·가타카나·한자)로 3글자 이상 작성해 주세요!',
        reviews: [],
        improvedText: cleaned,
        jpCharCount,
        distinctJpCharCount: new Set(cleaned.match(/[ぁ-んァ-ヶ一-龥]/g) || []).size
      };
    }

    const sentences = splitSentences(cleaned);
    const reviews = [];
    const improvedSentences = [];
    const ctx = { title: title || '', content: cleaned };

    for (const s of sentences) {
      let cur = s;
      const issues = [];
      for (const rule of TUTOR_RULES) {
        const res = rule.check(cur, ctx);
        if (res.issues.length) {
          issues.push(...res.issues);
          cur = res.fixed;
        }
      }
      if (issues.length) {
        reviews.push({ original: s, issues: [...new Set(issues)], improved: cur });
      }
      improvedSentences.push(cur);
    }

    const base = jpCharCount < 8 ? 68 : jpCharCount < 18 ? 80 : jpCharCount < 35 ? 88 : 95;
    const penalty = Math.min(30, reviews.length * 10);
    const hasEnding = /[。！？]$/.test(cleaned) || /です|ます|ました|でした|たい|だ|よ|ね/.test(cleaned);
    const score = clamp(base - penalty + (hasEnding ? 5 : 0), 40, 100);

    let comment = '아주 자연스러운 일본어 문장입니다! 시부야 언령이 강하게 반응했어요.';
    if (reviews.length > 0) {
      comment = `${reviews.length}개의 문법 포인트를 발견했어요. 아래 개선안을 적용해 익혀보세요!`;
    } else if (jpCharCount < 10) {
      comment = '좋은 시작이에요! 조사를 넣어 조금 더 길게 써보면 점수가 올라갑니다.';
    }

    return {
      valid: true,
      overallScore: score,
      overallComment: comment,
      reviews,
      improvedText: improvedSentences.join(' '),
      jpCharCount,
      distinctJpCharCount: new Set(cleaned.match(/[ぁ-んァ-ヶ一-龥]/g) || []).size
    };
  }

  // --- PROFILE STATE ---
  function defaultProfile() {
    return {
      version: PROFILE_VERSION,
      _rev: 0, // cycle 50 multi-tab save revision
      xp: 0,
      level: 1,
      stamps: 6,
      yen: 2000,
      purifiedPct: 12,
      // Cycle 38: cumulative purification points. purifiedPct caps
      // at 100 for display; overflow rolls into purification tiers
      // (every 100 points past 100 = +1 tier) instead of vanishing.
      purifiedTotal: 12,
      streakDays: 1,
      lastStudyDate: null,
      streakFreezes: 1,
      brokenStreak: null,
      jlptLevel: 'N4',
      // Cycle 275: FSRS desired retention step (0.85/0.9/0.95).
      fsrsRetention: 0.9,
      // Cycle 278: daily new-card limit step (5/10/20).
      newCardDailyLimit: 10,
      // Cycle 284: review session size step (5/10/20).
      reviewSessionSize: 10,
      // Cycle 285: rest weekdays (0=Sun..6=Sat, KST) new
      // graduations avoid landing on.
      easyWeekdays: [],
      furiganaOn: true,
      pitchAccentOn: true,
      fsrsDeck: {},
      // Cycle 9 codex middle stage: words the player has met (dialogue /
      // quiz / word-of-the-day) but not yet collected into the FSRS deck.
      // Map word -> first-seen timestamp (ms).
      seenWords: {},
      // Cycle 12 repeat-farm decay log (date-scoped; reset on date change).
      farmLog: { dateStr: '', floors: {}, chests: {}, sideQuests: {}, outskirts: {}, rareFloors: {}, bosses: {}, events: {}, rooms: {}, quizFails: {} },
      // Cycle 15 new-card pacing: how many waiting cards were promoted to
      // due today (KST date-scoped, cap NEW_CARD_DAILY_LIMIT).
      newCardPromotion: { dateStr: '', count: 0 },
      bookmarks: [],
      completed: { keigo: [], diaries: [], quotes: [], grammar: [], idioms: [], zoneLessons: [], signs: 0, parries: 0, writings: 0 },
      // Cycle 664: failed lesson/codex quiz attempts before first
      // completion, keyed kind:id. Persisted so closing the modal
      // or reloading cannot reset the retry-reward decay (656/657).
      lessonQuizFails: {},
      daily: { dateStr: '', progress: { QUIZ: 0, LESSON: 0, REVIEW: 0, DIARY: 0, HUNT: 0, DUNGEON: 0, GATHER: 0 }, floors: [], claimed: {} },
      wardrobe: { owned: [], equipped: {}, activeItemId: null },
      // Cycle 190: protagonist avatar gear (per-slot equip).
      avatarGear: { owned: [], equipped: {} },
      activeCharacter: 'shiba',
      // Cycle 16 pet bond: per-breed growth so switching breeds never
      // erases the bond built with another partner. daily.talkPts caps
      // study-talk farming at PET_BOND_TALK_DAILY_MAX points per day.
      petBond: {
        shiba: { pts: 0, feeds: 0, talks: 0 },
        poodle: { pts: 0, feeds: 0, talks: 0 },
        beagle: { pts: 0, feeds: 0, talks: 0 },
        pomeranian: { pts: 0, feeds: 0, talks: 0 },
        daily: { dateStr: '', talkPts: 0 }
      },
      writings: [],
      levelTestResult: null,
      // Cycle 131: every diagnosis kept (newest last, cap 30) so the
      // test tab can show trend + per-domain totals; levelTestResult
      // stays as the latest entry for older readers.
      levelTestHistory: [],
      // Cycle 19 regular-customer stamps: per-shop prop use counts.
      // shopId -> { board, display, seat, lastDay: {kind: dateStr},
      // rewardedLevel, menuRewarded }
      shopRegular: {},
      // Cycle 301: Meiji Jingu (Harajuku) interactive shrine state
      // (hung ema wishes + once-per-KST-day waka omikuji draw & collection).
      harajukuShrine: { emaWishes: [], omikujiDate: '', omikujiLast: null, wakaCollection: {} },
      // Cycle 20 NPC affinity: per-shop representative relationship.
      // shopId -> { pts, talks, lastTalkDay, healDay, rewardedLevel }
      npcAffinity: {},
      // Cycle 26 answer log (newest last, capped). Feeds weakness
      // analysis by mode and by word; additive for older saves.
      reviewLog: [],
      // Cycle 27 weekly goal state for the current Mon-Sun week.
      // weekStart '' = not yet initialized; ensureWeeklyGoal derives
      // progress from reviewLog so pre-cycle-27 activity still counts.
      weeklyGoal: { weekStart: '', activeDays: [], reviews: 0, combat: 0, claimed: false },
      // Cycle 28 repeat-reward cooldown counters (KST date-scoped);
      // later cycles add sign/purge/boss/chant/arena/parry/codexQuiz
      // counters additively.
      rewardCooldowns: { dateStr: '', levelTest: 0, diary: 0, sign: 0, purge: 0, boss: 0, chant: 0, arena: 0, parry: 0, codexQuiz: 0 },
      // Phase 0 world expansion: unlocked zones + per-town progress.
      // Additive fields — legacy saves migrate cleanly to Shibuya defaults.
      unlockedZones: defaultUnlockedZones(),
      townProgress: defaultTownProgress()
    };
  }

  function defaultUnlockedZones() {
    if (window.KotobaZones && window.KotobaZones.defaultUnlockedZones) {
      return window.KotobaZones.defaultUnlockedZones();
    }
    return ['world', 'outskirts', 'dungeon', 'interior', 'boss', 'purge'];
  }
  function defaultTownProgress() {
    if (window.KotobaZones && window.KotobaZones.defaultTownProgress) {
      return window.KotobaZones.defaultTownProgress();
    }
    return {
      shibuya: {
        unlocked: true,
        visited: true,
        waypointUnlocked: true,
        questsDone: 0,
        npcsMet: 0,
        maxDungeonFloor: 0,
        bossDefeated: false
      }
    };
  }
  function sanitizeUnlockedZones(raw) {
    if (window.KotobaZones && window.KotobaZones.sanitizeUnlockedZones) {
      return window.KotobaZones.sanitizeUnlockedZones(raw);
    }
    const defaults = defaultUnlockedZones();
    const seen = new Set(defaults);
    const out = defaults.slice();
    if (Array.isArray(raw)) {
      for (const item of raw) {
        if (out.length >= 64) break;
        const z = typeof item === 'string' ? item.trim() : '';
        if (!z || seen.has(z)) continue;
        if (/^[a-z][a-z0-9_-]{0,39}$/.test(z) || /^[a-z]+(:[A-Za-z0-9_-]+)?$/.test(z)) {
          seen.add(z);
          out.push(z);
        }
      }
    }
    return out;
  }
  function sanitizeHarajukuShrine(raw) {
    const out = { emaWishes: [], omikujiDate: '', omikujiLast: null, wakaCollection: {} };
    if (!isPlainObject(raw)) return out;
    if (Array.isArray(raw.emaWishes)) {
      for (const item of raw.emaWishes) {
        if (out.emaWishes.length >= 24) break;
        if (!isPlainObject(item)) continue;
        const id = cleanSaveText(item.id, 60);
        if (!id) continue;
        const dateStr = typeof item.dateStr === 'string' && parseDateStr(item.dateStr) ? item.dateStr : '';
        const entry = { id, dateStr };
        const text = cleanSaveText(item.text, 120);
        if (text) entry.text = Array.from(text).slice(0, 60).join('');
        const nickname = cleanSaveText(item.nickname, 24);
        if (nickname) entry.nickname = Array.from(nickname).slice(0, 12).join('');
        if (typeof item.remoteId === 'string'
          && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(item.remoteId)) {
          entry.remoteId = item.remoteId;
        }
        out.emaWishes.push(entry);
      }
    }
    if (typeof raw.omikujiDate === 'string' && parseDateStr(raw.omikujiDate)) {
      out.omikujiDate = raw.omikujiDate;
    }
    if (isPlainObject(raw.omikujiLast)) {
      const wakaId = typeof raw.omikujiLast.wakaId === 'string' ? raw.omikujiLast.wakaId.trim() : '';
      if (/^[a-z][a-z0-9_-]{0,39}$/.test(wakaId)) {
        out.omikujiLast = { wakaId, isNew: raw.omikujiLast.isNew === true };
      }
      // Legacy saves with { gradeId, tied } intentionally leave omikujiLast as null
      // while preserving omikujiDate (cannot redraw on the same KST day).
    }
    if (isPlainObject(raw.wakaCollection)) {
      let count = 0;
      for (const [k, v] of Object.entries(raw.wakaCollection)) {
        if (count >= 30) break;
        const id = typeof k === 'string' ? k.trim() : '';
        if (!/^[a-z][a-z0-9_-]{0,39}$/.test(id)) continue;
        if (typeof v !== 'string' || !parseDateStr(v)) continue;
        out.wakaCollection[id] = v;
        count++;
      }
    }
    return out;
  }

  function sanitizeTownProgress(raw) {
    if (window.KotobaZones && window.KotobaZones.sanitizeTownProgress) {
      return window.KotobaZones.sanitizeTownProgress(raw);
    }
    const out = defaultTownProgress();
    if (!isPlainObject(raw)) return out;
    let count = 1;
    for (const [k, entry] of Object.entries(raw)) {
      const id = typeof k === 'string' ? k.trim() : '';
      if (!/^[a-z][a-z0-9_-]{0,39}$/.test(id)) continue;
      if (id !== 'shibuya' && count >= 32) break;
      if (!isPlainObject(entry)) continue;
      const isShibuya = id === 'shibuya';
      out[id] = {
        unlocked: isShibuya ? true : entry.unlocked === true,
        visited: isShibuya ? true : entry.visited === true,
        waypointUnlocked: isShibuya ? true : entry.waypointUnlocked === true,
        questsDone: cleanSaveCount(entry.questsDone, 10000),
        npcsMet: cleanSaveCount(entry.npcsMet, 10000),
        maxDungeonFloor: cleanSaveCount(entry.maxDungeonFloor, 100),
        bossDefeated: entry.bossDefeated === true
      };
      if (!isShibuya) count++;
    }
    return out;
  }

  function calculateLevel(xp) {
    let lv = 1;
    for (let i = 1; i < LEVEL_THRESHOLDS.length; i++) {
      if (xp >= LEVEL_THRESHOLDS[i]) lv = i + 1;
      else break;
    }
    return Math.min(lv, MAX_LEVEL);
  }

  function xpProgress(xp, level) {
    const cur = LEVEL_THRESHOLDS[level - 1] || 0;
    const next = LEVEL_THRESHOLDS[level] || LEVEL_THRESHOLDS[MAX_LEVEL - 1];
    if (next <= cur) return 100;
    return clamp(Math.round(((xp - cur) / (next - cur)) * 100), 0, 100);
  }

  // Cycle 38 purification tiers: pct is the first 100 points; every
  // further 100 points is one tier. progress is the gauge fill for
  // the current tier (pct before tier 1), nextIn the points left.
  const PURIFICATION_TIER_POINTS = 100;
  const PURIFICATION_TIER_REWARD = { stamps: 5, yen: 3000 };
  function purificationTierOf(total) {
    const t = Math.max(0, Number(total) || 0);
    return t < PURIFICATION_TIER_POINTS
      ? 0
      : 1 + Math.floor((t - PURIFICATION_TIER_POINTS) / PURIFICATION_TIER_POINTS);
  }
  function getPurification() {
    const total = Math.max(0, Number.isFinite(profile.purifiedTotal) ? profile.purifiedTotal : (profile.purifiedPct || 0));
    const tier = purificationTierOf(total);
    const progress = tier === 0
      ? Math.min(100, Math.round(total))
      : Math.round((total - PURIFICATION_TIER_POINTS) % PURIFICATION_TIER_POINTS);
    return {
      total, tier, progress,
      pct: Math.min(100, Math.round(total)),
      nextIn: tier === 0
        ? Math.max(0, PURIFICATION_TIER_POINTS - Math.round(total))
        : PURIFICATION_TIER_POINTS - progress,
      label: tier === 0
        ? `${Math.min(100, Math.round(total))}%`
        : `100% · 정화 ${tier}단계`
    };
  }
  // Cycle 133: purification guide. The gauge/chip showed only the
  // current tier, so the gain paths, the per-tier reward and whether
  // an offering is affordable were invisible (offering buttons stayed
  // enabled below their cost). Amounts mirror the awardReward call
  // sites; caps mirror the *_FULL_REWARD_PER_DAY constants.
  function getPurificationGuide() {
    const pur = getPurification();
    return {
      ...pur,
      tierPoints: PURIFICATION_TIER_POINTS,
      tierReward: { ...PURIFICATION_TIER_REWARD },
      offering: { ...OFFERING },
      stamps: Math.max(0, Math.floor(Number(profile.stamps) || 0)),
      yen: Math.max(0, Math.floor(Number(profile.yen) || 0)),
      canAffordStamp: (Number(profile.stamps) || 0) >= OFFERING.stamps,
      canAffordYen: (Number(profile.yen) || 0) >= OFFERING.yen,
      gains: [
        { kind: 'boss', label: '던전 최종 보스 격파', amount: '+20', note: `오늘 첫 격파 전액 · 재격파 +8` },
        { kind: 'purge', label: '지하철 봉인 정화', amount: '+18', note: `하루 전액 ${PURGE_FULL_REWARD_PER_DAY}회` },
        { kind: 'sign', label: '간판 퀴즈 정답', amount: '+6', note: `하루 전액 ${SIGN_FULL_REWARD_PER_DAY}회 · 이후 없음` },
        { kind: 'lesson', label: '레슨 첫 완료', amount: '+4~6', note: '경어 +6 · 애니 +5 · 일기 +4 · 재완료 없음' },
        { kind: 'parry', label: '패링 성공', amount: '+5', note: `하루 전액 ${PARRY_FULL_REWARD_PER_DAY}회 · 감쇠 XP만 하루 ${PARRY_DECAY_REWARD_PER_DAY}회` },
        { kind: 'chant', label: '오의 영창 완성', amount: '+4', note: `하루 전액 ${CHANT_FULL_REWARD_PER_DAY}회 · 영창 스트립 +2` },
        { kind: 'quest', label: '퀘스트 완료 · 일일 수령', amount: '+5 · +3', note: '같은 날 반복 감쇠 시 퀘스트 +2 · 감쇠 2회 뒤 없음' },
        { kind: 'writing', label: '작문 제출', amount: '+4', note: `하루 전액 ${DIARY_FULL_REWARD_PER_DAY}회 · 이후 없음` },
        { kind: 'mob', label: '몹 처치 · 전투 아레나', amount: '+1~2', note: `아레나 전액 하루 ${ARENA_FULL_REWARD_PER_DAY}체 +2` },
        { kind: 'offering', label: '언령 공물 봉헌', amount: `+${OFFERING.purified}`, note: `스탬프 ${OFFERING.stamps}개 또는 ¥${OFFERING.yen.toLocaleString()}` },
      ],
    };
  }

  // --- SAVE INTEGRITY (cycle 15) ---
  // A corrupt main save used to parse-fail into a fresh default profile,
  // and the first saveProfile() then overwrote the corrupt original, so
  // recovery was impossible. Now: every save keeps the previous valid
  // value under *_bak; load falls back main -> bak -> quarantine the
  // corrupt raw under *_corrupt_<timestamp> and only then start fresh.
  let storageNotice = null;
  function isPlainObject(v) {
    return !!v && typeof v === 'object' && !Array.isArray(v);
  }
  function parseStoredObject(raw) {
    const parsed = JSON.parse(raw);
    if (!isPlainObject(parsed)) throw new Error('stored value is not an object');
    return parsed;
  }
  // Cycle 37: quarantine copies used to accumulate forever, eating the
  // quota whose exhaustion then silently dropped saves. Keep only the
  // newest copy for this storage key (other keys are never touched).
  function pruneCorruptBackups(keep) {
    try {
      const prefix = STORAGE_KEY + '_corrupt_';
      const keys = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.indexOf(prefix) === 0) keys.push(k);
      }
      keys.sort((a, b) => (Number(b.slice(prefix.length)) || 0)
        - (Number(a.slice(prefix.length)) || 0));
      keys.slice(keep === undefined ? 1 : keep).forEach((k) => { try { localStorage.removeItem(k); } catch (e) {} });
    } catch (e) { /* storage unavailable */ }
  }
  function quarantineCorrupt(raw) {
    // Cycle 66: free the old quarantine copy first — writing a
    // second full-size copy before pruning is exactly what a full
    // quota cannot afford.
    pruneCorruptBackups(0);
    try {
      localStorage.setItem(STORAGE_KEY + '_corrupt_' + Date.now(), raw);
    } catch (e) { /* storage unavailable; nothing more we can do */ }
  }
  // Cycle 37: a failed save (quota full, private mode) used to vanish
  // into catch {}. Tell the player once per session via the existing
  // storage-recovered toast path; a pre-boot failure rides storageNotice
  // so boot-loader still shows it exactly once.
  let saveFailureNotified = false;
  function notifySaveFailure() {
    if (saveFailureNotified) return;
    saveFailureNotified = true;
    const message = '저장에 실패했어요. 브라우저 저장 공간이 가득 찼을 수 있어요 — 설정에서 저장 파일을 내보내 백업해 주세요.';
    if (!storageNotice) storageNotice = message;
    try {
      window.dispatchEvent(new CustomEvent('kotoba:storage-recovered', { detail: { message } }));
    } catch (e) { /* toast is cosmetic */ }
  }
  // Cycle 16: petBond is additive; pre-cycle-16 saves lack it entirely
  // and corrupt values (negative pts, strings, arrays) reset per-field
  // to 0 instead of poisoning the whole profile.
  const PET_BREED_IDS = ['shiba', 'poodle', 'beagle', 'pomeranian'];
  function sanitizePetBond(raw) {
    const cleanNum = (v) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
    const out = { daily: { dateStr: '', talkPts: 0 } };
    for (const id of PET_BREED_IDS) {
      const b = isPlainObject(raw) && isPlainObject(raw[id]) ? raw[id] : {};
      out[id] = { pts: cleanNum(b.pts), feeds: cleanNum(b.feeds), talks: cleanNum(b.talks) };
    }
    if (isPlainObject(raw) && isPlainObject(raw.daily)) {
      out.daily = {
        dateStr: typeof raw.daily.dateStr === 'string' ? raw.daily.dateStr : '',
        talkPts: cleanNum(raw.daily.talkPts)
      };
    }
    return out;
  }
  // Cycle 19: shopRegular is additive; corrupt entries reset per-shop.
  function sanitizeShopRegular(raw) {
    const cleanNum = (v) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
    const out = {};
    if (!isPlainObject(raw)) return out;
    for (const [shopId, v] of Object.entries(raw)) {
      if (!isPlainObject(v)) continue;
      const lastDay = {};
      if (isPlainObject(v.lastDay)) {
        for (const k of ['board', 'display', 'seat']) {
          if (typeof v.lastDay[k] === 'string') lastDay[k] = v.lastDay[k];
        }
      }
      out[shopId] = {
        board: cleanNum(v.board), display: cleanNum(v.display), seat: cleanNum(v.seat),
        lastDay, rewardedLevel: Math.min(3, cleanNum(v.rewardedLevel)),
        menuRewarded: v.menuRewarded === true
      };
    }
    return out;
  }
  // Cycle 20: npcAffinity is additive; corrupt entries reset per-shop.
  function sanitizeNpcAffinity(raw) {
    const cleanNum = (v) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
    const out = {};
    if (!isPlainObject(raw)) return out;
    for (const [shopId, v] of Object.entries(raw)) {
      if (!isPlainObject(v)) continue;
      out[shopId] = {
        pts: cleanNum(v.pts), talks: cleanNum(v.talks),
        lastTalkDay: typeof v.lastTalkDay === 'string' ? v.lastTalkDay : '',
        healDay: typeof v.healDay === 'string' ? v.healDay : '',
        rewardedLevel: Math.min(4, cleanNum(v.rewardedLevel))
      };
    }
    return out;
  }
  // Cycle 26: reviewLog is additive; corrupt entries drop individually
  // and the log is re-capped so a bloated save cannot grow unbounded.
  function sanitizeReviewLog(raw) {
    if (!Array.isArray(raw)) return [];
    const out = [];
    for (const e of raw) {
      if (!isPlainObject(e) || typeof e.word !== 'string' || !e.word) continue;
      out.push({
        word: e.word,
        // Cycle 65: identity key alongside the display word; old
        // logs have none and fall back to word-level stats.
        cardKey: typeof e.cardKey === 'string' ? e.cardKey : '',
        mode: REVIEW_MODES.includes(e.mode) ? e.mode : 'recognition',
        correct: e.correct === true,
        rating: Math.min(4, Math.max(1, Math.floor(Number(e.rating) || 1))),
        elapsedMs: Math.max(0, Math.floor(Number(e.elapsedMs) || 0)),
        hintUsed: e.hintUsed === true,
        source: QUIZ_SOURCE_LABELS[e.source] ? e.source : '',
        exposure: ['assisted', 'exposed'].includes(e.exposure) ? e.exposure : '',
        // Cycle 82: scheduled = the FSRS schedule actually moved;
        // counted = the weekly review leg credited this submit.
        // Legacy entries have neither and are inferred at read time.
        ...(typeof e.scheduled === 'boolean' ? { scheduled: e.scheduled } : {}),
        ...(typeof e.counted === 'boolean' ? { counted: e.counted } : {}),
        at: typeof e.at === 'string' ? e.at : ''
      });
    }
    return out.slice(-REVIEW_LOG_LIMIT);
  }
  // Cycle 27: weeklyGoal is additive; corrupt fields reset per-field.
  function sanitizeWeeklyGoal(raw) {
    const out = { weekStart: '', activeDays: [], reviews: 0, combat: 0, claimed: false };
    if (!isPlainObject(raw)) return out;
    if (typeof raw.weekStart === 'string' && parseDateStr(raw.weekStart)) {
      out.weekStart = raw.weekStart;
    }
    if (Array.isArray(raw.activeDays)) {
      out.activeDays = [...new Set(raw.activeDays
        .filter((d) => typeof d === 'string' && parseDateStr(d)))].sort().slice(0, 7);
    }
    if (typeof raw.reviews === 'number' && Number.isFinite(raw.reviews) && raw.reviews > 0) {
      out.reviews = Math.floor(raw.reviews);
    }
    if (typeof raw.combat === 'number' && Number.isFinite(raw.combat) && raw.combat > 0) {
      out.combat = Math.floor(raw.combat);
    }
    out.claimed = raw.claimed === true;
    return out;
  }
  // Cycle 28: rewardCooldowns is additive; corrupt fields reset.
  function sanitizeRewardCooldowns(raw) {
    const out = { dateStr: '', levelTest: 0, levelTestDecay: 0, diary: 0, diaryDecay: 0, parryDecay: 0, lessonDecay: 0, sign: 0, signDecay: 0, purge: 0, purgeDecay: 0, boss: 0, bossDecay: 0, chant: 0, chantDecay: 0, arena: 0, arenaDecay: 0, parry: 0, codexQuiz: 0, petLucky: 0 };
    if (!isPlainObject(raw)) return out;
    if (typeof raw.dateStr === 'string' && parseDateStr(raw.dateStr)) out.dateStr = raw.dateStr;
    for (const k of ['levelTest', 'levelTestDecay', 'diary', 'diaryDecay', 'parryDecay', 'lessonDecay', 'sign', 'signDecay', 'purge', 'purgeDecay', 'boss', 'bossDecay', 'chant', 'chantDecay', 'arena', 'arenaDecay', 'parry', 'codexQuiz', 'petLucky']) {
      if (typeof raw[k] === 'number' && Number.isFinite(raw[k]) && raw[k] > 0) {
        out[k] = Math.floor(raw[k]);
      }
    }
    return out;
  }
  // Cycle 66: corrupt-card / quota sanitize. Cards used to pass
  // through sanitizeProfile almost verbatim (only cardType/state and
  // an over-cap interval were repaired), so one bad import or merge
  // could persist string reps, negative stability, a nextReviewAt in
  // year 9999 (card banished forever), or megabyte unknown fields
  // that then made every save fail on quota. Cards are now rebuilt
  // from a field whitelist with clamped numbers/dates/text, and the
  // same treatment caps the other unbounded profile collections
  // (seenWords, bookmarks, writings, completed, farmLog...).
  // Legit saves are unaffected: every field the game writes is in
  // the whitelist and every cap sits far above real content sizes.
  const DECK_CARD_LIMIT = 12000;
  const SEEN_WORD_LIMIT = 12000;
  function cleanSaveText(v, max) {
    return typeof v === 'string' ? v.trim().slice(0, max) : '';
  }
  function cleanSaveCount(v, max) {
    return (typeof v === 'number' && Number.isFinite(v) && v > 0)
      ? Math.min(max, Math.floor(v)) : 0;
  }
  // Valid ISO date or null; absurd futures clamp to the allowance so
  // a corrupt timestamp cannot banish a card or fake a streak.
  function cleanSaveDate(v, futureDays) {
    if (typeof v !== 'string' || !v) return null;
    const ms = new Date(v).getTime();
    if (!Number.isFinite(ms)) return null;
    const cap = Date.now() + (futureDays || 1) * 86400000;
    return new Date(Math.min(ms, cap)).toISOString();
  }
  function sanitizeDeckCard(raw, key) {
    if (!isPlainObject(raw)) return null;
    const parsedKey = parseCardKey(key);
    // Legacy cards may lack word (the headword key carried it), but
    // a content-less object under an arbitrary key is corruption,
    // not a card — require some card content before adopting the key.
    const word = cleanSaveText(raw.word, 200)
      || (parsedKey ? cleanSaveText(parsedKey.word, 200)
        : (cleanSaveText(raw.meaning, 500) || cleanSaveText(raw.reading, 100))
          ? cleanSaveText(key, 200) : '');
    if (!word) return null;
    const card = {
      word,
      reading: cleanSaveText(raw.reading, 100),
      meaning: cleanSaveText(raw.meaning, 500),
      exampleJa: cleanSaveText(raw.exampleJa, 1000),
      exampleReading: cleanSaveText(raw.exampleReading, 1000),
      exampleKo: cleanSaveText(raw.exampleKo, 1000),
      source: cleanSaveText(raw.source, 200) || '시부야 탐험',
      categoryLabel: cleanSaveText(raw.categoryLabel, 100),
      topicLabel: cleanSaveText(raw.topicLabel, 100),
      senseKey: /^[A-Za-z0-9_-]{1,64}$/.test(cleanSaveText(raw.senseKey || raw.senseId, 64))
        ? cleanSaveText(raw.senseKey || raw.senseId, 64) : '',
      audio: null
    };
    const audio = cleanSaveText(raw.audio, 300);
    if (audio && !/[\s\x00-\x1f]/.test(audio)
      && (audio.indexOf('assets/') === 0 || audio.indexOf('https://') === 0)) {
      card.audio = audio;
    }
    card.cardType = CARD_TYPES.includes(raw.cardType) ? raw.cardType : inferCardType(card);
    card.reps = cleanSaveCount(raw.reps, 100000);
    card.lapses = Math.min(card.reps, cleanSaveCount(raw.lapses, 100000));
    card.state = CARD_STATES.includes(raw.state)
      ? raw.state : (card.reps > 0 ? 'review' : 'new');
    if (card.state === 'new' && card.reps > 0) card.state = 'review';
    if (card.reps === 0 && card.state === 'review') card.state = 'new';
    card.step = card.state === 'learning'
      ? Math.min(LEARNING_STEPS_MIN.length - 1, cleanSaveCount(raw.step, 10))
      : card.state === 'relearning'
        ? Math.min(RELEARNING_STEPS_MIN.length - 1, cleanSaveCount(raw.step, 10))
        : 0;
    const rawStability = (typeof raw.stability === 'number' && Number.isFinite(raw.stability))
      ? raw.stability : 0;
    card.stability = card.state === 'new'
      ? 0
      : Number(clamp(rawStability, FSRS_MIN_STABILITY, 3650).toFixed(2));
    const rawDifficulty = (typeof raw.difficulty === 'number' && Number.isFinite(raw.difficulty))
      ? raw.difficulty : 5;
    card.difficulty = Number(clamp(rawDifficulty, 1, 10).toFixed(2));
    card.intervalDays = card.state === 'review'
      ? clamp(cleanSaveCount(raw.intervalDays, FSRS_MAX_INTERVAL_CEILING_DAYS),
          1, FSRS_MAX_INTERVAL_CEILING_DAYS)
      : 0;
    card.lastReviewAt = card.reps > 0 ? cleanSaveDate(raw.lastReviewAt, 1) : null;
    card.queueState = raw.queueState === 'waiting' && card.reps === 0 ? 'waiting' : 'active';
    // Cycle 114: player-suspended cards keep their schedule but
    // leave every due/promotion/signal path until resumed.
    card.suspended = raw.suspended === true;
    card.suspendedAt = card.suspended ? cleanSaveDate(raw.suspendedAt, 1) : null;
    card.queuedAt = cleanSaveDate(raw.queuedAt, 1);
    card.promotedAt = cleanSaveDate(raw.promotedAt, 1);
    card.queuePriority = (typeof raw.queuePriority === 'number'
      && Number.isFinite(raw.queuePriority))
      ? clamp(Math.floor(raw.queuePriority), 0, 120)
      : queuePriorityForEntry(card);
    if (card.queueState === 'waiting') {
      card.nextReviewAt = null;
    } else if (card.state === 'learning' || card.state === 'relearning') {
      // A learning step is minutes away; a far-future date is
      // corruption that would strand the card, so it comes due now.
      const next = cleanSaveDate(raw.nextReviewAt, 1);
      card.nextReviewAt = next && new Date(next).getTime() <= Date.now() + 86400000
        ? next : new Date().toISOString();
    } else {
      card.nextReviewAt = cleanSaveDate(raw.nextReviewAt, FSRS_MAX_INTERVAL_CEILING_DAYS);
    }
    // Cycle 79: early-miss window stamp (see EARLY_MISS_WINDOW_MS).
    card.lastEarlyMissAt = (typeof raw.lastEarlyMissAt === 'number'
      && Number.isFinite(raw.lastEarlyMissAt) && raw.lastEarlyMissAt > 0
      && raw.lastEarlyMissAt <= Date.now() + 86400000)
      ? Math.floor(raw.lastEarlyMissAt) : 0;
    card.cardKey = deckKeyForEntry(card);
    return card;
  }
  function sanitizeDeck(rawDeck) {
    const deck = {};
    if (!isPlainObject(rawDeck)) return deck;
    let kept = 0;
    for (const [k, v] of Object.entries(rawDeck)) {
      if (kept >= DECK_CARD_LIMIT) break;
      const card = sanitizeDeckCard(v, k);
      if (!card) continue;
      const clash = deck[card.cardKey];
      if (!clash) {
        deck[card.cardKey] = card;
        kept++;
      } else if (cardProgressScore(card) > cardProgressScore(clash)) {
        mergeCardContent(card, clash);
        deck[card.cardKey] = card;
      } else {
        mergeCardContent(clash, card);
      }
    }
    // Cycle 46 cap, applied to the sanitized deck: intervals beyond
    // this save's own cap pull back to lastReviewAt + cap (or
    // now + cap when the last review date itself was corrupt).
    const maxIntervalDays = fsrsMaxIntervalDays(deck);
    const nowMs = Date.now();
    for (const card of Object.values(deck)) {
      if (card.state !== 'review') continue;
      if (card.intervalDays > maxIntervalDays) card.intervalDays = maxIntervalDays;
      const lastMs = card.lastReviewAt ? new Date(card.lastReviewAt).getTime() : NaN;
      const capMs = (Number.isFinite(lastMs) ? lastMs : nowMs)
        + maxIntervalDays * 86400000;
      const nextMs = card.nextReviewAt ? new Date(card.nextReviewAt).getTime() : NaN;
      if (Number.isFinite(nextMs) && nextMs > capMs) {
        card.nextReviewAt = new Date(capMs).toISOString();
      }
    }
    return deck;
  }
  function sanitizeSeenWords(raw) {
    const out = {};
    if (!isPlainObject(raw)) return out;
    let kept = 0;
    for (const [k, v] of Object.entries(raw)) {
      if (kept >= SEEN_WORD_LIMIT) break;
      const key = cleanSaveText(k, 300);
      if (!key) continue;
      const at = (typeof v === 'number' && Number.isFinite(v) && v > 0)
        ? Math.min(v, Date.now() + 86400000) : Date.now();
      out[key] = Math.floor(at);
      kept++;
    }
    return out;
  }
  function sanitizeBookmarks(raw) {
    if (!Array.isArray(raw)) return [];
    const out = [];
    const seen = new Set();
    for (const b of raw) {
      if (out.length >= 500) break;
      if (!isPlainObject(b)) continue;
      const type = cleanSaveText(b.type, 40);
      const id = cleanSaveText(b.id, 120);
      const title = cleanSaveText(b.title, 300);
      if (!type || !id || !title || seen.has(type + '|' + id)) continue;
      seen.add(type + '|' + id);
      const audio = cleanSaveText(b.audio, 300);
      out.push({
        type, id, title,
        reading: cleanSaveText(b.reading, 100),
        sub: cleanSaveText(b.sub, 500),
        exampleJa: cleanSaveText(b.exampleJa, 1000),
        audio: audio && (audio.indexOf('assets/') === 0 || audio.indexOf('https://') === 0)
          ? audio : '',
        savedAt: cleanSaveDate(b.savedAt, 1) || new Date().toISOString()
      });
    }
    return out;
  }
  function sanitizeWritings(raw) {
    if (!Array.isArray(raw)) return [];
    const out = [];
    for (const w of raw) {
      if (out.length >= 20) break;
      if (!isPlainObject(w)) continue;
      const original = cleanSaveText(w.original, 2000);
      const improved = cleanSaveText(w.improved, 2000);
      if (!original && !improved) continue;
      out.push({
        id: cleanSaveText(w.id, 60) || 'w-restored',
        prompt: cleanSaveText(w.prompt, 300),
        original, improved,
        score: clamp(Math.floor(Number(w.score) || 0), 0, 100),
        createdAt: cleanSaveDate(w.createdAt, 1) || new Date().toISOString()
      });
    }
    return out;
  }
  function sanitizeIdList(raw, max) {
    if (!Array.isArray(raw)) return [];
    const out = [];
    const seen = new Set();
    for (const v of raw) {
      if (out.length >= max) break;
      const id = cleanSaveText(v, 120);
      if (!id || seen.has(id)) continue;
      seen.add(id);
      out.push(id);
    }
    return out;
  }
  function sanitizeCountMap(raw, maxEntries) {
    const out = {};
    if (!isPlainObject(raw)) return out;
    let kept = 0;
    for (const [k, v] of Object.entries(raw)) {
      if (kept >= maxEntries) break;
      const key = cleanSaveText(k, 120);
      if (!key) continue;
      out[key] = cleanSaveCount(v, 100000);
      kept++;
    }
    return out;
  }
  function sanitizeFarmLog(raw) {
    const empty = { dateStr: '', floors: {}, chests: {}, sideQuests: {}, outskirts: {}, rareFloors: {}, bosses: {}, events: {}, rooms: {}, quizFails: {} };
    if (!isPlainObject(raw)) return empty;
    return {
      dateStr: typeof raw.dateStr === 'string' && parseDateStr(raw.dateStr) ? raw.dateStr : '',
      floors: sanitizeCountMap(raw.floors, 64),
      chests: sanitizeCountMap(raw.chests, 64),
      sideQuests: sanitizeCountMap(raw.sideQuests, 128),
      // Cycle 42 fields the old sanitize dropped, resetting the
      // outskirts/rare-floor farm decay on every reload.
      outskirts: sanitizeCountMap(raw.outskirts, 256),
      rareFloors: sanitizeCountMap(raw.rareFloors, 64),
      // Cycle 350: boss clear-reward decay log.
      bosses: sanitizeCountMap(raw.bosses, 64),
      // Cycle 358: event-room shrine once-per-day log.
      events: sanitizeCountMap(raw.events, 64),
      // Cycle 360: room-clear once-per-day log.
      rooms: sanitizeCountMap(raw.rooms, 512),
      // Cycle 662: chest/shrine quiz failed-attempt log.
      quizFails: sanitizeCountMap(raw.quizFails, 256)
    };
  }
  function sanitizeBrokenStreak(raw) {
    if (!isPlainObject(raw)) return null;
    const previousDays = cleanSaveCount(raw.previousDays, 100000);
    const needed = clamp(cleanSaveCount(raw.needed, 1000), 1, 1000);
    if (!previousDays) return null;
    return {
      previousDays,
      repairedCount: Math.min(needed, cleanSaveCount(raw.repairedCount, 1000)),
      needed,
      brokenOn: typeof raw.brokenOn === 'string' && parseDateStr(raw.brokenOn)
        ? raw.brokenOn : ''
    };
  }
  function sanitizeLevelTestBreakdown(raw) {
    const out = {};
    if (!isPlainObject(raw)) return out;
    for (const dom of ['keigo', 'grammar', 'idiom', 'vocab']) {
      const b = raw[dom];
      if (!isPlainObject(b)) continue;
      const total = cleanSaveCount(b.total, 100);
      if (!total) continue;
      out[dom] = { correct: Math.min(cleanSaveCount(b.correct, 100), total), total };
    }
    return out;
  }
  function sanitizeLevelTestResult(raw) {
    if (!isPlainObject(raw)) return null;
    const jlpt = ['N1', 'N2', 'N3', 'N4', 'N5'].includes(raw.jlpt) ? raw.jlpt : 'N4';
    return {
      score: cleanSaveCount(raw.score, 10000),
      total: cleanSaveCount(raw.total, 10000),
      pct: clamp(Math.floor(Number(raw.pct) || 0), 0, 100),
      weightedPct: clamp(Math.floor(Number(raw.weightedPct) || 0), 0, 100),
      jlpt,
      rank: cleanSaveText(raw.rank, 60),
      takenAt: cleanSaveDate(raw.takenAt, 1) || new Date().toISOString(),
      breakdown: sanitizeLevelTestBreakdown(raw.breakdown)
    };
  }
  function sanitizeLevelTestHistory(raw, latest) {
    const rows = Array.isArray(raw)
      ? raw.map(sanitizeLevelTestResult).filter(Boolean).slice(-30)
      : [];
    // Pre-cycle-131 saves kept only the latest result; seed the
    // history with it so the trend starts from real data.
    if (!rows.length && latest) rows.push(latest);
    return rows;
  }
  function sanitizeProfile(parsed) {
    const base = defaultProfile();
    const num = (v, def) => (typeof v === 'number' && Number.isFinite(v) ? v : def);
    // Cycle 66: unknown top-level fields no longer ride along via
    // ...parsed — a bloated/corrupt import cannot persist megabytes
    // of junk that then breaks every quota-limited save. Every field
    // the game writes is named here or in defaultProfile().
    const dailyProgress = {};
    for (const t of [...LEARNING_QUEST_TYPES, ...COMBAT_QUEST_TYPES]) {
      dailyProgress[t] = cleanSaveCount(
        parsed.daily && parsed.daily.progress && parsed.daily.progress[t], 100000);
    }
    const dailyClaimed = {};
    if (isPlainObject(parsed.daily && parsed.daily.claimed)) {
      for (const [k, v] of Object.entries(parsed.daily.claimed)) {
        const key = cleanSaveText(k, 120);
        if (key && v === true) dailyClaimed[key] = true;
        if (Object.keys(dailyClaimed).length >= 64) break;
      }
    }
    const equipped = {};
    if (isPlainObject(parsed.wardrobe && parsed.wardrobe.equipped)) {
      for (const [k, v] of Object.entries(parsed.wardrobe.equipped)) {
        const slot = cleanSaveText(k, 60);
        const item = cleanSaveText(v, 120);
        if (slot && item) equipped[slot] = item;
        if (Object.keys(equipped).length >= 32) break;
      }
    }
    const merged = {
      ...base,
      version: PROFILE_VERSION,
      xp: clamp(Math.floor(num(parsed.xp, 0)), 0, 100000000),
      stamps: clamp(Math.floor(num(parsed.stamps, base.stamps)), 0, 100000000),
      yen: clamp(Math.floor(num(parsed.yen, base.yen)), 0, 1000000000),
      purifiedPct: Math.min(100, Math.max(0, num(parsed.purifiedPct, base.purifiedPct))),
      // Old saves seed the cumulative total from the capped pct, so
      // a 100% player starts tier progress at exactly 100.
      purifiedTotal: clamp(Math.max(
        Math.min(100, Math.max(0, num(parsed.purifiedPct, base.purifiedPct))),
        num(parsed.purifiedTotal, 0)), 0, 1000000),
      streakDays: clamp(Math.floor(num(parsed.streakDays, 1)), 1, 100000),
      lastStudyDate: typeof parsed.lastStudyDate === 'string'
        && parseDateStr(parsed.lastStudyDate) ? parsed.lastStudyDate : null,
      streakFreezes: clamp(Math.floor(num(parsed.streakFreezes, base.streakFreezes)), 0, 1000),
      brokenStreak: sanitizeBrokenStreak(parsed.brokenStreak),
      jlptLevel: ['N1', 'N2', 'N3', 'N4', 'N5'].includes(parsed.jlptLevel)
        ? parsed.jlptLevel : base.jlptLevel,
      fsrsRetention: normalizeFsrsRetention(parsed.fsrsRetention),
      newCardDailyLimit: normalizeNewCardDailyLimit(parsed.newCardDailyLimit),
      reviewSessionSize: normalizeReviewSessionSize(parsed.reviewSessionSize),
      easyWeekdays: normalizeEasyWeekdays(parsed.easyWeekdays),
      furiganaOn: parsed.furiganaOn !== false,
      pitchAccentOn: parsed.pitchAccentOn !== false,
      fsrsDeck: sanitizeDeck(parsed.fsrsDeck),
      seenWords: sanitizeSeenWords(parsed.seenWords),
      farmLog: sanitizeFarmLog(parsed.farmLog),
      newCardPromotion: {
        dateStr: typeof (parsed.newCardPromotion && parsed.newCardPromotion.dateStr) === 'string'
          && parseDateStr(parsed.newCardPromotion.dateStr)
          ? parsed.newCardPromotion.dateStr : '',
        count: cleanSaveCount(parsed.newCardPromotion && parsed.newCardPromotion.count, 10000)
      },
      bookmarks: sanitizeBookmarks(parsed.bookmarks),
      completed: {
        keigo: sanitizeIdList(parsed.completed && parsed.completed.keigo, 1000),
        diaries: sanitizeIdList(parsed.completed && parsed.completed.diaries, 1000),
        quotes: sanitizeIdList(parsed.completed && parsed.completed.quotes, 1000),
        grammar: sanitizeIdList(parsed.completed && parsed.completed.grammar, 1000),
        idioms: sanitizeIdList(parsed.completed && parsed.completed.idioms, 1000),
        zoneLessons: sanitizeIdList(parsed.completed && parsed.completed.zoneLessons, 1000),
        signs: cleanSaveCount(parsed.completed && parsed.completed.signs, 1000000),
        parries: cleanSaveCount(parsed.completed && parsed.completed.parries, 1000000),
        writings: cleanSaveCount(parsed.completed && parsed.completed.writings, 1000000)
      },
      lessonQuizFails: sanitizeCountMap(parsed.lessonQuizFails, 4096),
      daily: {
        dateStr: typeof (parsed.daily && parsed.daily.dateStr) === 'string'
          && parseDateStr(parsed.daily.dateStr) ? parsed.daily.dateStr : '',
        progress: dailyProgress,
        floors: sanitizeDailyFloors(parsed.daily && parsed.daily.floors),
        claimed: dailyClaimed
      },
      wardrobe: {
        owned: sanitizeIdList(parsed.wardrobe && parsed.wardrobe.owned, 500),
        equipped,
        activeItemId: cleanSaveText(parsed.wardrobe && parsed.wardrobe.activeItemId, 120)
          || Object.values(equipped).find(Boolean) || null
      },
      avatarGear: (window.KotobaAvatarGear && window.KotobaAvatarGear.sanitizeGear)
        ? window.KotobaAvatarGear.sanitizeGear(parsed.avatarGear)
        : { owned: [], equipped: {} },
      activeCharacter: CHARACTERS.some((c) => c.id === parsed.activeCharacter)
        ? parsed.activeCharacter : 'shiba',
      writings: sanitizeWritings(parsed.writings),
      levelTestResult: sanitizeLevelTestResult(parsed.levelTestResult),
      levelTestHistory: []
    };
    merged.levelTestHistory = sanitizeLevelTestHistory(parsed.levelTestHistory, merged.levelTestResult);
    merged._rev = Sync ? Sync.revOf(parsed) : 0;
    if (typeof parsed._writer === 'string') merged._writer = cleanSaveText(parsed._writer, 120);
    if (typeof parsed._savedAt === 'number' && Number.isFinite(parsed._savedAt)) {
      merged._savedAt = parsed._savedAt;
    }
    merged.rewardCooldowns = sanitizeRewardCooldowns(parsed.rewardCooldowns);
    merged.reviewLog = sanitizeReviewLog(parsed.reviewLog);
    merged.weeklyGoal = sanitizeWeeklyGoal(parsed.weeklyGoal);
    merged.shopRegular = sanitizeShopRegular(parsed.shopRegular);
    merged.npcAffinity = sanitizeNpcAffinity(parsed.npcAffinity);
    merged.unlockedZones = sanitizeUnlockedZones(parsed.unlockedZones);
    merged.townProgress = sanitizeTownProgress(parsed.townProgress);
    merged.harajukuShrine = sanitizeHarajukuShrine(parsed.harajukuShrine);
    merged.level = calculateLevel(merged.xp || 0);
    merged.petBond = sanitizePetBond(parsed.petBond);
    return merged;
  }

  function isZoneUnlocked(zoneId) {
    const id = typeof zoneId === 'string' ? zoneId.trim() : '';
    if (!id) return false;
    return Array.isArray(profile.unlockedZones) && profile.unlockedZones.includes(id);
  }
  function unlockZone(zoneId) {
    const id = typeof zoneId === 'string' ? zoneId.trim() : '';
    if (!id || !(/^[a-z][a-z0-9_-]{0,39}$/.test(id) || /^[a-z]+(:[A-Za-z0-9_-]+)?$/.test(id))) return false;
    if (!Array.isArray(profile.unlockedZones)) profile.unlockedZones = defaultUnlockedZones();
    if (profile.unlockedZones.includes(id)) return false;
    profile.unlockedZones.push(id);
    saveProfile();
    return true;
  }
  function getTownProgress(townId) {
    const id = typeof townId === 'string' ? townId.trim() : '';
    if (!id) return null;
    if (!isPlainObject(profile.townProgress)) profile.townProgress = defaultTownProgress();
    if (profile.townProgress[id]) return { ...profile.townProgress[id] };
    return {
      unlocked: false, visited: false, waypointUnlocked: false,
      questsDone: 0, npcsMet: 0, maxDungeonFloor: 0, bossDefeated: false
    };
  }
  function updateTownProgress(townId, patch) {
    const id = typeof townId === 'string' ? townId.trim() : '';
    if (!id || !/^[a-z][a-z0-9_-]{0,39}$/.test(id) || !isPlainObject(patch)) return null;
    if (!isPlainObject(profile.townProgress)) profile.townProgress = defaultTownProgress();
    const cur = getTownProgress(id);
    const next = { ...cur };
    if (patch.unlocked === true) next.unlocked = true;
    if (patch.visited === true) next.visited = true;
    if (patch.waypointUnlocked === true) next.waypointUnlocked = true;
    if (patch.bossDefeated === true) next.bossDefeated = true;
    if (Number.isFinite(patch.questsDone)) next.questsDone = Math.max(cur.questsDone, cleanSaveCount(patch.questsDone, 10000));
    if (Number.isFinite(patch.npcsMet)) next.npcsMet = Math.max(cur.npcsMet, cleanSaveCount(patch.npcsMet, 10000));
    if (Number.isFinite(patch.maxDungeonFloor)) next.maxDungeonFloor = Math.max(cur.maxDungeonFloor, cleanSaveCount(patch.maxDungeonFloor, 100));
    profile.townProgress[id] = next;
    saveProfile();
    return { ...next };
  }

  function loadProfile() {
    pruneCorruptBackups();
    let raw = null;
    try { raw = localStorage.getItem(STORAGE_KEY); } catch (e) { raw = null; }
    if (raw) {
      try {
        return sanitizeProfile(parseStoredObject(raw));
      } catch (e) {
        console.warn('KotobaStudy profile parse failed, trying backup:', e);
        try {
          const bak = localStorage.getItem(STORAGE_KEY + '_bak');
          if (bak) {
            const recovered = sanitizeProfile(parseStoredObject(bak));
            storageNotice = '저장 데이터가 손상돼 백업으로 복구했어요.';
            return recovered;
          }
        } catch (e2) { /* backup unusable too; quarantine below */ }
        quarantineCorrupt(raw);
        storageNotice = '저장 데이터를 읽지 못해 원본을 보관하고 새로 시작했어요.';
        return defaultProfile();
      }
    }
    // Main key missing (e.g. partial clear): a surviving backup still wins
    // over a fresh start.
    try {
      const bak = localStorage.getItem(STORAGE_KEY + '_bak');
      if (bak) {
        const recovered = sanitizeProfile(parseStoredObject(bak));
        storageNotice = '저장 데이터가 손상돼 백업으로 복구했어요.';
        return recovered;
      }
    } catch (e) { /* no usable backup; first run */ }
    return defaultProfile();
  }

  const profile = loadProfile();
  // Cycle 50: snapshot this tab last synced with disk. A flush that
  // finds disk diverged from it merges 3-way instead of overwriting
  // the other tab's progress (see save-sync.js).
  const tabId = Sync ? Sync.newTabId() : 'tab-local';
  let baseRev = Sync ? Sync.revOf(profile) : 0;
  let baseSnapshot = Sync ? Sync.clone(profile) : null;
  let mergeNoticeShown = false;
  function stripSaveMeta(obj) {
    const c = Sync.clone(obj) || {};
    delete c._rev; delete c._writer; delete c._savedAt;
    return c;
  }
  // Ask the browser not to evict our save under storage pressure.
  try {
    if (typeof navigator !== 'undefined' && navigator.storage && navigator.storage.persist) {
      navigator.storage.persist().catch(() => {});
    }
  } catch (e) { /* best effort only */ }

  function consumeStorageNotice() {
    const notice = storageNotice;
    storageNotice = null;
    return notice;
  }

  // Cycle 43: saveProfile() used to serialize the whole profile,
  // re-parse the previous save for the _bak check, and write both
  // keys on every call (~276KB mature profile, bursts of 2-4 calls
  // per kill/reward). Now the write is debounced (400ms trailing,
  // 2s max-wait so a continuous burst still lands), flushed on
  // pagehide/visibilitychange/beforeunload and before save export,
  // while kotoba:profile-updated still fires promptly — coalesced
  // to one dispatch per microtask so HUD/title render once per burst.
  // Backup, quarantine-pruning and the once-per-session failure
  // toast (cycle 37) are unchanged; they run at flush time.
  const SAVE_DEBOUNCE_MS = 400;
  const SAVE_MAX_WAIT_MS = 2000;
  let saveTimer = 0;
  let saveDirty = false;
  let saveDirtySince = 0;
  let profileEventQueued = false;
  function writeProfileNow() {
    profile.version = PROFILE_VERSION;
    try {
      const prev = localStorage.getItem(STORAGE_KEY);
      let prevObj = null;
      if (prev) {
        try { prevObj = parseStoredObject(prev); } catch (e) { prevObj = null; }
      }
      // Cycle 50: another tab/PWA wrote since our base snapshot.
      // Merge its progress with ours instead of last-writer-wins.
      // (Content comparison, not just _rev, so a pre-cycle-50 tab
      // that rewrites without bumping _rev is still detected.)
      if (Sync && prevObj && baseSnapshot) {
        const remote = sanitizeProfile(Sync.clone(prevObj));
        if (!Sync.deepEqual(stripSaveMeta(remote), stripSaveMeta(baseSnapshot))) {
          const merged = sanitizeProfile(Sync.merge3(baseSnapshot, profile, remote));
          merged.level = calculateLevel(merged.xp || 0);
          Sync.replaceInPlace(profile, merged);
          queueProfileUpdated();
          if (!mergeNoticeShown) {
            mergeNoticeShown = true;
            try {
              window.dispatchEvent(new CustomEvent('kotoba:storage-recovered', {
                detail: { message: '다른 탭에서 저장된 진행과 이 탭의 진행을 합쳤어요.' }
              }));
            } catch (e) { /* toast is cosmetic */ }
          }
        }
      }
      profile._rev = Math.max(baseRev, Sync && prevObj ? Sync.revOf(prevObj) : 0) + 1;
      profile._writer = tabId;
      profile._savedAt = Date.now();
      const raw = JSON.stringify(profile);
      // Cycle 66: main-first quota-resilient write (see save-sync).
      // The previous *valid* value still becomes the backup buffer;
      // a corrupt main value never overwrites a good backup.
      const result = Sync && Sync.writeWithBackup
        ? Sync.writeWithBackup(localStorage, STORAGE_KEY, raw, prev, !!prevObj)
        : (() => {
            try { localStorage.setItem(STORAGE_KEY, raw); return { ok: true }; }
            catch (e) { return { ok: false }; }
          })();
      if (!result.ok) { notifySaveFailure(); return false; }
      saveFailureNotified = false;
      baseRev = profile._rev;
      if (Sync) baseSnapshot = Sync.clone(profile);
      return true;
    } catch (e) { notifySaveFailure(); return false; }
  }
  function flushSaveProfile() {
    if (saveTimer) { clearTimeout(saveTimer); saveTimer = 0; }
    if (!saveDirty) return false;
    // Cycle 66: a failed flush keeps the dirty flag and retries —
    // the old code cleared it before writing, so a quota failure
    // silently dropped the progress until the next unrelated save.
    if (writeProfileNow()) {
      saveDirty = false;
      saveDirtySince = 0;
      return true;
    }
    saveTimer = setTimeout(() => { saveTimer = 0; flushSaveProfile(); }, 30000);
    return false;
  }
  // Save import overwrites localStorage then reloads; a pending
  // debounced write (or the reload's beforeunload flush) must not
  // clobber the imported profile with the old in-memory one.
  function cancelPendingSave() {
    if (saveTimer) { clearTimeout(saveTimer); saveTimer = 0; }
    saveDirty = false;
    saveDirtySince = 0;
  }
  function queueProfileUpdated() {
    if (profileEventQueued) return;
    profileEventQueued = true;
    const dispatch = () => {
      profileEventQueued = false;
      window.dispatchEvent(new CustomEvent('kotoba:profile-updated', { detail: profile }));
    };
    if (typeof queueMicrotask === 'function') queueMicrotask(dispatch);
    else dispatch();
  }
  function saveProfile() {
    profile.version = PROFILE_VERSION;
    const now = Date.now();
    if (!saveDirty) saveDirtySince = now;
    saveDirty = true;
    if (saveTimer) clearTimeout(saveTimer);
    const delay = Math.max(0, Math.min(SAVE_DEBOUNCE_MS, SAVE_MAX_WAIT_MS - (now - saveDirtySince)));
    saveTimer = setTimeout(() => { saveTimer = 0; flushSaveProfile(); }, delay);
    queueProfileUpdated();
  }
  try {
    if (typeof document !== 'undefined' && document.addEventListener) {
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') flushSaveProfile();
      });
    }
    if (typeof window !== 'undefined' && window.addEventListener) {
      window.addEventListener('pagehide', flushSaveProfile);
      window.addEventListener('beforeunload', flushSaveProfile);
      // Cycle 50: adopt another tab's save live when this tab has no
      // unsaved divergence; if it does, schedule the merging flush.
      window.addEventListener('storage', (e) => {
        if (!Sync || !e || e.key !== STORAGE_KEY || !e.newValue) return;
        let remote;
        try { remote = sanitizeProfile(parseStoredObject(e.newValue)); }
        catch (err) { return; }
        if (remote._writer === tabId) return;
        if (saveDirty || !baseSnapshot
          || !Sync.deepEqual(stripSaveMeta(profile), stripSaveMeta(baseSnapshot))) {
          saveProfile();
          return;
        }
        Sync.replaceInPlace(profile, remote);
        baseRev = Sync.revOf(remote);
        baseSnapshot = Sync.clone(profile);
        queueProfileUpdated();
      });
    }
  } catch (e) { /* flush hooks are best-effort; debounce still lands */ }

  // Cycle 605: daily DUNGEON quest counts distinct floor *places*
  // ("서로 다른 층 N곳"), but floors were stored as bare numbers,
  // so floor 1 of Shibuya and floor 1 of Fushimi collapsed into one
  // credit even though quest-system already passed dungeonId.
  // Entries are now "dungeonId:floor" keys. Legacy numeric entries
  // (recorded today, dungeon unknown) migrate to "*:floor", which
  // blocks that floor number for the rest of today only — exactly
  // the old semantics — instead of guessing a dungeon and either
  // double-counting or wrongly blocking a fresh floor.
  function dungeonFloorKey(dungeonId, floor) {
    const id = (typeof dungeonId === 'string' && /^[a-z][a-z0-9_]{0,31}$/.test(dungeonId))
      ? dungeonId : 'shibuya';
    return `${id}:${floor}`;
  }
  function sanitizeDailyFloors(list) {
    if (!Array.isArray(list)) return [];
    const out = [];
    for (const entry of list) {
      let key = null;
      if (typeof entry === 'number' || (typeof entry === 'string' && /^\d+$/.test(entry))) {
        const f = Math.floor(Number(entry));
        if (f >= 1 && f <= 20) key = `*:${f}`;
      } else if (typeof entry === 'string') {
        const m = entry.match(/^(\*|[a-z][a-z0-9_]{0,31}):(\d{1,2})$/);
        if (m) {
          const f = Number(m[2]);
          if (f >= 1 && f <= 20) key = `${m[1]}:${f}`;
        }
      }
      if (key && !out.includes(key)) out.push(key);
    }
    return out.slice(0, 160);
  }

  // Ensure daily quest container matches today (KST)
  function ensureDailyReset() {
    const today = toDateStr(new Date());
    if (!isPlainObject(profile.daily) || profile.daily.dateStr !== today) {
      profile.daily = {
        dateStr: today,
        progress: { QUIZ: 0, LESSON: 0, REVIEW: 0, DIARY: 0, HUNT: 0, DUNGEON: 0, GATHER: 0 },
        floors: [],
        claimed: {}
      };
      saveProfile();
      return;
    }
    // Cycle 33: same-day saves from before combat quest types existed
    // get the new counters backfilled instead of reading undefined.
    if (!isPlainObject(profile.daily.progress)) profile.daily.progress = {};
    for (const t of [...LEARNING_QUEST_TYPES, ...COMBAT_QUEST_TYPES]) {
      const v = profile.daily.progress[t];
      profile.daily.progress[t] = (typeof v === 'number' && Number.isFinite(v) && v > 0)
        ? Math.floor(v) : 0;
    }
    profile.daily.floors = sanitizeDailyFloors(profile.daily.floors);
    if (!isPlainObject(profile.daily.claimed)) profile.daily.claimed = {};
  }

  // --- WEEKLY GOAL + RETURN SUMMARY (cycle 27) ---
  // Progress is stored per week, but always merged with what the
  // answer log proves, so a pre-cycle-27 player's current week (and
  // any activity recorded before the state existed) still counts.
  // Getters never save: render paths call them, and a save would
  // dispatch kotoba:profile-updated back into the same render.
  // Cycle 82: a log entry is a scheduled review only when the FSRS
  // schedule actually moved. Log-only signals (exposed correct,
  // waiting/seen registration, not-due correct, deferred graduation)
  // used to inflate the weekly review leg through this derivation:
  // five exposed lesson answers read as 5/30 weekly reviews with
  // zero reviews done. Legacy entries predate the flag; review-
  // session entries (no source) were scheduled, quiz-source ones
  // are ambiguous and stay uncounted here (the stored counter,
  // credited at submit time, still covers them via Math.max).
  function logEntryScheduled(e) {
    if (!e) return false;
    if (typeof e.scheduled === 'boolean') return e.scheduled;
    return !e.source;
  }
  function ensureWeeklyGoal(now) {
    const today = toDateStr(now || new Date());
    const weekStart = weekStartForDateStr(today);
    const weekEnd = addDaysToDateStr(weekStart, 6);
    let state = sanitizeWeeklyGoal(profile.weeklyGoal);
    if (state.weekStart !== weekStart) {
      state = { weekStart, activeDays: [], reviews: 0, combat: 0, claimed: false };
    }
    const derivedDays = new Set(state.activeDays);
    let derivedReviews = 0;
    for (const e of profile.reviewLog || []) {
      const day = dateStrFromIso(e.at);
      if (day && day >= weekStart && day <= weekEnd) {
        derivedDays.add(day);
        if (logEntryScheduled(e) && e.counted !== false) derivedReviews++;
      }
    }
    state.activeDays = [...derivedDays]
      .filter((d) => d >= weekStart && d <= weekEnd).sort();
    state.reviews = Math.max(state.reviews, derivedReviews);
    profile.weeklyGoal = state;
    return state;
  }
  function getWeeklyGoal(now) {
    const today = toDateStr(now || new Date());
    const state = ensureWeeklyGoal(now);
    const activeCount = state.activeDays.length;
    const complete = activeCount >= WEEKLY_ACTIVE_TARGET
      && state.reviews >= WEEKLY_REVIEW_TARGET
      && (state.combat || 0) >= WEEKLY_COMBAT_TARGET;
    return {
      weekStart: state.weekStart,
      weekEnd: addDaysToDateStr(state.weekStart, 6),
      activeDays: state.activeDays.slice(),
      activeCount,
      activeTarget: WEEKLY_ACTIVE_TARGET,
      reviews: state.reviews,
      reviewTarget: WEEKLY_REVIEW_TARGET,
      combat: state.combat || 0,
      combatTarget: WEEKLY_COMBAT_TARGET,
      complete,
      claimed: state.claimed,
      claimable: complete && !state.claimed,
      reward: { ...WEEKLY_REWARD },
      daysLeft: Math.max(0, diffDateStr(today, addDaysToDateStr(state.weekStart, 6)) || 0)
    };
  }
  function markWeeklyActivity(now) {
    const state = ensureWeeklyGoal(now);
    const today = toDateStr(now || new Date());
    if (!state.activeDays.includes(today)) {
      state.activeDays.push(today);
      state.activeDays.sort();
    }
    return state;
  }
  function recordWeeklyReview(now) {
    const state = markWeeklyActivity(now);
    state.reviews += 1;
    return state;
  }
  // Cycle 33: combat progress funnel. Kills/gathers/distinct dungeon
  // floors advance today's combat quest and the weekly combat leg and
  // mark an active day — but never the learning streak: only study
  // activity (LEARNING_QUEST_TYPES) may keep a streak alive.
  // DUNGEON counts distinct floors per day so re-entering one floor
  // cannot farm it. Returns the amount actually credited.
  function recordCombatProgress(type, amount, opts) {
    if (!COMBAT_QUEST_TYPES.includes(type)) return 0;
    ensureDailyReset();
    let credit = Math.max(0, Math.floor(Number(amount) || 0));
    if (type === 'DUNGEON') {
      const floor = Math.floor(Number(opts && opts.floor) || 0);
      const key = dungeonFloorKey(opts && opts.dungeonId, floor);
      if (floor < 1 || floor > 20
        || profile.daily.floors.includes(key)
        || profile.daily.floors.includes(`*:${floor}`)) return 0;
      profile.daily.floors.push(key);
      credit = 1;
    }
    if (credit <= 0) return 0;
    profile.daily.progress[type] += credit;
    const state = markWeeklyActivity();
    state.combat = (state.combat || 0) + credit;
    saveProfile();
    return credit;
  }
  function claimWeeklyGoalReward() {
    const goal = getWeeklyGoal();
    if (!goal.claimable) return null;
    profile.weeklyGoal.claimed = true;
    const reward = awardReward({ stamps: WEEKLY_REWARD.stamps, yen: WEEKLY_REWARD.yen });
    return { goal: getWeeklyGoal(), reward };
  }
  // --- CYCLE 46 REVIEW WORKLOAD GOVERNOR ---
  // Scheduled counts by KST day offset (0 = today incl. overdue).
  // Waiting cards are excluded: they are not workload until promoted.
  // Cycle 128: this runs on every review-card render (preview) and
  // every submitted answer, and used to scan the whole deck twice —
  // fsrsMaxIntervalDays for the cap, then scheduledDueCounts with
  // 366 pre-filled buckets. One pass now computes both, and the
  // counts are sparse: loadBalancedIntervalDays reads missing days
  // as 0, and it only ever looks inside the fuzz window (<= cap).
  function schedulingOptionsFor(wordKey, now) {
    const at = now || new Date();
    const today = parseDateStr(toDateStr(at));
    // KST is UTC+9 with no DST: KST midnight = UTC midnight - 9h.
    // Epoch arithmetic avoids a toLocaleDateString per card, which
    // measured ~240ms on a full 2,872-card deck (preview path).
    const kstMidnightMs = today ? today.getTime() - 9 * 3600000 : at.getTime();
    const horizon = FSRS_MAX_INTERVAL_CEILING_DAYS + 1;
    const dueCounts = {};
    let reviewCards = 0;
    for (const item of Object.values(profile.fsrsDeck || {})) {
      if (!item || item.suspended || item.queueState === 'waiting') continue;
      if (item.state === 'review' || item.state === 'relearning'
        || Number(item.reps) > 0) reviewCards++;
      if (wordKey && (cardKeyOf(item) === wordKey || item.word === wordKey)) continue;
      const nextMs = item.nextReviewAt ? cardNextReviewMs(item) : NaN;
      let offset = Number.isFinite(nextMs)
        ? Math.floor((nextMs - kstMidnightMs) / 86400000) : 0;
      if (offset < 0) offset = 0;
      if (offset < horizon) dueCounts[offset] = (dueCounts[offset] || 0) + 1;
    }
    return {
      wordKey: wordKey || '',
      // Same formula as fsrsMaxIntervalDays (kept for save sanitize,
      // which runs before the profile singleton exists).
      maxIntervalDays: clamp(
        Math.ceil(reviewCards / FSRS_MATURE_REVIEWS_PER_DAY),
        FSRS_MAX_INTERVAL_DAYS, FSRS_MAX_INTERVAL_CEILING_DAYS),
      retention: normalizeFsrsRetention(profile.fsrsRetention),
      easyWeekdays: normalizeEasyWeekdays(profile.easyWeekdays),
      dueCounts
    };
  }
  // Forecast-aware promotion quota. The old rule only looked at
  // today's due count, so ten new cards could be promoted the day
  // before a 20-card spike. New cards are a loan against the next
  // weeks: promotion now also respects the coming week's scheduled
  // load, tapering instead of cliff-stopping.
  // Cycle 97: one deck pass for every render-path aggregate.
  // getReviewWorkload used to scan the deck three times (forecast,
  // waiting/active counts, interval cap) and getReturnSummary added
  // a fourth due/waiting scan; getTodayPlan then rebuilt the whole
  // headword index in getBeginnerTrack. On a 2,872-card deck that
  // was several ms per title/phone render. Semantics are unchanged:
  // forecast[0] still includes missing/invalid nextReviewAt (offset
  // 0), while dueCount still excludes invalid dates (NaN <= now is
  // false) exactly as the separate scans did.
  function deckReviewStats(now, collectWaiting) {
    const at = now || new Date();
    const today = parseDateStr(toDateStr(at));
    const kstMidnightMs = today ? today.getTime() - 9 * 3600000 : at.getTime();
    const nowMs = at.getTime();
    const forecast = [0, 0, 0, 0, 0, 0, 0];
    let waitingCount = 0;
    let activeReviewCards = 0;
    let dueCount = 0;
    const waitingItems = collectWaiting ? [] : null;
    for (const item of Object.values(profile.fsrsDeck || {})) {
      if (!item || item.suspended) continue;
      if (item.queueState === 'waiting') {
        waitingCount++;
        if (waitingItems) waitingItems.push(item);
        continue;
      }
      if (item.state === 'review' || item.state === 'relearning'
        || Number(item.reps) > 0) activeReviewCards++;
      const nextMs = item.nextReviewAt ? cardNextReviewMs(item) : NaN;
      if (!item.nextReviewAt || cardDueMs(item) <= nowMs) dueCount++;
      let offset = Number.isFinite(nextMs)
        ? Math.floor((nextMs - kstMidnightMs) / 86400000) : 0;
      if (offset < 0) offset = 0;
      if (offset < 7) forecast[offset]++;
    }
    return { forecast, waitingCount, activeReviewCards, dueCount, waitingItems };
  }
  function workloadFromStats(at, stats) {
    const forecast = stats.forecast;
    const future = forecast.slice(1);
    const futureTotal = future.reduce((a, b) => a + b, 0);
    const futureAverage = futureTotal / future.length;
    const futurePeak = Math.max(...future);
    const today = toDateStr(at);
    const promotedToday = isPlainObject(profile.newCardPromotion)
      && profile.newCardPromotion.dateStr === today
      ? Math.max(0, Math.floor(Number(profile.newCardPromotion.count) || 0)) : 0;
    const dueToday = forecast[0];
    const quota = newCardQuotaDecision({
      limit: profile.newCardDailyLimit, promotedToday, dueToday,
      futureAverage, futurePeak, sessionGoal: getReviewSessionGoal()
    });
    const promotionQuota = quota.promotionQuota;
    return {
      dueToday,
      waitingCount: stats.waitingCount,
      activeReviewCards: stats.activeReviewCards,
      maxIntervalDays: clamp(Math.ceil(stats.activeReviewCards / FSRS_MATURE_REVIEWS_PER_DAY),
        FSRS_MAX_INTERVAL_DAYS, FSRS_MAX_INTERVAL_CEILING_DAYS),
      forecast,
      forecastTotal: forecast.reduce((a, b) => a + b, 0),
      futureAverage: Number(futureAverage.toFixed(2)),
      futurePeak,
      promotedToday,
      promotionQuota,
      newCardDailyLimit: quota.limit
    };
  }
  function getReviewWorkload(now) {
    const at = now || new Date();
    return workloadFromStats(at, deckReviewStats(at));
  }

  // What a returning player needs on the title screen: how long they
  // were away, whether the streak survives (freeze cover / repair /
  // reset), the due total framed as today's bounded session, and the
  // weakness focus waiting for them. Due is counted directly from the
  // deck — getDueReviews() would promote new cards as a side effect.
  function getReturnSummary(now) {
    const today = studyDayStr(now || new Date());
    const last = profile.lastStudyDate || null;
    const daysAway = last ? diffDateStr(last, today) : null;
    const stats = deckReviewStats(now || new Date());
    const dueCount = stats.dueCount;
    const waitingCount = stats.waitingCount;
    let streakState = 'new';
    if (profile.brokenStreak) streakState = 'repair';
    else if (daysAway === 0) streakState = 'today';
    else if (daysAway === 1) streakState = 'yesterday';
    else if (daysAway === 2 && profile.streakFreezes > 0) streakState = 'freeze-cover';
    else if (daysAway !== null && daysAway >= 2) {
      streakState = profile.streakDays >= 3 ? 'repair-available' : 'reset';
    }
    const weakness = getReviewWeakness();
    const focusMode = weakness.weakestMode && weakness.weakestMode.seen >= 5
      && weakness.weakestMode.accuracy < 80 ? weakness.weakestMode : null;
    return {
      today,
      lastStudyDate: last,
      daysAway,
      isReturn: daysAway !== null && daysAway >= 2,
      streakDays: profile.streakDays,
      streakFreezes: profile.streakFreezes,
      streakState,
      brokenStreak: profile.brokenStreak
        ? { ...profile.brokenStreak } : null,
      dueCount,
      waitingCount,
      ...(() => { const plan = reviewSessionPlanDecision({ size: profile.reviewSessionSize, dueCount });
        return { sessionCount: plan.sessionCount, backlogSessions: plan.backlogSessions }; })(),
      workload: workloadFromStats(now || new Date(), stats),
      focusMode,
      weakWords: weakness.weakWords,
      weekly: getWeeklyGoal(now)
    };
  }

  // Cycle 134: streak guide. The mascot tab showed only the freeze
  // count and a buy button (enabled even below its stamp cost); the
  // streak length itself, what counts as a learning day, the
  // one-day freeze cover, and the repair quest (broken streak of
  // 3+ days restored by 5 reviews) were invisible. Read-only:
  // mirrors evaluateStreakOnActivity / buyStreakFreeze / the
  // REVIEW repair path in awardReward without mutating profile.
  const STREAK_FREEZE_COST = 3;
  const STREAK_REPAIR_MIN_DAYS = 3;
  const STREAK_REPAIR_NEEDED = 5;
  function getStreakGuide(now) {
    const today = studyDayStr(now || new Date());
    const last = profile.lastStudyDate || null;
    const daysAway = last ? diffDateStr(last, today) : null;
    const broken = profile.brokenStreak
      ? { previousDays: profile.brokenStreak.previousDays,
          repairedCount: profile.brokenStreak.repairedCount,
          needed: profile.brokenStreak.needed,
          left: Math.max(0, profile.brokenStreak.needed - profile.brokenStreak.repairedCount) }
      : null;
    let state = 'new';
    if (broken) state = 'repair';
    else if (daysAway === 0) state = 'today';
    else if (daysAway === 1) state = 'yesterday';
    else if (daysAway === 2 && profile.streakFreezes > 0) state = 'freeze-cover';
    else if (daysAway !== null && daysAway >= 2) {
      state = profile.streakDays >= STREAK_REPAIR_MIN_DAYS ? 'repair-available' : 'reset';
    }
    return {
      streakDays: profile.streakDays,
      freezes: profile.streakFreezes,
      freezeCost: STREAK_FREEZE_COST,
      stamps: Math.max(0, Math.floor(Number(profile.stamps) || 0)),
      canAffordFreeze: (Number(profile.stamps) || 0) >= STREAK_FREEZE_COST,
      lastStudyDate: last,
      daysAway,
      state,
      broken,
      rules: [
        { kind: 'count', label: '학습한 날만 연속으로 셉니다', note: '퀴즈 · 레슨 · 복습 · 작문 보상 (전투·수령만으로는 유지 안 됨)' },
        { kind: 'rollover', label: '학습일은 새벽 4시에 바뀝니다', note: '자정 넘어 새벽 4시 전까지의 학습은 전날 기록으로 이어져요' },
        { kind: 'freeze', label: '보호권은 하루 쉰 날을 자동으로 메웁니다', note: `이틀 만에 학습하면 1개 자동 사용 · 스탬프 ${STREAK_FREEZE_COST}개로 구매` },
        { kind: 'repair', label: `${STREAK_REPAIR_MIN_DAYS}일 이상 기록이 끊기면 복구 퀘스트`, note: `복습 보상 ${STREAK_REPAIR_NEEDED}회로 끊기기 전 기록 +1일로 복구` },
        { kind: 'reset', label: `${STREAK_REPAIR_MIN_DAYS}일 미만 기록은 끊기면 1일부터`, note: '보호권이 있으면 하루 쉰 날까지는 지켜져요' },
      ],
    };
  }

  // Cycle 135: level guide. The mascot tab showed only "LV.n ·
  // title" and the HUD XP gauge is a bare percent, so XP left to
  // the next level, the next title, the level-up stamp reward
  // (+3, +7 extra every 5th level), the level ATK/HP bonuses and
  // their caps (quest-system GROWTH: ATK +2/level cap +24 at
  // Lv.13, HP +5/level cap +80 at Lv.17) and costume unlock
  // levels were invisible. Read-only mirror; profile untouched.
  const LEVEL_ATK_PER = 2;
  const LEVEL_ATK_CAP = 24;
  const LEVEL_HP_PER = 5;
  const LEVEL_HP_CAP = 80;
  function getLevelGuide() {
    const xp = Math.max(0, Math.floor(Number(profile.xp) || 0));
    const level = calculateLevel(xp);
    const isMax = level >= MAX_LEVEL;
    const curAt = LEVEL_THRESHOLDS[level - 1] || 0;
    const nextAt = isMax ? curAt : LEVEL_THRESHOLDS[level];
    const nextLevel = isMax ? null : level + 1;
    const atkBonus = Math.min(LEVEL_ATK_CAP, (level - 1) * LEVEL_ATK_PER);
    const hpBonus = Math.min(LEVEL_HP_CAP, (level - 1) * LEVEL_HP_PER);
    const wardrobe = (db && Array.isArray(db.wardrobe)) ? db.wardrobe : [];
    const locked = wardrobe.filter((it) => (it.requiredLevel || 1) > level);
    const costume = wardrobe.length ? {
      total: wardrobe.length,
      unlocked: wardrobe.length - locked.length,
      lockedCount: locked.length,
      nextLevel: locked.length ? Math.min(...locked.map((it) => it.requiredLevel || 1)) : null,
    } : null;
    const rows = [
      isMax
        ? { kind: 'next', label: `최고 레벨 Lv.${MAX_LEVEL} ${LEVEL_TITLES[MAX_LEVEL]}`, note: `누적 XP ${xp.toLocaleString()}`, amount: 'MAX' }
        : { kind: 'next', label: `다음 레벨 Lv.${nextLevel} ${LEVEL_TITLES[nextLevel]}`, note: `XP ${nextAt - xp} 남음 (누적 ${xp.toLocaleString()}/${nextAt.toLocaleString()})`, amount: `${xpProgress(xp, level)}%` },
      { kind: 'reward', label: '레벨업 보상', note: '5의 배수 레벨은 스탬프 +7 추가', amount: isMax ? '—' : `스탬프 +${3 + (nextLevel % 5 === 0 ? 7 : 0)}` },
      { kind: 'atk', label: '레벨 공격력 보너스', note: `레벨당 +${LEVEL_ATK_PER} · Lv.${1 + LEVEL_ATK_CAP / LEVEL_ATK_PER}에서 상한 +${LEVEL_ATK_CAP}`, amount: `ATK +${atkBonus}` },
      { kind: 'hp', label: '레벨 체력 보너스', note: `레벨당 +${LEVEL_HP_PER} · Lv.${1 + LEVEL_HP_CAP / LEVEL_HP_PER}에서 상한 +${LEVEL_HP_CAP}`, amount: `HP +${hpBonus}` },
    ];
    if (costume) {
      rows.push({ kind: 'costume', label: '코스튬 해금', note: costume.nextLevel ? `다음 해금 Lv.${costume.nextLevel} · 잠긴 코스튬 ${costume.lockedCount}개` : '전부 해금 가능해요', amount: `${costume.unlocked}/${costume.total}` });
    }
    return {
      xp, level, title: LEVEL_TITLES[level], maxLevel: MAX_LEVEL, isMax,
      curAt, nextAt, nextLevel, toNext: isMax ? 0 : nextAt - xp,
      progressPct: xpProgress(xp, level),
      nextTitle: isMax ? null : LEVEL_TITLES[nextLevel],
      atkBonus, hpBonus, costume, rows,
    };
  }

  // Cycle 207/575: avatar-fashion yen sink for the economy guide.
  // All non-starter fashion is yen-priced; the stamp guide gets
  // null. Read-only; null when gear data is absent.
  function gearSink(type, balance) {
    const gear = (typeof window !== 'undefined') ? window.KotobaAvatarGear : null;
    if (!gear || typeof gear.gearSinkSummary !== 'function') return null;
    const owned = (profile.avatarGear && profile.avatarGear.owned) || [];
    return gear.gearSinkSummary(owned, type, profile.level || 1, balance);
  }

  // Cycle 147: stamp-economy guide. Stamps (the paw currency)
  // are earned from a dozen reward paths and spent in three
  // places (costumes, streak freeze, purification offering), but
  // nothing explained either side: the mascot tab showed only a
  // paw count and prices. Read-only mirror of the award/sink
  // constants; profile untouched, no slot claimed.
  function getStampGuide() {
    const stamps = Math.max(0, Math.floor(Number(profile.stamps) || 0));
    const wardrobe = (db && Array.isArray(db.wardrobe)) ? db.wardrobe : [];
    const owned = new Set((profile.wardrobe && profile.wardrobe.owned) || []);
    const unowned = wardrobe.filter((it) => !owned.has(it.id));
    const unownedCost = unowned.reduce((a, it) => a + (Number(it.stampCost) || 0), 0);
    const cheapest = unowned.length
      ? unowned.reduce((a, it) => ((Number(it.stampCost) || 0) < (Number(a.stampCost) || 0) ? it : a))
      : null;
    const earn = [
      { kind: 'review', label: '복습 카드 정답 (알맞음 이상)', note: '카드마다 · 어려움 이하는 스탬프 없음', amount: '+1' },
      { kind: 'daily-words', label: '오늘의 단어 5개 완성', note: '하루 1회 · 전부 첫 시도 정답(✓)일 때만 스탬프 · XP는 ✓ +10, 도움(△) +2', amount: '+1' },
      { kind: 'daily-quest', label: '일일 퀘스트 보상 수령', note: '쉬움 +2 · 보통 +3 · 어려움 +5 (하루 3개)', amount: '+2~5' },
      { kind: 'weekly', label: '주간 목표 달성 보상', note: '활동 4일·복습 30개·전투 20회, 주 1회 수령', amount: `+${WEEKLY_REWARD.stamps}` },
      { kind: 'lesson', label: '레슨·일기·작문 완료', note: '경어 +2 · 애니/일기 +1 · 작문 +2 (전액 보상 상한 안에서)', amount: '+1~2' },
      { kind: 'field', label: '간판 퀴즈·영창·패링·보물상자', note: '전액 보상 하루 상한 안에서는 각각 +1', amount: '+1' },
      { kind: 'boss', label: '봉인 정화 · 던전 최종 보스 격파', note: '하루 첫 성공 전액 · 재격파는 스탬프 없음', amount: '+2 / +4' },
      { kind: 'quest', label: '의뢰(퀘스트) 완료', note: '기본 +2 · 메인 의뢰는 더 많이 · 같은 날 반복은 없음', amount: '+2~' },
      { kind: 'level', label: '레벨업 · 정화 단계 달성', note: `레벨업 +3 (5의 배수 +10) · 정화 단계 +${PURIFICATION_TIER_REWARD.stamps}`, amount: '+3~10' },
    ];
    const spend = [
      { kind: 'costume', label: '코스튬 구매', note: wardrobe.length
          ? `미보유 ${unowned.length}개 전부 ${unownedCost}개${cheapest ? ` · 가장 싼 미보유 ${cheapest.name} ${cheapest.stampCost}개` : ''} · ¥로도 구매 가능 (스탬프 1개 = ¥1,000)`
          : '¥로도 구매 가능해요 (스탬프 1개 = ¥1,000)',
        amount: cheapest ? `${cheapest.stampCost}~` : '완성' },
      ...(gearSink('stamp', stamps) ? [(() => { const gs = gearSink('stamp', stamps); return {
        kind: 'gear', label: '주인공 패션',
        note: gs.unowned
          ? `미보유 ${gs.unowned}개 전부 ${gs.unownedCost}개 · 가장 싼 미보유 ${gs.cheapest.name} ${gs.cheapest.cost}개 (Lv.${gs.cheapest.level}부터${gs.cheapestBuyable ? ' · 지금 구매 가능' : gs.cheapest.locked ? ' · 레벨 부족' : ` · ${gs.cheapest.short}개 부족`}) · 옷가게·무기 가게에서 구매`
          : '전부 보유했어요 · 착장 화면에서 착용',
        amount: gs.cheapest ? `${gs.cheapest.cost}~` : '완성',
      }; })()] : []),
      { kind: 'freeze', label: '스트릭 보호권', note: `하루 쉬어도 연속 학습 기록 유지 · 지금 ${Math.max(0, Math.floor(Number(profile.streakFreezes) || 0))}개 보유`, amount: `${STREAK_FREEZE_COST}` },
      { kind: 'offering', label: '언령 공물 봉헌', note: `정화 +${OFFERING.purified}로 교환 · ¥${OFFERING.yen.toLocaleString()}로도 가능`, amount: `${OFFERING.stamps}` },
    ];
    return {
      stamps, earn, spend,
      costumeTotal: wardrobe.length,
      costumeOwned: wardrobe.length - unowned.length,
      costumeUnowned: unowned.length,
      costumeUnownedCost: unownedCost,
      cheapestUnowned: cheapest ? { name: cheapest.name, stampCost: Number(cheapest.stampCost) || 0 } : null,
      freezeCost: STREAK_FREEZE_COST,
      freezes: Math.max(0, Math.floor(Number(profile.streakFreezes) || 0)),
      canAffordFreeze: stamps >= STREAK_FREEZE_COST,
      offering: { stamps: OFFERING.stamps, yen: OFFERING.yen, purified: OFFERING.purified },
      canAffordOffering: stamps >= OFFERING.stamps,
      gear: gearSink('stamp', stamps),
    };
  }

  // Cycle 148: yen-economy guide. Yen is the main currency and
  // its biggest sink (weapon tiers T2 2,500 / T3 12,000 / T5
  // 60,000) sits far above daily income, but nothing explained
  // either side: mob drops pay only 40% of the listed yen
  // (rpg-data BALANCE MOB_YEN_MULT), chests/breakables likewise,
  // material selling returns 35% of list price, and the death
  // fee scales with the balance. Read-only mirror of the
  // earn/sink constants; profile untouched, no slot claimed.
  const YEN_WEAPON_TIERS = [
    { tier: 2, yenCost: 2500 },
    { tier: 3, yenCost: 12000 },
    { tier: 5, yenCost: 60000 },
  ];
  function getYenGuide() {
    const yen = Math.max(0, Math.floor(Number(profile.yen) || 0));
    const wardrobe = (db && Array.isArray(db.wardrobe)) ? db.wardrobe : [];
    const owned = new Set((profile.wardrobe && profile.wardrobe.owned) || []);
    const unowned = wardrobe.filter((it) => !owned.has(it.id));
    const unownedYen = unowned.reduce((a, it) => a + (Number(it.yenCost) || 0), 0);
    const cheapest = unowned.length
      ? unowned.reduce((a, it) => ((Number(it.yenCost) || 0) < (Number(a.yenCost) || 0) ? it : a))
      : null;
    const nextTier = YEN_WEAPON_TIERS.find((w) => yen < w.yenCost) || null;
    const deathFee = Math.min(yen, Math.min(3000, 300 + Math.round(yen * 0.05)));
    const earn = [
      { kind: 'drop', label: '몬스터 처치 드롭', note: '표시 ¥의 40% 지급 · 코스튬 ¥ 보너스 적용 · 황금 몬스터 ×6 · 언령 폭풍 층 ×2 · 같은 날 반복 ×0.4, 상한 뒤 없음', amount: '기본×0.4' },
      { kind: 'chest', label: '미궁 보물상자 · 파괴 오브젝트', note: '상자 (¥1,800, 보스 상자 ¥4,500 + 층×¥250)의 40% · 같은 층 재방문 ×0.4, 상한 뒤 없음', amount: '¥720~' },
      { kind: 'field', label: '간판 퀴즈 · 패링 · 영창', note: '전액 보상 하루 상한 안에서 간판 ¥1,000 · 패링 ¥800 · 영창 ¥320~600 · 오답 뒤 완성/정답은 감쇠 +5 XP만', amount: '¥320~1,000' },
      { kind: 'boss', label: '봉인 정화 · 던전 최종 보스 · 아레나', note: '봉인 ¥2,000 · 보스 첫 격파 ¥6,000 (재격파 ¥2,400) · 아레나 1체 ¥192 하루 4체', amount: '¥192~6,000' },
      { kind: 'daily', label: '일일 퀘스트 · 주간 목표', note: `쉬움 ¥800~1,000 · 보통 ¥1,600~1,800 · 어려움 ¥2,800~3,200 · 주간 ¥${WEEKLY_REWARD.yen.toLocaleString()}`, amount: '¥800~3,200' },
      { kind: 'quest', label: '의뢰(퀘스트) 완료 · 정화 단계', note: `의뢰 기본 ¥800 · 정화 단계 달성 ¥${PURIFICATION_TIER_REWARD.yen.toLocaleString()}`, amount: '¥800~' },
      { kind: 'sell', label: '재료 판매', note: '가방에서 정가의 35%로 판매 · 제작·제련 사용처를 먼저 확인하세요', amount: '정가×0.35' },
    ];
    const spend = [
      { kind: 'weapon', label: '무기 제련 (대장간)', note: 'T2 ¥2,500 · T3 ¥12,000 · T5 ¥60,000 (재료 별도 · T4는 10F 격파 보상)', amount: nextTier ? `T${nextTier.tier} ¥${nextTier.yenCost.toLocaleString()}` : '전부 가능' },
      { kind: 'costume', label: '코스튬 구매', note: wardrobe.length
          ? `미보유 ${unowned.length}개 전부 ¥${unownedYen.toLocaleString()}${cheapest ? ` · 가장 싼 미보유 ${cheapest.name} ¥${(Number(cheapest.yenCost) || 0).toLocaleString()}` : ''} · 스탬프로도 구매 가능`
          : '스탬프로도 구매 가능해요',
        amount: cheapest ? `¥${(Number(cheapest.yenCost) || 0).toLocaleString()}~` : '완성' },
      ...(gearSink('yen', yen) ? [(() => { const gs = gearSink('yen', yen); return {
        kind: 'gear', label: '주인공 패션',
        note: gs.unowned
          ? `미보유 ${gs.unowned}개 전부 ¥${gs.unownedCost.toLocaleString()} · 가장 싼 미보유 ${gs.cheapest.name} ¥${gs.cheapest.cost.toLocaleString()} (Lv.${gs.cheapest.level}부터${gs.cheapestBuyable ? ' · 지금 구매 가능' : gs.cheapest.locked ? ' · 레벨 부족' : ` · ¥${gs.cheapest.short.toLocaleString()} 부족`}) · 옷가게·무기 가게에서 구매`
          : '전부 보유했어요 · 착장 화면에서 착용',
        amount: gs.cheapest ? `¥${gs.cheapest.cost.toLocaleString()}~` : '완성',
      }; })()] : []),
      { kind: 'shop', label: '약국 포션 · 라멘 · 자판기', note: '라멘 버프 식사 ¥2,500 · 자판기는 약국 정가의 약 40%로 그 자리에서 마셔요', amount: '¥2,500' },
      { kind: 'offering', label: '언령 공물 봉헌', note: `정화 +${OFFERING.purified}로 교환 · 스탬프 ${OFFERING.stamps}개로도 가능`, amount: `¥${OFFERING.yen.toLocaleString()}` },
      { kind: 'death', label: '사망 치료비', note: '¥300 + 보유 ¥의 5% (최대 ¥3,000) · 사망 퀴즈 정답 시 절반', amount: `¥${deathFee.toLocaleString()}` },
    ];
    return {
      yen, earn, spend,
      costumeTotal: wardrobe.length,
      costumeOwned: wardrobe.length - unowned.length,
      costumeUnowned: unowned.length,
      costumeUnownedYen: unownedYen,
      cheapestUnowned: cheapest ? { name: cheapest.name, yenCost: Number(cheapest.yenCost) || 0 } : null,
      nextWeaponTier: nextTier ? { tier: nextTier.tier, yenCost: nextTier.yenCost, short: nextTier.yenCost - yen } : null,
      offering: { stamps: OFFERING.stamps, yen: OFFERING.yen, purified: OFFERING.purified },
      canAffordOffering: yen >= OFFERING.yen,
      deathFee,
      gear: gearSink('yen', yen),
    };
  }

  // Cycle 150: XP-economy guide. The level guide (cycle 135)
  // shows thresholds and bonuses, but where XP actually comes
  // from lived only in awardReward call sites across engine,
  // game, quest-system, study-ui and daily-share: review cards
  // +8/+3, daily words +50, daily quests +15~55, lessons
  // +15~20, level test 25+score*3, field quizzes, mob kills,
  // boss/purge/chest and quest/stamp milestones. Read-only
  // mirror; profile untouched, no slot claimed. Today's daily
  // quest XP is read live so the routine estimate stays exact.
  function getXpGuide() {
    const xp = Math.max(0, Math.floor(Number(profile.xp) || 0));
    const level = calculateLevel(xp);
    const isMax = level >= MAX_LEVEL;
    const nextAt = isMax ? (LEVEL_THRESHOLDS[level - 1] || 0) : LEVEL_THRESHOLDS[level];
    const toNext = isMax ? 0 : Math.max(0, nextAt - xp);
    let dailyQuestXp = 0;
    try {
      const quests = getTodayQuests();
      if (Array.isArray(quests)) {
        dailyQuestXp = quests.reduce((a, q) => a + Math.max(0, Math.floor(Number(q && q.xpReward) || 0)), 0);
      }
    } catch (e) { dailyQuestXp = 0; }
    const routineXp = 50 + dailyQuestXp;
    const earn = [
      { kind: 'review', label: '복습 카드', note: '알맞음 이상 +8 · 어려움 이하 +3, 카드마다', amount: '+3~8' },
      { kind: 'daily-words', label: '오늘의 단어 5개 완성', note: '하루 1회 · ✓ 개당 +10, 도움(△) 개당 +2 · 스탬프는 전부 ✓일 때만', amount: '+10~50' },
      { kind: 'daily-quest', label: '일일 퀘스트 보상 수령', note: `쉬움 +15~20 · 보통 +30~35 · 어려움 +50~55 (오늘 3개 합계 +${dailyQuestXp})`, amount: '+15~55' },
      { kind: 'lesson', label: '레슨·일기·작문·도감 퀴즈', note: '경어 +20 · 애니 +18 · 일기 +15~20 · 작문 +15~25 (85점 이상 보너스) · 문법/관용구 도감 퀴즈 +10, 오답 뒤 재도전·짧은 작문·전액 상한 뒤에는 +5', amount: '+10~25' },
      { kind: 'level-test', label: '레벨 테스트(진단)', note: '40% 이상 25 + 점수×3 (최대 +55) · 40% 미만/재응시는 +5 · 전액 하루 1회', amount: '+5~55' },
      { kind: 'field', label: '간판 퀴즈 · 패링 · 영창', note: '간판 +15 · 패링 +20 · 영창 +10~15 (오답 뒤 정답/완성·전액 상한 뒤 간판/영창 +5 · 패링 +8)', amount: '+10~20' },
      { kind: 'hunt', label: '몬스터 처치 · 아레나', note: '일반 몬스터 +12~48 (같은 날 반복 감쇠) · 아레나 1체 +12, 연습 보상 +3', amount: '+12~48' },
      { kind: 'boss', label: '봉인 정화 · 던전 최종 보스 · 보물상자', note: '봉인 +35 · 보스 첫 격파 +60 (재격파 +24) · 미궁 상자 퀴즈 +25 (같은 층 재방문 감쇠)', amount: '+25~60' },
      { kind: 'quest', label: '의뢰(퀘스트) · 명소 도장', note: '의뢰 기본 +30 (메인 의뢰는 +40~350) · 명소 첫 수집 +15, 마일스톤 +40~180, 재방문 사진 +3', amount: '+30~' },
    ];
    return {
      xp, level, title: LEVEL_TITLES[level], maxLevel: MAX_LEVEL, isMax,
      nextAt, toNext, dailyQuestXp, routineXp,
      routineDays: (!isMax && routineXp > 0) ? Math.ceil(toNext / routineXp) : 0,
      earn,
    };
  }

  // Cycle 401: streak milestone celebration. Incrementing the
  // streak was silent (only freeze/repair toasted), so 7/30/100-day
  // milestones passed unnoticed. Dispatch once per increment; the
  // game-side plan decides which day counts are milestones.
  function dispatchStreakMilestone(freezeUsed) {
    if (typeof window === 'undefined' || !window.dispatchEvent) return;
    window.dispatchEvent(new CustomEvent('kotoba:streak-milestone', {
      detail: { days: profile.streakDays, freezeUsed: !!freezeUsed }
    }));
  }

  function evaluateStreakOnActivity() {
    const todayStr = studyDayStr(new Date());
    if (!profile.lastStudyDate) {
      profile.lastStudyDate = todayStr;
      profile.streakDays = 1;
      return { changed: true, freezeUsed: false, broken: false };
    }
    if (profile.lastStudyDate === todayStr) {
      return { changed: false, freezeUsed: false, broken: false };
    }
    const d1 = new Date(profile.lastStudyDate + 'T00:00:00Z');
    const d2 = new Date(todayStr + 'T00:00:00Z');
    const diffDays = Math.round((d2 - d1) / 86400000);
    profile.lastStudyDate = todayStr;

    if (diffDays <= 1) {
      profile.streakDays += 1;
      dispatchStreakMilestone(false);
      return { changed: true, freezeUsed: false, broken: false };
    }
    if (diffDays === 2 && profile.streakFreezes > 0) {
      profile.streakFreezes -= 1;
      profile.streakDays += 1;
      dispatchStreakMilestone(true);
      return { changed: true, freezeUsed: true, broken: false };
    }
    const prev = profile.streakDays;
    profile.streakDays = 1;
    if (prev >= 3) {
      profile.brokenStreak = { previousDays: prev, repairedCount: 0, needed: STREAK_REPAIR_NEEDED, brokenOn: todayStr };
      return { changed: true, freezeUsed: false, broken: true, previousDays: prev };
    }
    return { changed: true, freezeUsed: false, broken: false };
  }

  function getTodayQuests() {
    ensureDailyReset();
    const seed = dateToSeed(new Date());
    const rng = createSeededRng(seed);
    const levels = ['EASY', 'MEDIUM', 'HARD'];
    return levels.map((diff) => {
      // Cycle 33: guarantee the daily set mixes both halves of the
      // game — EASY is study, MEDIUM is combat, HARD is either — so
      // combat always has a daily goal and study always keeps one.
      const pool = QUEST_TEMPLATES.filter((q) => q.difficulty === diff
        && (diff === 'EASY' ? LEARNING_QUEST_TYPES.includes(q.type)
          : diff === 'MEDIUM' ? COMBAT_QUEST_TYPES.includes(q.type)
          : true));
      const tpl = pool[Math.floor(rng() * pool.length)];
      const id = `q-${seed}-${diff}-${tpl.type}`;
      const current = profile.daily.progress[tpl.type] || 0;
      const done = current >= tpl.requirement;
      const claimed = !!profile.daily.claimed[id];
      return { ...tpl, id, current: Math.min(current, tpl.requirement), done, claimed };
    });
  }

  function awardReward({ xp = 0, stamps = 0, yen = 0, purified = 0, questType = null }) {
    ensureDailyReset();
    markWeeklyActivity();
    // Cycle 33: the streak is a learning streak. Combat/claim rewards
    // used to evaluate it too, so a day of only fighting kept the
    // streak alive with zero study. Only learning quest types move it.
    const streakInfo = LEARNING_QUEST_TYPES.includes(questType)
      ? evaluateStreakOnActivity()
      : { changed: false, freezeUsed: false, broken: false };
    const oldLevel = profile.level;
    profile.xp += xp;
    profile.level = calculateLevel(profile.xp);
    profile.stamps += stamps;
    profile.yen += yen;
    // Cycle 38: purification overflow rolls into tiers; each tier-up
    // pays a small stamp/yen bonus (well below the offering sink).
    let purificationTierUp = 0;
    let bonusStamps = 0;
    let bonusYen = 0;
    if (purified > 0) {
      const beforeTotal = Math.max(0, Number.isFinite(profile.purifiedTotal) ? profile.purifiedTotal : (profile.purifiedPct || 0));
      const beforeTier = purificationTierOf(beforeTotal);
      profile.purifiedTotal = beforeTotal + purified;
      profile.purifiedPct = Math.min(100, profile.purifiedTotal);
      const afterTier = purificationTierOf(profile.purifiedTotal);
      if (afterTier > beforeTier) {
        purificationTierUp = afterTier;
        bonusStamps += PURIFICATION_TIER_REWARD.stamps * (afterTier - beforeTier);
        bonusYen += PURIFICATION_TIER_REWARD.yen * (afterTier - beforeTier);
      }
    }
    // Cycle 38: level-ups pay stamps (+3, +7 extra every 5th level)
    // so the prestige tail has a tangible reward, not just a banner.
    let levelUpStamps = 0;
    for (let lv = oldLevel + 1; lv <= profile.level; lv++) {
      levelUpStamps += 3 + (lv % 5 === 0 ? 7 : 0);
    }
    bonusStamps += levelUpStamps;
    profile.stamps += bonusStamps;
    profile.yen += bonusYen;

    if (COMBAT_QUEST_TYPES.includes(questType)) {
      // Route through the combat funnel (weekly leg + active day).
      // recordCombatProgress saves; the saveProfile below re-saves
      // with the reward fields applied, so nothing is lost.
      recordCombatProgress(questType, 1);
    } else if (questType && profile.daily.progress[questType] !== undefined) {
      profile.daily.progress[questType] += 1;
    }

    // Streak repair quest progress on REVIEW
    let streakRepaired = false;
    if (questType === 'REVIEW' && profile.brokenStreak) {
      profile.brokenStreak.repairedCount += 1;
      if (profile.brokenStreak.repairedCount >= profile.brokenStreak.needed) {
        profile.streakDays = profile.brokenStreak.previousDays + 1;
        profile.brokenStreak = null;
        streakRepaired = true;
      }
    }

    const leveledUp = profile.level > oldLevel;
    saveProfile();
    return {
      xp, stamps: stamps + bonusStamps, yen: yen + bonusYen,
      newLevel: profile.level,
      leveledUp,
      levelUpStamps,
      purificationTierUp,
      streakInfo,
      streakRepaired
    };
  }

  function claimQuestReward(questId) {
    const quests = getTodayQuests();
    const q = quests.find((item) => item.id === questId);
    if (!q || !q.done || q.claimed) return null;
    profile.daily.claimed[questId] = true;
    const res = awardReward({ xp: q.xpReward, stamps: q.rewardStamps, yen: q.yenReward, purified: 3 });
    return { quest: q, ...res };
  }

  // Cycle 36: claim every finished-but-unclaimed daily quest in one
  // tap from the today-plan checklist (title + phone home). Each
  // quest still goes through claimQuestReward, so rewards/cooldowns
  // are identical to claiming them one by one in the quest list.
  function claimClaimableQuests() {
    const claimable = getTodayQuests().filter((q) => q.done && !q.claimed);
    let stamps = 0, xp = 0, yen = 0, count = 0;
    for (const q of claimable) {
      const res = claimQuestReward(q.id);
      if (res) { count++; stamps += res.stamps || 0; xp += res.xp || 0; yen += res.yen || 0; }
    }
    return count ? { count, stamps, xp, yen } : null;
  }

  // --- NEXT LESSON (cycle 109) ---
  // Modal lessons (keigo 300 / diaries 300 / anime 32) had no
  // discovery loop: the guided CTA fallback always sent players to
  // the keigo list (even at 300/300), the today plan had no lesson
  // leg, and diaries were reachable only from the learn-tab list.
  // Pick the lesson type with the lowest completion ratio (diary
  // first on ties — it has no world entry point), then its first
  // incomplete item by level. Returns null until data is loaded or
  // when every modal lesson is complete.
  function getNextLesson() {
    const types = [
      { kind: 'diary', label: '일기', items: db.diaries || [],
        doneIds: (profile.completed && profile.completed.diaries) || [],
        levelOf: (d) => Number(d.numLevel) || 0,
        titleOf: (d) => `${d.title} (${d.titleKo})` },
      { kind: 'keigo', label: '경어 레슨', items: db.keigo || [],
        doneIds: (profile.completed && profile.completed.keigo) || [],
        levelOf: (l) => Number(l.level) || 0,
        titleOf: (l) => l.title },
      { kind: 'anime', label: '애니 명대사', items: db.animeQuotes || [],
        doneIds: (profile.completed && profile.completed.quotes) || [],
        levelOf: () => 0,
        titleOf: (a) => a.quoteJa }
    ];
    let best = null;
    for (const t of types) {
      if (!t.items.length) continue;
      const doneSet = new Set(t.doneIds);
      const done = t.items.filter((i) => doneSet.has(i.id)).length;
      const open = t.items
        .map((item, idx) => ({ item, idx }))
        .filter(({ item }) => !doneSet.has(item.id))
        .sort((a, b) => (t.levelOf(a.item) - t.levelOf(b.item)) || (a.idx - b.idx));
      if (!open.length) continue;
      const ratio = done / t.items.length;
      if (!best || ratio < best.ratio) {
        best = {
          kind: t.kind, label: t.label, id: open[0].item.id,
          title: t.titleOf(open[0].item),
          done, total: t.items.length, ratio
        };
      }
    }
    return best;
  }
  function lessonProgress() {
    const total = (db.diaries || []).length + (db.keigo || []).length
      + (db.animeQuotes || []).length;
    if (!total) return null;
    const doneOf = (items, ids) => {
      const set = new Set(ids || []);
      return (items || []).filter((i) => set.has(i.id)).length;
    };
    const c = profile.completed || {};
    const done = doneOf(db.diaries, c.diaries) + doneOf(db.keigo, c.keigo)
      + doneOf(db.animeQuotes, c.quotes);
    return { done, total };
  }

  // --- TODAY PLAN (cycle 36) ---
  // One checklist for "what do I do today", shared by the title
  // panel, the phone home tab and the phone badge. Before this the
  // pieces were scattered: daily words + weekly goal on the title,
  // daily quests + guided CTA in the phone, weekly claim only inside
  // the review tab, and claimable rewards invisible until you opened
  // the right screen. Daily items (review session, daily words,
  // daily quests, level test for new players, streak repair) count
  // toward doneCount/allDone; the weekly goal is shown as its own
  // row but never blocks "today complete" — it is a Mon-Sun promise,
  // not a daily cliff. Getters never save (render paths call this).
  const DAILY_WORDS_KEY = 'kotoba_daily_words_v1';
  const DAILY_WORDS_TOTAL = 5;
  function readDailyWordsProgress(now) {
    try {
      const raw = localStorage.getItem(DAILY_WORDS_KEY);
      if (!raw) return { answered: 0, total: DAILY_WORDS_TOTAL };
      const p = JSON.parse(raw);
      if (!p || p.date !== toDateStr(now || new Date()) || !Array.isArray(p.results)) {
        return { answered: 0, total: DAILY_WORDS_TOTAL };
      }
      return {
        answered: Math.min(DAILY_WORDS_TOTAL, p.results.length),
        total: DAILY_WORDS_TOTAL
      };
    } catch (e) {
      return { answered: 0, total: DAILY_WORDS_TOTAL };
    }
  }
  function getTodayPlan(opts) {
    const o = opts || {};
    const summary = getReturnSummary(o.now);
    const weekly = summary.weekly;
    const quests = getTodayQuests();
    const dailyWords = o.dailyWords
      ? {
          answered: clamp(Math.floor(Number(o.dailyWords.answered) || 0), 0,
            Math.max(1, Math.floor(Number(o.dailyWords.total) || DAILY_WORDS_TOTAL))),
          total: Math.max(1, Math.floor(Number(o.dailyWords.total) || DAILY_WORDS_TOTAL))
        }
      : readDailyWordsProgress(o.now);
    const deckCount = Object.keys(profile.fsrsDeck || {}).length;
    const claimableQuests = quests.filter((q) => q.done && !q.claimed);
    const claimedQuests = quests.filter((q) => q.claimed).length;
    const questProgress = quests.reduce((a, q) => a + q.current, 0);
    const questRequirement = quests.reduce((a, q) => a + q.requirement, 0);
    const items = [];

    if (profile.brokenStreak) {
      items.push({
        kind: 'repair', icon: 'flame', action: 'review', daily: true,
        label: `스트릭 복구 · 복습 ${profile.brokenStreak.repairedCount}/${profile.brokenStreak.needed}개`,
        detail: `${profile.brokenStreak.previousDays}일 기록이 돌아와요`,
        state: 'todo',
        progress: profile.brokenStreak.repairedCount,
        target: profile.brokenStreak.needed
      });
    }
    if (deckCount > 0 || summary.dueCount > 0) {
      items.push({
        kind: 'review', icon: 'repeat', action: 'review', daily: true,
        label: summary.dueCount > 0
          ? `오늘의 복습 세션 ${summary.sessionCount}개`
          : '오늘의 복습 완료',
        detail: summary.dueCount > summary.sessionCount
          ? `쌓인 복습 ${summary.dueCount}개 중 오늘은 ${summary.sessionCount}개만`
          : summary.dueCount > 0 ? '잊기 전에 복습해요' : '예정된 복습이 없어요',
        state: summary.dueCount > 0 ? 'todo' : 'done',
        progress: summary.dueCount > 0 ? 0 : summary.sessionCount,
        target: Math.max(1, summary.sessionCount)
      });
    }
    items.push({
      kind: 'daily-words', icon: 'star', action: 'daily-words', daily: true,
      label: `오늘의 단어 ${dailyWords.answered}/${dailyWords.total}개`,
      detail: dailyWords.answered >= dailyWords.total
        ? '내일 자정(KST)에 새 단어가 와요' : '전원 같은 단어 5개 · 약 3분',
      state: dailyWords.answered >= dailyWords.total ? 'done' : 'todo',
      progress: dailyWords.answered, target: dailyWords.total
    });
    if (!profile.levelTestResult) {
      items.push({
        kind: 'level-test', icon: 'bolt', action: 'level-test', daily: true,
        label: '1분 일본어 레벨 테스트',
        detail: '내 실력에 맞게 시부야 난이도를 맞춰요',
        state: 'todo', progress: 0, target: 1
      });
    }
    items.push({
      kind: 'quests', icon: 'list', action: 'quests', daily: true,
      label: `일일 퀘스트 ${claimedQuests}/${quests.length}개 수령`,
      detail: claimableQuests.length
        ? `보상 ${claimableQuests.length}개가 기다리고 있어요`
        : `진행 ${questProgress}/${questRequirement}`,
      state: claimedQuests >= quests.length ? 'done'
        : claimableQuests.length ? 'claimable' : 'todo',
      progress: claimedQuests, target: quests.length,
      claimableCount: claimableQuests.length
    });
    const beginner = getBeginnerTrack();
    if (beginner.total > 0) {
      items.push({
        kind: 'beginner', icon: 'book', action: 'learn-basics', daily: false,
        label: beginner.complete
          ? `입문 기초 완료 ${beginner.collected}/${beginner.total}개`
          : `입문 기초 ${beginner.collected}/${beginner.total}개 · ${beginner.stage}/${beginner.stageTotal}단계`,
        detail: beginner.complete
          ? '인사부터 방향·핵심 동사까지 수집했어요'
          : `${beginner.nextTopicLabel} · 다음 ${beginner.nextWords.map((w) => w.word).join(' · ')}`,
        state: beginner.complete ? 'done' : 'todo',
        progress: beginner.collected, target: beginner.total
      });
    }
    // Cycle 109: modal lessons join the checklist as a non-daily
    // leg (like beginner/weekly) so the next specific lesson is one
    // tap away instead of list-only discovery.
    const nextLesson = getNextLesson();
    const lessons = lessonProgress();
    if (lessons) {
      items.push({
        kind: 'lesson', icon: 'book', action: 'next-lesson', daily: false,
        label: nextLesson
          ? `다음 레슨 · ${nextLesson.label} ${nextLesson.done}/${nextLesson.total}`
          : `레슨 전체 완료 ${lessons.done}/${lessons.total}`,
        detail: nextLesson ? nextLesson.title : '경어·일기·애니 레슨을 모두 마쳤어요',
        state: nextLesson ? 'todo' : 'done',
        progress: lessons.done, target: lessons.total,
        lessonKind: nextLesson ? nextLesson.kind : null,
        lessonId: nextLesson ? nextLesson.id : null
      });
    }
    const weeklyLegs = [
      { label: '활동일', cur: weekly.activeCount, target: weekly.activeTarget, unit: '일' },
      { label: '복습', cur: weekly.reviews, target: weekly.reviewTarget, unit: '개' },
      { label: '전투·탐험', cur: weekly.combat, target: weekly.combatTarget, unit: '회' }
    ];
    items.push({
      kind: 'weekly', icon: 'target', action: 'weekly', daily: false,
      label: weekly.claimed ? '이번 주 목표 완료'
        : weekly.claimable ? '주간 목표 달성! 보상 받기'
        : `이번 주 목표 · ${weekly.daysLeft}일 남음`,
      detail: weeklyLegs.map((l) => `${l.label} ${Math.min(l.cur, l.target)}/${l.target}${l.unit}`).join(' · '),
      state: weekly.claimed ? 'done' : weekly.claimable ? 'claimable' : 'todo',
      progress: weeklyLegs.filter((l) => l.cur >= l.target).length,
      target: weeklyLegs.length,
      claimableCount: weekly.claimable ? 1 : 0
    });

    const dailyItems = items.filter((i) => i.daily);
    const doneCount = dailyItems.filter((i) => i.state === 'done').length;
    const claimableCount = claimableQuests.length + (weekly.claimable ? 1 : 0);
    // Rough remaining-time framing (bounded session, not a promise):
    // review ~0.4min/card, daily word ~0.6min, each unfinished quest
    // ~2min, level test 1min. Claimable rows cost one tap.
    let est = 0;
    if (summary.dueCount > 0) est += summary.sessionCount * 0.4;
    est += Math.max(0, dailyWords.total - dailyWords.answered) * 0.6;
    est += quests.filter((q) => !q.done).length * 2;
    if (!profile.levelTestResult) est += 1;
    const estMinutes = est > 0 ? Math.max(1, Math.round(est)) : 0;

    // Next action: one-tap claims first, then the learning core
    // (repair/review), then today's shared words, then the rest.
    let next = null;
    const byKind = (k) => items.find((i) => i.kind === k);
    if (claimableCount > 0) {
      next = {
        kind: 'claim', action: 'claim',
        label: `보상 ${claimableCount}개 받기`,
        detail: '완료한 목표의 보상이 기다리고 있어요'
      };
    } else if (byKind('repair')) {
      next = { kind: 'repair', action: 'review', label: byKind('repair').label, detail: byKind('repair').detail };
    } else if (byKind('review') && byKind('review').state === 'todo') {
      next = { kind: 'review', action: 'review', label: byKind('review').label, detail: byKind('review').detail };
    } else if (byKind('daily-words').state === 'todo') {
      next = { kind: 'daily-words', action: 'daily-words', label: byKind('daily-words').label, detail: byKind('daily-words').detail };
    } else if (byKind('beginner') && byKind('beginner').state === 'todo'
      && (!profile.levelTestResult || deckCount <= beginner.total)) {
      next = {
        kind: 'beginner', action: 'learn-basics',
        label: byKind('beginner').label, detail: byKind('beginner').detail
      };
    } else if (byKind('level-test')) {
      next = { kind: 'level-test', action: 'level-test', label: byKind('level-test').label, detail: byKind('level-test').detail };
    } else if (byKind('quests').state === 'todo') {
      const open = quests.find((q) => !q.done);
      next = {
        kind: 'quests', action: 'quests',
        label: open ? `일일 퀘스트 · ${open.title}` : byKind('quests').label,
        detail: open ? `${open.description} (${open.current}/${open.requirement})` : byKind('quests').detail
      };
    } else if (byKind('lesson') && byKind('lesson').state === 'todo') {
      next = { kind: 'lesson', action: 'next-lesson', label: byKind('lesson').label, detail: byKind('lesson').detail };
    } else if (byKind('weekly').state === 'todo') {
      next = { kind: 'weekly', action: 'explore', label: '시부야 탐험으로 주간 목표 채우기', detail: byKind('weekly').detail };
    } else {
      next = { kind: 'explore', action: 'explore', label: '오늘 할 일 완료! 자유 탐험', detail: '내일 새 오늘의 단어와 퀘스트가 와요' };
    }

    return {
      items, dailyItems, doneCount, totalCount: dailyItems.length,
      allDone: doneCount >= dailyItems.length,
      claimableCount, claimableQuests, weekly, quests, dailyWords, beginner,
      dueCount: summary.dueCount, sessionCount: summary.sessionCount,
      nextLesson,
      estMinutes, next, summary
    };
  }

  // Cycle 543: important alerts only. The note badge counted the
  // whole due-review session, so it sat at "9+" forever and trained
  // the player to ignore it. Only time-sensitive, one-tap items
  // count now: claimable rewards and a pending streak repair.
  // Collection progress (deck, beginner words, lessons) and the
  // review backlog never raise the badge.
  function getImportantAlertCount() {
    const plan = getTodayPlan();
    // Cycle 553: a quest ready to report is exactly the kind of
    // one-tap, time-sensitive item the badge is for.
    const readyQuests = (typeof window !== 'undefined' && window.KotobaRpg
      && window.KotobaRpg.getActiveQuests)
      ? window.KotobaRpg.getActiveQuests().filter((q) => q.ready).length : 0;
    return plan.claimableCount + (profile.brokenStreak ? 1 : 0) + readyQuests;
  }

  // --- PET BOND (cycle 16) ---
  // Level is derived from pts, never stored, so thresholds can be tuned
  // without a save migration. Lv1..6 at [0,30,80,150,250,400].
  const PET_BOND_THRESHOLDS = [0, 30, 80, 150, 250, 400];
  const PET_BOND_TALK_DAILY_MAX = 3;
  function petBondLevel(pts) {
    const p = typeof pts === 'number' && Number.isFinite(pts) && pts > 0 ? pts : 0;
    let lv = 1;
    for (let i = 1; i < PET_BOND_THRESHOLDS.length; i++) {
      if (p >= PET_BOND_THRESHOLDS[i]) lv = i + 1;
      else break;
    }
    return lv;
  }
  function ensurePetBond() {
    if (!isPlainObject(profile.petBond)) profile.petBond = sanitizePetBond(null);
    for (const id of PET_BREED_IDS) {
      if (!isPlainObject(profile.petBond[id])) profile.petBond[id] = { pts: 0, feeds: 0, talks: 0 };
    }
    if (!isPlainObject(profile.petBond.daily)) profile.petBond.daily = { dateStr: '', talkPts: 0 };
    return profile.petBond;
  }
  function getPetBond(breedId) {
    const bond = ensurePetBond();
    const id = PET_BREED_IDS.includes(breedId) ? breedId : (profile.activeCharacter || 'shiba');
    const b = bond[id] || { pts: 0, feeds: 0, talks: 0 };
    const level = petBondLevel(b.pts);
    const nextAt = level < PET_BOND_THRESHOLDS.length ? PET_BOND_THRESHOLDS[level] : null;
    return {
      breed: id, pts: b.pts, feeds: b.feeds, talks: b.talks, level,
      nextAt, toNext: nextAt === null ? 0 : nextAt - b.pts,
      title: level >= 6 ? '언령 파트너' : null
    };
  }
  // Cycle 132: pet-bond guide read model. The mascot tab showed only
  // Lv/pts/to-next; the seven gain paths, today's talk quota and the
  // level benefits (damage/cadence/skill/title, mirrored from
  // pet-system) were invisible. Reads daily without resetting it.
  function getPetBondGuide(breedId) {
    const b = getPetBond(breedId);
    const bond = ensurePetBond();
    const today = toDateStr(new Date());
    const talkUsed = bond.daily && bond.daily.dateStr === today
      ? Math.min(PET_BOND_TALK_DAILY_MAX, Math.max(0, bond.daily.talkPts || 0)) : 0;
    const dmgPct = (lv) => (lv - 1) * 8;
    return {
      ...b,
      talkUsed, talkMax: PET_BOND_TALK_DAILY_MAX,
      talkLeft: PET_BOND_TALK_DAILY_MAX - talkUsed,
      thresholds: PET_BOND_THRESHOLDS.slice(),
      gains: [
        { kind: 'feed', label: '간식 급여', pts: 3, note: '간식 아이템 1개 소모 · 펫 공격력 +30% 90초' },
        { kind: 'talk', label: '학습 대화', pts: 1, note: `하루 최대 ${PET_BOND_TALK_DAILY_MAX}pt · 오늘 ${PET_BOND_TALK_DAILY_MAX - talkUsed}pt 남음` },
        { kind: 'review', label: '복습 세션 완료', pts: 5, note: '세션당 1회' },
        { kind: 'combat', label: '전투 회상 정답', pts: 1, note: '복습 예정 단어 정답마다' },
        { kind: 'quest', label: '퀘스트 완료', pts: 5, note: '메인 +10pt · 같은 날 반복 감쇠 시 없음' },
        { kind: 'stamp', label: '명소 도장 첫 수집', pts: 2, note: '재방문은 없음' },
      ],
      benefits: [
        { level: 2, label: `펫 공격력 +${dmgPct(2)}%`, active: b.level >= 2 },
        { level: 3, label: `펫 공격력 +${dmgPct(3)}% · 자동 공격 주기 단축`, active: b.level >= 3 },
        { level: 4, label: `펫 공격력 +${dmgPct(4)}% · 품종 스킬 효과 +50%`, active: b.level >= 4 },
        { level: 5, label: `펫 공격력 +${dmgPct(5)}%`, active: b.level >= 5 },
        { level: 6, label: `펫 공격력 +${dmgPct(6)}% · ★ 스킬 · 언령 파트너 칭호`, active: b.level >= 6 },
      ],
    };
  }
  // Cycle 140: pet breed skill guide read model. Breed cards showed
  // only a cosmetic description and bond level, while each breed's
  // skill (damage multiplier, stun, heal, bonus yen), the damage
  // formula, auto-attack cadence/range and the command cooldown all
  // lived in pet-system. Mirrors BREED_SKILLS/computePetDamage/update
  // there (validate-content drift guard); estimates use the current
  // computed ATK when the RPG module is loaded and exclude the feed
  // buff. Read-only: never mutates the profile.
  const PET_BREED_SKILLS = {
    shiba: { nameJa: '言霊突進', nameKo: '언령 돌진', dmgMult: 1.4, stunSec: 0.6, healHp: 0, bonusYen: 0 },
    poodle: { nameJa: 'ラッキースター', nameKo: '럭키 스타 볼트', dmgMult: 1.25, stunSec: 0.4, healHp: 0, bonusYen: 48 },
    beagle: { nameJa: '追跡ブレイク', nameKo: '추적 브레이크', dmgMult: 1.3, stunSec: 1.5, healHp: 0, bonusYen: 0 },
    pomeranian: { nameJa: 'ふわふわヒール', nameKo: '솜사탕 힐 버스트', dmgMult: 1.15, stunSec: 0.5, healHp: 18, bonusYen: 0 },
  };
  function getPetSkillGuide(opts) {
    let atk = Number(opts && opts.atk);
    if (!(atk > 0)) {
      try {
        const stats = window.KotobaRpg && window.KotobaRpg.getComputedStats
          ? window.KotobaRpg.getComputedStats() : null;
        atk = stats && Number(stats.atk) > 0 ? Number(stats.atk) : 20;
      } catch (e) { atk = 20; }
    }
    const activeBreed = PET_BREED_IDS.includes(profile.activeCharacter)
      ? profile.activeCharacter : 'shiba';
    const rows = CHARACTERS.map((c) => {
      const skill = PET_BREED_SKILLS[c.id];
      const bond = getPetBond(c.id);
      const lv = bond.level;
      const fx = lv >= 4 ? 1.5 : 1;
      const bondMult = 1 + (lv - 1) * 0.08;
      const dmg = (isSpecial) => Math.round(
        Math.max(10, atk * (isSpecial ? 1.15 : 0.62)) * skill.dmgMult * bondMult);
      return {
        breed: c.id, name: c.name, active: c.id === activeBreed,
        bondLevel: lv, bondPts: bond.pts,
        skillJa: (lv >= 6 ? '★' : '') + skill.nameJa,
        skillKo: (lv >= 6 ? '★' : '') + skill.nameKo,
        dmgMult: skill.dmgMult,
        autoDmg: dmg(false), commandDmg: dmg(true),
        stunSec: +(skill.stunSec * fx).toFixed(2),
        healHp: Math.round(skill.healHp * fx),
        bonusYen: Math.round(skill.bonusYen * fx),
        autoIntervalSec: lv >= 3 ? 3.4 : 3.9,
        feedIntervalSec: lv >= 3 ? 2.6 : 3.0,
      };
    });
    return {
      atk, activeBreed, rows,
      commandCdSec: 4.2, commandRange: 19, autoRange: 13.5,
      feedBuffPct: 30, feedBuffSec: 90,
    };
  }
  // Single entry point for every bond gain so caps live in one place:
  // study-talk is capped per day; feed/quest/stamp/review/combat gains
  // are bounded by their own costs (snack item, one-time quest, first
  // stamp, due-only recall) at the call sites.
  function addPetBond(amount, opts) {
    const kind = (opts && opts.kind) || 'misc';
    const bond = ensurePetBond();
    const id = PET_BREED_IDS.includes(opts && opts.breed) ? opts.breed : (profile.activeCharacter || 'shiba');
    const b = bond[id];
    let gain = Math.max(0, Math.floor(Number(amount) || 0));
    let capped = false;
    if (kind === 'talk') {
      const today = toDateStr(new Date());
      if (bond.daily.dateStr !== today) bond.daily = { dateStr: today, talkPts: 0 };
      const room = Math.max(0, PET_BOND_TALK_DAILY_MAX - (bond.daily.talkPts || 0));
      if (gain > room) { gain = room; capped = true; }
      bond.daily.talkPts += gain;
      b.talks += 1;
    }
    if (kind === 'feed') b.feeds += 1;
    const before = petBondLevel(b.pts);
    b.pts += gain;
    const after = petBondLevel(b.pts);
    saveProfile();
    const result = {
      breed: id, gained: gain, capped, pts: b.pts,
      level: after, leveledUp: after > before, kind
    };
    try {
      window.dispatchEvent(new CustomEvent('kotoba:pet-bond', { detail: result }));
    } catch (e) { /* celebration is cosmetic */ }
    return result;
  }

  // --- CODEX DISCOVERY (cycle 9: unseen -> seen -> collected) ---
  // "Seen" = met in game (dialogue vocab, quiz prompt, word of the day)
  // without collecting. The codex shows word+reading for seen words but
  // keeps meaning/example/TTS locked until collected into the FSRS deck.
  // Cycle 65: seen marks are identity keys when the caller knows
  // the variant (entry object); a bare headword string keeps the
  // legacy headword key. Legacy headword marks stay as a fallback
  // for every variant, and a headword query matches any variant's
  // identity mark.
  function markSeenWords(entries) {
    if (!entries) return 0;
    const list = Array.isArray(entries) ? entries : [entries];
    if (!profile.seenWords || typeof profile.seenWords !== 'object') profile.seenWords = {};
    let added = 0;
    for (const e of list) {
      const key = (typeof e === 'string' ? String(e).trim() : deckKeyForEntry(e)) || '';
      if (!key || profile.seenWords[key]) continue;
      profile.seenWords[key] = Date.now();
      added++;
    }
    if (added) saveProfile();
    return added;
  }

  function getSeenWordCount() {
    return Object.keys(profile.seenWords || {}).length;
  }

  function isSeenWord(wordOrEntry) {
    const seen = profile.seenWords || {};
    if (wordOrEntry && typeof wordOrEntry === 'object') {
      const key = deckKeyForEntry(wordOrEntry);
      if (key && seen[key]) return true;
      // Legacy headword mark covers every variant (pre-cycle-65).
      return !!seen[String(wordOrEntry.word || '').trim()];
    }
    const key = String(wordOrEntry || '').trim();
    if (!key) return false;
    if (seen[key]) return true;
    if (isCardKey(key)) {
      const parsed = parseCardKey(key);
      return !!(parsed && seen[parsed.word]);
    }
    return Object.keys(seen).some((k) => {
      const parsed = parseCardKey(k);
      return parsed && parsed.word === key;
    });
  }

  // Entry object: exact-variant state. Headword string: any variant.
  function codexState(wordOrEntry) {
    if (wordOrEntry && typeof wordOrEntry === 'object') {
      if (cardForEntry(wordOrEntry)) return 'collected';
      if (isSeenWord(wordOrEntry)) return 'seen';
      return 'unseen';
    }
    const key = String(wordOrEntry || '').trim();
    if (!key) return 'unseen';
    if (isCardKey(key)) {
      if (profile.fsrsDeck[key]) return 'collected';
      return isSeenWord(key) ? 'seen' : 'unseen';
    }
    if (anyCardForWord(key)) return 'collected';
    if (isSeenWord(key)) return 'seen';
    return 'unseen';
  }
  // Cycle 92: codexState for batch callers holding a deck index
  // (learn-tab counts over all 852 vocab entries).
  function codexStateWithDeckIndex(entry, byWord) {
    if (entry && typeof entry === 'object') {
      if (cardForEntryWithDeckIndex(entry, byWord)) return 'collected';
      if (isSeenWord(entry)) return 'seen';
      return 'unseen';
    }
    return codexState(entry);
  }

  // Codex search must not become an answer oracle: matching by meaning
  // only counts for collected words (or the explicit study reveal mode).
  // Word/reading matches are fine at any stage — the player typed them —
  // and the card still renders at its own stage (silhouette/seen).
  function matchesCodexSearch(entry, query, revealAll) {
    const q = String(query || '').trim().toLowerCase();
    if (!q) return true;
    if (!entry) return false;
    if ((entry.word || '').toLowerCase().includes(q)) return true;
    if ((entry.reading || '').toLowerCase().includes(q)) return true;
    if ((entry.meaning || '').toLowerCase().includes(q)) {
      return !!revealAll || codexState(entry) === 'collected';
    }
    return false;
  }

  // --- REGULAR-CUSTOMER STAMPS (cycle 19) ---
  // Using a shop's board/display/seat counts once per kind per KST day,
  // so variety across visits — not tap farming — builds the stamp card.
  // Levels at 3/6/10 counted uses; level-up pays a small one-time yen
  // reward via awardReward (defined below, hoisted function).
  const REGULAR_THRESHOLDS = [3, 6, 10];
  function regularLevel(total) {
    let lv = 0;
    for (const t of REGULAR_THRESHOLDS) if (total >= t) lv++;
    return lv;
  }
  function getShopRegular(shopId) {
    if (!isPlainObject(profile.shopRegular)) profile.shopRegular = {};
    const r = isPlainObject(profile.shopRegular[shopId])
      ? profile.shopRegular[shopId]
      : { board: 0, display: 0, seat: 0, lastDay: {}, rewardedLevel: 0, menuRewarded: false };
    const total = (r.board || 0) + (r.display || 0) + (r.seat || 0);
    return { ...r, total, level: regularLevel(total), thresholds: REGULAR_THRESHOLDS.slice() };
  }
  function touchShopProp(shopId, kind) {
    if (!shopId || !['board', 'display', 'seat'].includes(kind)) return null;
    if (!isPlainObject(profile.shopRegular)) profile.shopRegular = {};
    if (!isPlainObject(profile.shopRegular[shopId])) {
      profile.shopRegular[shopId] = { board: 0, display: 0, seat: 0, lastDay: {}, rewardedLevel: 0, menuRewarded: false };
    }
    const r = profile.shopRegular[shopId];
    if (!isPlainObject(r.lastDay)) r.lastDay = {};
    const today = toDateStr(new Date());
    const counted = r.lastDay[kind] !== today;
    let leveledUp = false;
    let rewardYen = 0;
    if (counted) {
      r.lastDay[kind] = today;
      r[kind] = (r[kind] || 0) + 1;
      const total = (r.board || 0) + (r.display || 0) + (r.seat || 0);
      const lv = regularLevel(total);
      if (lv > (r.rewardedLevel || 0)) {
        r.rewardedLevel = lv;
        leveledUp = true;
        rewardYen = lv * 300;
      }
      saveProfile();
      if (rewardYen) awardReward({ yen: rewardYen, xp: lv * 5 });
      // Cycle 20: regular-stamp use also feeds the representative's
      // affinity (same once-per-kind-per-day cap, so no new farming).
      addNpcAffinity(shopId, 1);
    }
    return { ...getShopRegular(shopId), counted, leveledUp, rewardYen };
  }
  // Cycle 703: village shops share one category menu board
  // (clothing/items/ramen, interior-system VILLAGE_SHOP_MENUS), so
  // the per-shop claim paid the same menu up to 10 times (once per
  // ramen shop) with no new learning, and filled the menu
  // achievement from duplicates alone. Shared menus now claim
  // once per category under a synthetic entry; legacy per-shop
  // village claims count as that category's claim. Own-menu
  // Shibuya shops (interior SHOP_MENUS keys) keep per-shop claims.
  const OWN_MENU_SHOP_IDS = ['shop_ramen', 'shop_109', 'shop_seibu',
    'shop_bic', 'shop_pharmacy', 'shop_bank', 'shop_cinema',
    'shop_salon', 'shop_hotel', 'shop_ryokan', 'shop_clinic',
    'shop_hikarie', 'shop_markcity', 'shop_station', 'shop_dojo'];
  function menuRewardClaimed(shopId, sharedCategory) {
    if (!isPlainObject(profile.shopRegular)) return false;
    if (!sharedCategory) {
      const own = profile.shopRegular[shopId];
      return !!(isPlainObject(own) && own.menuRewarded);
    }
    const shared = profile.shopRegular['shared-menu:' + sharedCategory];
    if (isPlainObject(shared) && shared.menuRewarded) return true;
    return Object.entries(profile.shopRegular).some(([id, entry]) =>
      isPlainObject(entry) && entry.menuRewarded
      && !OWN_MENU_SHOP_IDS.includes(id) && id !== 'street_vending'
      && !id.startsWith('shared-menu:')
      && (SHOP_CATEGORY_MAP[id] || []).includes(sharedCategory));
  }
  // Menu completion reward: once per shop (once per category for
  // shared village menus), when all slots collected (cycle 182).
  function claimMenuCompletion(shopId, sharedCategory) {
    if (!shopId) return false;
    if (menuRewardClaimed(shopId, sharedCategory)) return false;
    if (!isPlainObject(profile.shopRegular)) profile.shopRegular = {};
    const claimId = sharedCategory ? 'shared-menu:' + sharedCategory : shopId;
    if (!isPlainObject(profile.shopRegular[claimId])) {
      profile.shopRegular[claimId] = { board: 0, display: 0, seat: 0, lastDay: {}, rewardedLevel: 0, menuRewarded: false };
    }
    const r = profile.shopRegular[claimId];
    if (r.menuRewarded) return false;
    r.menuRewarded = true;
    saveProfile();
    awardReward({ yen: 500, xp: 10 });
    addNpcAffinity(shopId, 5); // cycle 20: menu mastery impresses the rep
    // Cycle 402: one event from the single claim path so the menu
    // completion celebration cannot drift per caller. Count is the
    // number of shops whose menu reward has been claimed (max 15).
    try {
      const completed = Object.values(profile.shopRegular)
        .filter((entry) => isPlainObject(entry) && entry.menuRewarded).length;
      window.dispatchEvent(new CustomEvent('kotoba:menu-complete', {
        detail: { shopId, completed }
      }));
    } catch (err) { /* celebration is cosmetic */ }
    return true;
  }
  // Cycle 479: the eight street-vending words are a collectible set
  // like a shop menu, but finishing it paid nothing and celebrated
  // nothing. Claim once (reusing the street_vending regular entry,
  // which already sanitizes) with the same one-time reward as a
  // menu completion; the caller passes the collected/total counts
  // it measured so a partial set can never claim.
  function claimVendingWordCompletion(collected, total) {
    const got = Math.floor(Number(collected) || 0);
    const all = Math.floor(Number(total) || 0);
    if (all <= 0 || got < all) return false;
    if (!isPlainObject(profile.shopRegular)) profile.shopRegular = {};
    if (!isPlainObject(profile.shopRegular.street_vending)) {
      profile.shopRegular.street_vending = { board: 0, display: 0, seat: 0, lastDay: {}, rewardedLevel: 0, menuRewarded: false };
    }
    const r = profile.shopRegular.street_vending;
    if (r.menuRewarded) return false;
    r.menuRewarded = true;
    saveProfile();
    awardReward({ yen: 500, xp: 10 });
    try {
      window.dispatchEvent(new CustomEvent('kotoba:vending-words-complete', {
        detail: { collected: got, total: all }
      }));
    } catch (err) { /* celebration is cosmetic */ }
    return true;
  }

  // --- NPC AFFINITY (cycle 20) ---
  // One representative per shop; talk (once/day/shop), regular-stamp
  // prop use, menu completion and quest completion all feed the same
  // pts axis. Levels pay a one-time yen/xp reward; benefits (talk heal
  // strength, quest yen bonus) are read by game/quest code.
  const AFFINITY_THRESHOLDS = [5, 15, 30, 50];
  const AFFINITY_TITLES = ['처음 보는 사이', '아는 사이', '단골 친구', '믿음직한 동료', '시부야 가족'];
  function affinityLevel(pts) {
    let lv = 0;
    for (const t of AFFINITY_THRESHOLDS) if (pts >= t) lv++;
    return lv;
  }
  function affinityEntry(shopId) {
    if (!isPlainObject(profile.npcAffinity)) profile.npcAffinity = {};
    if (!isPlainObject(profile.npcAffinity[shopId])) {
      profile.npcAffinity[shopId] = { pts: 0, talks: 0, lastTalkDay: '', healDay: '', rewardedLevel: 0 };
    }
    return profile.npcAffinity[shopId];
  }
  function getNpcAffinity(shopId) {
    if (!shopId) return null;
    const e = isPlainObject(profile.npcAffinity) && isPlainObject(profile.npcAffinity[shopId])
      ? profile.npcAffinity[shopId]
      : { pts: 0, talks: 0, lastTalkDay: '', healDay: '', rewardedLevel: 0 };
    const level = affinityLevel(e.pts || 0);
    return {
      ...e, level, title: AFFINITY_TITLES[level],
      thresholds: AFFINITY_THRESHOLDS.slice(),
      nextAt: AFFINITY_THRESHOLDS[level] || null,
      healPct: level >= 3 ? 0.5 : 0.3,
      questYenPct: level >= 4 ? 10 : (level >= 2 ? 5 : 0)
    };
  }
  // opts: { dailyTalk: true } counts talk pts once per KST day per shop
  // and reports whether today's talk heal is still available.
  // opts.healWanted === false (cycle 597): the player's gauges the
  // heal would refill are already full, so today's heal is deferred
  // instead of consumed -- talking at full HP must not burn the
  // once-a-day heal. Talk pts still count as usual.
  function addNpcAffinity(shopId, pts, opts) {
    if (!shopId || !(pts >= 0)) return null;
    const e = affinityEntry(shopId);
    const today = toDateStr(new Date());
    let counted = true;
    let healAvailable = null;
    let healDeferred = false;
    if (opts && opts.dailyTalk) {
      counted = e.lastTalkDay !== today;
      healAvailable = e.healDay !== today;
      if (counted) { e.lastTalkDay = today; e.talks = (e.talks || 0) + 1; }
      if (healAvailable && opts.healWanted === false) {
        healAvailable = false;
        healDeferred = true;
      } else if (healAvailable) e.healDay = today;
    }
    let leveledUp = false;
    let rewardYen = 0;
    if (counted) {
      e.pts = (e.pts || 0) + pts;
      const lv = affinityLevel(e.pts);
      if (lv > (e.rewardedLevel || 0)) {
        e.rewardedLevel = lv;
        leveledUp = true;
        rewardYen = [0, 200, 400, 700, 1000][lv] || 0;
      }
    }
    saveProfile();
    if (rewardYen) awardReward({ yen: rewardYen, xp: affinityLevel(e.pts || 0) * 5 });
    const result = { ...getNpcAffinity(shopId), counted, healAvailable, healDeferred, leveledUp, rewardYen, gained: counted ? pts : 0 };
    // Cycle 394: one event covers every affinity path (talk, prop,
    // menu, quest) so the level-up celebration cannot drift per caller.
    if (leveledUp) {
      try {
        window.dispatchEvent(new CustomEvent('kotoba:affinity', { detail: { shopId, ...result } }));
      } catch (err) { /* celebration is cosmetic */ }
    }
    return result;
  }

  // --- SHOP GUIDE READ MODEL (cycle 125) ---
  // The map shop rows showed only indoor-NPC completion and distance,
  // hiding three per-shop progression axes that live inside each shop:
  // menu-word completion (12 words in 3 topics, one-time ¥500), regular stamps
  // (board/display/seat once per kind per KST day) and representative
  // affinity (talk once per day). This read model mirrors
  // getShopRegular / getNpcAffinity / claimMenuCompletion without
  // creating profile entries, so the map can say what is left to do
  // at each shop and which shops still pay out today.
  // entries: [{ id, menuWords: [{ word, reading, meaning }] }]
  function getShopGuide(entries) {
    const today = toDateStr(new Date());
    const kinds = ['board', 'display', 'seat'];
    const shops = (Array.isArray(entries) ? entries : []).map((entry) => {
      const id = entry && entry.id;
      const reg = isPlainObject(profile.shopRegular) && isPlainObject(profile.shopRegular[id])
        ? profile.shopRegular[id] : {};
      const regTotal = kinds.reduce((sum, k) => sum + (Number(reg[k]) || 0), 0);
      const regLevel = regularLevel(regTotal);
      const regNextAt = REGULAR_THRESHOLDS[regLevel] || null;
      const lastDay = isPlainObject(reg.lastDay) ? reg.lastDay : {};
      const kindsAvailableToday = kinds.filter((k) => lastDay[k] !== today);
      const aff = getNpcAffinity(id) || { pts: 0, level: 0, title: AFFINITY_TITLES[0], nextAt: AFFINITY_THRESHOLDS[0], healPct: 0.3, questYenPct: 0 };
      const menuWords = entry && Array.isArray(entry.menuWords) ? entry.menuWords : [];
      const missingWords = menuWords.filter((w) => codexState(w) !== 'collected');
      const menuCollected = menuWords.length - missingWords.length;
      const menuComplete = menuWords.length > 0 && missingWords.length === 0;
      const sharedMenuCategory = entry && typeof entry.sharedMenuCategory === 'string'
        ? entry.sharedMenuCategory : null;
      const rewardClaimed = menuRewardClaimed(id, sharedMenuCategory);
      return {
        id,
        sharedMenuCategory,
        menu: {
          collected: menuCollected,
          total: menuWords.length,
          missing: missingWords.map((w) => ({ word: w.word, reading: w.reading || '', meaning: w.meaning || '' })),
          complete: menuComplete,
          rewardClaimable: menuComplete && !rewardClaimed,
          rewardClaimed
        },
        regular: {
          level: regLevel,
          total: regTotal,
          nextAt: regNextAt,
          nextRemaining: regNextAt === null ? null : regNextAt - regTotal,
          kindsAvailableToday
        },
        affinity: {
          pts: aff.pts || 0,
          level: aff.level,
          title: aff.title,
          nextAt: aff.nextAt,
          nextRemaining: aff.nextAt === null ? null : aff.nextAt - (aff.pts || 0),
          healPct: aff.healPct,
          questYenPct: aff.questYenPct,
          talkAvailableToday: aff.lastTalkDay !== today,
          healAvailableToday: aff.healDay !== today
        },
        // Anything that still pays progress on a visit today.
        actionableToday: kindsAvailableToday.length > 0 || aff.lastTalkDay !== today
          || missingWords.length > 0 || (menuComplete && !rewardClaimed)
      };
    });
    return {
      shops,
      summary: {
        total: shops.length,
        menuCollected: shops.reduce((sum, s) => sum + s.menu.collected, 0),
        menuTotal: shops.reduce((sum, s) => sum + s.menu.total, 0),
        menusComplete: shops.filter((s) => s.menu.complete).length,
        // Shared village menus pay once per category, so count
        // claimable rewards, not claimable shop rows (cycle 703).
        menuRewardsClaimable: new Set(shops.filter((s) => s.menu.rewardClaimable)
          .map((s) => s.sharedMenuCategory ? 'shared-menu:' + s.sharedMenuCategory : s.id)).size,
        regularMaxed: shops.filter((s) => s.regular.nextAt === null).length,
        affinityMaxed: shops.filter((s) => s.affinity.nextAt === null).length,
        actionableToday: shops.filter((s) => s.actionableToday).length
      }
    };
  }

  // --- SHOP RELATIONSHIP GUIDE READ MODEL (cycle 149) ---
  // The map shop rows (cycle 125) show each shop's affinity level
  // and regular-stamp level, but nothing explained how either axis
  // is earned or what it pays: affinity comes from talk (+2, once
  // per KST day per shop, game.js), regular prop use (+1 per kind
  // per day), menu completion (+5 once) and quest completion
  // (main +10 / side +5, best expression +3, decayed repeats pay
  // nothing, quest-system); levels at 5/15/30/50 pay one-time yen
  // and unlock heal strength / quest-yen bonus / SP refill.
  // Regular stamps level at 3/6/10 counted uses and pay yen.
  // Read-only: profile entries are never created or mutated.
  // ids: shop ids to aggregate (the 15 map shops).
  const AFFINITY_LEVEL_REWARDS = [0, 200, 400, 700, 1000];
  function getAffinityGuide(ids) {
    const today = toDateStr(new Date());
    const kinds = ['board', 'display', 'seat'];
    const shops = (Array.isArray(ids) ? ids : []).map((id) => {
      const aff = getNpcAffinity(id) || { pts: 0, talks: 0, level: 0, title: AFFINITY_TITLES[0], nextAt: AFFINITY_THRESHOLDS[0], healPct: 0.3, questYenPct: 0, lastTalkDay: '', healDay: '' };
      const reg = isPlainObject(profile.shopRegular) && isPlainObject(profile.shopRegular[id])
        ? profile.shopRegular[id] : {};
      const regTotal = kinds.reduce((sum, k) => sum + (Number(reg[k]) || 0), 0);
      const regLevel = regularLevel(regTotal);
      const lastDay = isPlainObject(reg.lastDay) ? reg.lastDay : {};
      return {
        id,
        pts: Number(aff.pts) || 0,
        talks: Number(aff.talks) || 0,
        level: aff.level,
        title: aff.title,
        nextAt: aff.nextAt,
        nextRemaining: aff.nextAt === null ? null : aff.nextAt - (Number(aff.pts) || 0),
        healPct: aff.healPct,
        questYenPct: aff.questYenPct,
        talkAvailableToday: aff.lastTalkDay !== today,
        healAvailableToday: aff.healDay !== today,
        regularLevel: regLevel,
        regularTotal: regTotal,
        regularNextAt: REGULAR_THRESHOLDS[regLevel] || null,
        kindsAvailableToday: kinds.filter((k) => lastDay[k] !== today)
      };
    });
    const closest = shops
      .filter((s) => s.nextRemaining !== null && s.nextRemaining > 0)
      .sort((a, b) => a.nextRemaining - b.nextRemaining)[0] || null;
    const earn = [
      { kind: 'talk', label: '가게 NPC와 대화', note: '대표 호감도 +2 · 가게마다 하루 1회 · 대화 회복도 가게마다 하루 1회', amount: '+2pt' },
      { kind: 'prop', label: '안내판 · 진열대 · 좌석 사용', note: '종류마다 하루 1회 단골 도장 +1, 대표 호감도도 +1씩', amount: '+1pt×3' },
      { kind: 'menu', label: '메뉴 단어 12개 완성 보상 수령', note: '가게마다 한 번만 · 보상 ¥500과 함께 대표 호감도 +5', amount: '+5pt' },
      { kind: 'quest', label: '의뢰(퀘스트) 완료', note: '메인 +10 · 서브 +5 · 표현 선택 최고 평가면 +3 추가 · 같은 날 반복 감쇠면 없음', amount: '+5~13pt' },
    ];
    const levels = AFFINITY_THRESHOLDS.map((at, i) => {
      const lv = i + 1;
      const benefit = lv === 2 ? '의뢰 보상 ¥+5%'
        : lv === 3 ? '대화 회복 HP 30% → 50%'
        : lv === 4 ? '의뢰 보상 ¥+10% · 대화 시 SP 전량 회복'
        : '대표 인사말이 친근해져요';
      return {
        level: lv, at, title: AFFINITY_TITLES[lv],
        rewardYen: AFFINITY_LEVEL_REWARDS[lv], rewardXp: lv * 5, benefit,
        shopsReached: shops.filter((s) => s.level >= lv).length
      };
    });
    return {
      shops, earn, levels,
      thresholds: AFFINITY_THRESHOLDS.slice(),
      regularThresholds: REGULAR_THRESHOLDS.slice(),
      summary: {
        total: shops.length,
        totalPts: shops.reduce((sum, s) => sum + s.pts, 0),
        totalTalks: shops.reduce((sum, s) => sum + s.talks, 0),
        level2Plus: shops.filter((s) => s.level >= 2).length,
        maxed: shops.filter((s) => s.nextAt === null).length,
        talkAvailableToday: shops.filter((s) => s.talkAvailableToday).length,
        healAvailableToday: shops.filter((s) => s.healAvailableToday).length,
        regularMaxed: shops.filter((s) => s.regularNextAt === null).length,
        kindsAvailableToday: shops.reduce((sum, s) => sum + s.kindsAvailableToday.length, 0),
        closest: closest ? { id: closest.id, level: closest.level, nextRemaining: closest.nextRemaining } : null
      }
    };
  }

  // --- BEGINNER TRACK (cycle 39) ---
  // Curriculum order is data order: greetings/requests, people and
  // questions, places/time, core verbs, essentials/descriptors.
  // Progress is derived from the deck + seen marks, so old saves need
  // no migration and collecting a basic word anywhere advances it.
  let beginnerWordsCache = null;
  function beginnerWords() {
    const vocab = db.vocab || [];
    if (!beginnerWordsCache || beginnerWordsCache.vocab !== vocab
      || beginnerWordsCache.length !== vocab.length
      || beginnerWordsCache.first !== vocab[0]
      || beginnerWordsCache.last !== vocab[vocab.length - 1]) {
      beginnerWordsCache = {
        vocab, length: vocab.length, first: vocab[0],
        last: vocab[vocab.length - 1],
        words: vocab.filter((w) => w && w.category === BEGINNER_CATEGORY)
      };
    }
    return beginnerWordsCache.words;
  }
  function getBeginnerTrack() {
    const words = beginnerWords();
    const topics = [];
    for (const w of words) {
      if (!topics.some((t) => t.id === w.topicId)) {
        topics.push({ id: w.topicId, label: w.topicLabel || '입문 기초' });
      }
    }
    let collected = 0;
    let seen = 0;
    let due = 0;
    let waiting = 0;
    const nowMs = Date.now();
    const byWord = lazyDeckIndex();
    const uncollected = [];
    for (const w of words) {
      const card = cardForEntryWithDeckIndex(w, byWord);
      if (card) {
        collected++;
        if (card.suspended) { /* suspended: collected, not workload */ }
        else if (card.queueState === 'waiting') waiting++;
        else if (!card.nextReviewAt || cardDueMs(card) <= nowMs) due++;
      } else {
        uncollected.push(w);
      }
      if (card || isSeenWord(w)) seen++;
    }
    const next = uncollected[0] || null;
    const stageIndex = next
      ? Math.max(0, topics.findIndex((t) => t.id === next.topicId)) : topics.length - 1;
    return {
      total: words.length,
      collected,
      seen,
      due,
      waiting,
      remaining: uncollected.length,
      complete: words.length > 0 && uncollected.length === 0,
      percent: words.length ? Math.round((collected / words.length) * 100) : 0,
      stage: topics.length ? stageIndex + 1 : 0,
      stageTotal: topics.length,
      nextTopicId: next ? next.topicId : null,
      nextTopicLabel: next ? (next.topicLabel || '입문 기초') : '완료',
      nextWords: uncollected.slice(0, BEGINNER_BATCH_SIZE)
    };
  }
  function addBeginnerWords(count) {
    const wanted = clamp(Math.floor(Number(count) || BEGINNER_BATCH_SIZE), 1, 10);
    const byWord = lazyDeckIndex();
    const batch = beginnerWords()
      .filter((w) => !cardForEntryWithDeckIndex(w, byWord))
      .slice(0, wanted);
    const addedWords = [];
    for (const w of batch) {
      if (registerWord({
        word: w.word, reading: w.reading, meaning: w.meaning, senseKey: w.senseKey,
        exampleJa: w.exampleJa, exampleReading: w.exampleReading || '',
        exampleKo: w.exampleKo,
        source: `입문 트랙 (${w.topicLabel})`,
        categoryLabel: w.categoryLabel, topicLabel: w.topicLabel,
        silent: true
      })) addedWords.push(w);
    }
    return {
      added: addedWords.length,
      words: addedWords,
      dueCount: getDueReviewCount(),
      waitingCount: getWaitingCount(),
      track: getBeginnerTrack()
    };
  }

  // One uncollected vocab entry for guaranteed-word rewards (kotodama
  // wisp). While the beginner track is unfinished it grants the next
  // curriculum word; afterwards it prefers seen-but-uncollected words
  // so discovery converts into collection. Null when the deck already
  // covers the whole vocab (or vocab data is not loaded yet).
  function pickUncollectedWord(rng) {
    const vocab = db.vocab || []; // db is declared below; only called post-init
    const beginner = getBeginnerTrack();
    if (beginner.total > 0 && !beginner.complete && beginner.nextWords.length) {
      return beginner.nextWords[0];
    }
    const byWord = lazyDeckIndex();
    const uncollected = vocab.filter((w) => w && w.word && !cardForEntryWithDeckIndex(w, byWord));
    if (!uncollected.length) return null;
    const seenPool = uncollected.filter((w) => isSeenWord(w));
    const pool = seenPool.length ? seenPool : uncollected;
    const roll = typeof rng === 'function' ? rng() : Math.random();
    return pool[Math.min(pool.length - 1, Math.floor(roll * pool.length))];
  }

  // --- WORD COLLECTION GUIDE (cycle 158) ---
  // The codex showed three-stage counts and filters, but not which
  // seen words should be converted next or where new discoveries come
  // from. This read model is pure: it never marks, registers, promotes
  // or saves. Seen words queue oldest-first (legacy headword marks use
  // their stored timestamp too), so a long-ignored discovery does not
  // stay buried behind newer lesson vocabulary.
  const SEEN_WORD_BATCH_SIZE = 5;
  function seenWordTimestamp(entry) {
    const seen = profile.seenWords || {};
    const exact = Number(seen[deckKeyForEntry(entry)]);
    if (Number.isFinite(exact) && exact > 0) return exact;
    const legacy = Number(seen[String((entry && entry.word) || '').trim()]);
    return Number.isFinite(legacy) && legacy > 0 ? legacy : Number.MAX_SAFE_INTEGER;
  }
  function seenWordQueue() {
    const vocab = db.vocab || [];
    const byWord = lazyDeckIndex();
    return vocab
      .map((w, index) => ({ w, index, state: codexStateWithDeckIndex(w, byWord) }))
      .filter((x) => x.state === 'seen')
      .sort((a, b) => (seenWordTimestamp(a.w) - seenWordTimestamp(b.w)) || (a.index - b.index))
      .map((x) => x.w);
  }
  function getWordCollectionGuide() {
    const vocab = db.vocab || [];
    const byWord = lazyDeckIndex();
    const categories = new Map();
    let collected = 0;
    let seenOnly = 0;
    for (const w of vocab) {
      const state = codexStateWithDeckIndex(w, byWord);
      if (state === 'collected') collected++;
      else if (state === 'seen') seenOnly++;
      const id = String(w.category || 'other');
      const cat = categories.get(id) || {
        id, label: w.categoryLabel || id, total: 0, collected: 0, seenOnly: 0
      };
      cat.total++;
      if (state === 'collected') cat.collected++;
      else if (state === 'seen') cat.seenOnly++;
      categories.set(id, cat);
    }
    const categoryRows = [...categories.values()].map((c) => ({
      ...c,
      remaining: c.total - c.collected,
      percent: c.total ? Math.round((c.collected / c.total) * 100) : 0
    })).sort((a, b) => (a.remaining - b.remaining)
      || (b.percent - a.percent) || (a.total - b.total)
      || a.label.localeCompare(b.label));
    const nearestCategory = categoryRows.find((c) => c.remaining > 0) || null;
    const queue = seenWordQueue();
    const nextSeen = queue.slice(0, SEEN_WORD_BATCH_SIZE).map((w) => ({
      id: w.id, word: w.word, reading: w.reading || '',
      categoryLabel: w.categoryLabel || ''
    }));
    return {
      total: vocab.length,
      collected,
      seenOnly,
      discovered: collected + seenOnly,
      unseen: Math.max(0, vocab.length - collected - seenOnly),
      batchSize: SEEN_WORD_BATCH_SIZE,
      nextSeen,
      nearestCategory,
      categories: categoryRows,
      rows: [
        { head: '발견한 단어부터 수집', detail: seenOnly
          ? `오래전에 발견한 순서로 다음 ${Math.min(SEEN_WORD_BATCH_SIZE, seenOnly)}개를 한 번에 복습 덱에 넣을 수 있어요. 새 카드는 대기열에 들어가고 하루 승격 한도 안에서 오늘 복습으로 올라와요.`
          : '발견만 한 단어가 없어요. 아래 경로에서 새 단어를 만나면 여기에 수집 대기열이 생겨요.' },
        { head: '오늘의 단어 · 간판 · 레슨', detail: '오늘의 단어와 간판 퀴즈에서 만난 단어가 기록되고, 경어·애니·일기 어휘는 레슨을 열 때 발견 단계가 돼요. 퀴즈 정답이나 +복습으로 수집할 수 있어요.' },
        { head: '가게 메뉴 · 진열대', detail: '가게 안내판에서 주제별 메뉴 단어 12개를 하나씩 눌러 등록하고, 진열대 실루엣을 누르면 미수집 단어가 발견 단계로 열려요.' },
        { head: '우체통 편지 · 언령 위습', detail: '우체통은 하루 1회 미수집 단어 1개를 발견 상태로 만들고, 미궁의 언령 위습을 잡으면 미수집 단어 1개가 바로 복습 덱에 등록돼요.' },
        { head: '몬스터 · 명소 · 거리 가구', detail: '몬스터 이름 단어, 명소 도장 단어, 자판기·우체통·정류장 같은 거리 가구 주제 단어는 만날 때마다 다음 단어가 복습 덱에 등록돼요.' }
      ]
    };
  }
  function addSeenWords(count) {
    const wanted = clamp(Math.floor(Number(count) || SEEN_WORD_BATCH_SIZE), 1, 10);
    const batch = seenWordQueue().slice(0, wanted);
    const addedWords = [];
    for (const w of batch) {
      if (registerWord({
        word: w.word, reading: w.reading, meaning: w.meaning, senseKey: w.senseKey,
        exampleJa: w.exampleJa, exampleReading: w.exampleReading || '',
        exampleKo: w.exampleKo, source: '단어 도감 발견 수집',
        categoryLabel: w.categoryLabel, topicLabel: w.topicLabel,
        silent: true
      })) addedWords.push(w);
    }
    return {
      added: addedWords.length,
      words: addedWords,
      dueCount: getDueReviewCount(),
      waitingCount: getWaitingCount(),
      guide: getWordCollectionGuide()
    };
  }

  // --- SRS DECK MANAGEMENT ---
  // Cycle 46 promotion priority (P1-6). The waiting queue used to be
  // pure FIFO, so a bulk lesson-vocab dump could sit in front of the
  // beginner curriculum and words the player just met in the world.
  // Priority is derived from the registration source (stored on the
  // card, additive for old saves) plus queue aging so low-priority
  // cards cannot starve forever, plus a miss bonus from the answer
  // log. FIFO remains the tie-break inside a tier.
  function queuePriorityForEntry(entry) {
    if (!entry) return 40;
    if (Number.isFinite(Number(entry.queuePriority))) {
      return clamp(Math.floor(Number(entry.queuePriority)), 0, 120);
    }
    const source = String(entry.source || '');
    const category = String(entry.categoryLabel || '');
    if (category === '입문 기초' || source.startsWith('입문 트랙')) return 100;
    if (source.startsWith('온보딩')) return 95;
    if (source === '메인 퀘스트 표현') return 90;
    if (source === '오늘의 단어') return 85;
    if (source.startsWith('간판 해독')) return 80;
    if (source === '지하철 봉인 정화') return 75;
    if (source === '명소 도장 랠리') return 70;
    if (source.startsWith('시부야 거리') || source.startsWith('실내 메뉴')
      || source === '밤 진열대') return 65;
    if (source.startsWith('시부야 RPG') || source.startsWith('言霊ウィスプ')) return 60;
    if (source.startsWith('경어') || source.startsWith('애니 명대사')
      || source.startsWith('학습 일기')) return 50;
    if (source.startsWith('단어')) return 45;
    const type = inferCardType(entry);
    if (type !== 'vocab') return 35;
    return 40;
  }
  function queuePriorityOf(item, nowMs, missCount) {
    if (!item) return 0;
    let score = Number.isFinite(Number(item.queuePriority))
      ? clamp(Math.floor(Number(item.queuePriority)), 0, 120)
      : queuePriorityForEntry(item);
    const queuedMs = item.queuedAt ? new Date(item.queuedAt).getTime() : NaN;
    if (Number.isFinite(queuedMs)) {
      const waitedDays = Math.max(0,
        Math.floor(((nowMs || Date.now()) - queuedMs) / 86400000));
      score += Math.min(25, waitedDays);
    }
    let misses = Number(missCount);
    if (!Number.isFinite(misses)) {
      misses = 0;
      const log = Array.isArray(profile.reviewLog) ? profile.reviewLog : [];
      for (const e of log) {
        if (e.word === item.word && e.correct === false) misses++;
      }
    }
    score += Math.min(20, Math.max(0, misses) * 5);
    return score;
  }

  // --- CYCLE 47: LESSON CARD CONTENT QUALITY ---
  // Lesson vocab used to inherit the lesson's first line / first 48
  // chars as its example whether or not the word appeared there
  // (keigo 39.1% and diary 38.9% contained the word), 300 keigo
  // entries had no reading at all, and registerWord froze the first
  // registration's content forever. The helpers below extract the
  // sentence that actually contains the word (exact surface, then
  // reading, then a conjugated stem), derive missing readings from
  // the dialogue pronunciation alignment, and merge better content
  // into existing cards without touching their FSRS schedule.
  function stripWordPrefix(word) {
    return String(word || '').trim().replace(/^[〜~・\s]+/, '');
  }
  function wordSurfaceCandidates(entry) {
    const word = stripWordPrefix(entry && entry.word);
    const out = [];
    const push = (surface, kind, suffix) => {
      if (surface && surface.length >= 1 && !out.some((c) => c.surface === surface)) {
        out.push({ surface, kind, suffix: suffix || '' });
      }
    };
    push(word, 'exact');
    if (entry && entry.reading) push(String(entry.reading).trim(), 'reading');
    // Dictionary-form stems: 頑張る->頑張 (dialogue has 頑張ろう),
    // いただく->いただ (いただけます), 頂戴する->頂戴, 起きる->起き,
    // 楽しい->楽し. Only strip a kana tail, never into an empty or
    // single-kana stem that would match everywhere.
    if (/する$/.test(word) && word.length > 2) push(word.slice(0, -2), 'stem', 'する');
    // Abstract keigo patterns (〜させていただく) surface as
    // verb-stem + せていただいて; the ていただ core still marks
    // the containing sentence.
    if (word.includes('ていただく')) push('ていただ', 'stem', 'く');
    const tail = word.slice(-1);
    if (word.length >= 2 && RUBY_KANA_RE.test(tail)) {
      const stem = word.slice(0, -1);
      if (stem.length >= 2 || /[一-龯]/.test(stem)) push(stem, 'stem', tail);
    }
    // Cycle 178: 31 lesson vocab entries (keigo 10 + diary 21) had
    // no extractable example because the lesson sentence conjugates
    // or rephrases the dictionary form. Variant candidates are not
    // prefixes of the word, so reading derivation skips them
    // (kind 'variant'); they only locate the example sentence.
    // Negative/polite-negative: 堪えない->堪え(ません),
    // 楽しみでならない->楽しみでなら(ない/なりません),
    // 滅相もない->滅相もございません.
    if (/ない$/.test(word) && word.length >= 3) {
      push(word.slice(0, -2), 'variant');
      push(word.slice(0, -2) + 'ございません', 'variant');
      push(word.slice(0, -2) + 'ありません', 'variant');
      // ならない conjugates through なり: 楽しみでなりません.
      if (/らない$/.test(word)) push(word.slice(0, -3) + 'りません', 'variant');
    }
    // Keigo/irregular masu stems: 存ずる->存じ(ます),
    // 付いてくる->付いてき(ます), いただける->いただけ(ます).
    if (/ずる$/.test(word)) push(word.slice(0, -2) + 'じ', 'variant');
    if (/てくる$/.test(word)) push(word.slice(0, -2) + 'き', 'variant');
    if (word.includes('いただける')) push('いただけ', 'variant');
    // Godan masu stem: つぐ->つぎ(ます), 労わる->労わり(ます).
    const masuTail = { 'く': 'き', 'ぐ': 'ぎ', 'す': 'し', 'つ': 'ち',
      'ぬ': 'に', 'ぶ': 'び', 'む': 'み', 'う': 'い', 'る': 'り' }[tail];
    if (masuTail && word.length >= 2) {
      const masuStem = word.slice(0, -1) + masuTail;
      if (masuStem.length >= 2) push(masuStem, 'variant');
    }
    // I-adjective past stem: 楽しい->楽しか(った); the diary's
    // colloquial 美味かった drops the し, so しい also tries 美味か.
    if (/い$/.test(word) && word.length >= 3) {
      push(word.slice(0, -1) + 'か', 'variant');
      if (/しい$/.test(word) && word.length >= 4) {
        push(word.slice(0, -2) + 'か', 'variant');
      }
    }
    // Four-kanji compounds split by a particle in the sentence:
    // 経費精算->経費の精算, 定時退社->定時で退社,
    // 水分補給->水分を補給, 安全第一->安全を第一.
    if (/^[一-龯]{4}$/.test(word)) {
      for (const p of ['の', 'を', 'で', 'に']) {
        push(word.slice(0, 2) + p + word.slice(2), 'variant');
      }
    }
    // Particle swap inside a phrase: 身が引き締まる->身の引き締まる,
    // 時間の経つ->時間が経つ.
    if (word.length >= 5 && word.includes('が')) {
      push(word.replace('が', 'の'), 'variant');
    }
    if (word.length >= 5 && word.includes('の')) {
      push(word.replace('の', 'が'), 'variant');
    }
    // Long polite phrase with an inserted adverbial:
    // ただいま戻りました vs ただいま出張より戻りました — the
    // trailing kanji+kana chunk still locates the sentence.
    if (word.length >= 7) {
      const lastKanji = Math.max(...[...word].map((ch, i) => /[一-龯]/.test(ch) ? i : -1));
      if (lastKanji >= 2) {
        const suffixChunk = word.slice(lastKanji);
        if (suffixChunk.length >= 4) push(suffixChunk, 'variant');
      }
    }
    return out;
  }
  function splitJapaneseSentences(text) {
    return (String(text || '').match(/[^。！？!?]+[。！？!?]?/g) || [])
      .map((x) => x.trim()).filter(Boolean);
  }
  function splitKoreanSentences(text) {
    return String(text || '').split(/(?<=[.!?。])\s+/).map((x) => x.trim()).filter(Boolean);
  }
  // Best sentence for a word among {ja, ko, audio} rows. Exact beats
  // reading beats stem; shorter wins inside a tier so cloze cards
  // stay readable. Returns null when nothing contains the word —
  // no example beats a wrong example.
  function pickExampleSentence(entry, rows) {
    const candidates = wordSurfaceCandidates(entry);
    let best = null;
    for (const row of rows || []) {
      if (!row || !row.ja) continue;
      for (const sentence of splitJapaneseSentences(row.ja)) {
        for (let ci = 0; ci < candidates.length; ci++) {
          if (!sentence.includes(candidates[ci].surface)) continue;
          const score = (candidates.length - ci) * 1000
            - Math.min(sentence.length, 120);
          if (!best || score > best.score) {
            // Pair the Korean sentence when counts line up (diary
            // bodies align 300/300, keigo lines 1306/1308);
            // otherwise keep the whole-line translation as context.
            const jaParts = splitJapaneseSentences(row.ja);
            const koParts = splitKoreanSentences(row.ko);
            const idx = jaParts.indexOf(sentence);
            const ko = (koParts.length === jaParts.length && idx >= 0)
              ? koParts[idx] : (row.ko || '');
            // Cycle 69: pair the kana reading sentence the same way
            // (keigo pronunciation / diary ruby tokens mirror the
            // surface punctuation), so example TTS never guesses
            // kanji readings when no recording exists.
            const readingParts = row.reading
              ? splitJapaneseSentences(row.reading) : [];
            const reading = (readingParts.length === jaParts.length && idx >= 0)
              ? readingParts[idx] : '';
            best = { ja: sentence, ko, reading, audio: row.audio || null,
              kind: candidates[ci].kind, score };
          }
          break;
        }
      }
    }
    return best;
  }
  function exampleQuality(card) {
    if (!card || !card.exampleJa) return 0;
    const ex = String(card.exampleJa);
    for (const c of wordSurfaceCandidates(card)) {
      if (ex.includes(c.surface)) {
        return c.kind === 'exact' ? 4 : (c.kind === 'reading' ? 3 : 2);
      }
    }
    return 1;
  }
  // Pronunciation substring covering [start, start+len) of text, via
  // the cycle-41 ruby alignment. Null when alignment fails.
  function alignedReadingForSpan(text, pronunciation, start, len) {
    const segs = alignRubySegments(text, pronunciation);
    if (!segs) return null;
    let pos = 0;
    let out = '';
    for (const seg of segs) {
      const segStart = pos;
      const segEnd = pos + seg.text.length;
      pos = segEnd;
      if (segEnd <= start || segStart >= start + len) continue;
      if (seg.ruby) {
        if (segStart < start || segEnd > start + len) return null;
        out += seg.ruby;
      } else {
        const from = Math.max(start, segStart) - segStart;
        const to = Math.min(start + len, segEnd) - segStart;
        out += seg.text.slice(from, to);
      }
    }
    return out || null;
  }
  // Readings the alignment cannot split out of an adjacent kanji
  // run (先日購入 -> せんじつこうにゅう has no internal boundary).
  const KEIGO_READING_OVERRIDES = {
    '売り場': 'うりば', '前月比': 'ぜんげつひ', '先日': 'せんじつ',
    '確認次第': 'かくにんしだい', 'ただいま戻りました': 'ただいまもどりました',
    '前期比': 'ぜんきひ', '経費精算': 'けいひせいさん', '残業': 'ざんぎょう',
    'ご提案': 'ごていあん', '大人': 'おとな',
    'お席をお選びいただける': 'おせきをおえらびいただける',
    '初詣': 'はつもうで', 'お引越し': 'おひっこし',
    'どうかお元気で': 'どうかおげんきで',
    '楽しみにしております': 'たのしみにしております', '引っ越す': 'ひっこす',
    // Cycle 178: example located via a variant surface (存じます,
    // ございません, なりません, 身の…, 堪えません, おつぎ), so the
    // dictionary reading cannot be aligned out of the sentence.
    '存ずる': 'ぞんずる', '滅相もない': 'めっそうもない',
    '楽しみでならない': 'たのしみでならない',
    '身が引き締まる': 'みがひきしまる', '堪えない': 'たえない',
    '絶えない': 'たえない', 'つぐ': 'つぐ'
  };
  function deriveKeigoReading(lesson, vocab) {
    if (!vocab || vocab.reading) return (vocab && vocab.reading) || '';
    const word = stripWordPrefix(vocab.word);
    if (KEIGO_READING_OVERRIDES[word]) return KEIGO_READING_OVERRIDES[word];
    if (/^[ぁ-んァ-ヶー]+$/.test(word)) return word;
    for (const cand of wordSurfaceCandidates(vocab)) {
      // Variant surfaces are not dictionary-form prefixes; aligning
      // one would yield the conjugated reading, not the headword's.
      if (cand.kind === 'variant') continue;
      for (const line of (lesson && lesson.dialogue) || []) {
        const at = String(line.text || '').indexOf(cand.surface);
        if (at < 0 || !line.pronunciation) continue;
        const reading = alignedReadingForSpan(
          line.text, line.pronunciation, at, cand.surface.length);
        if (reading && /^[ぁ-んァ-ヶー]+$/.test(reading)) {
          return reading + (cand.suffix || '');
        }
      }
    }
    return '';
  }
  function keigoVocabEntry(lesson, vocab) {
    if (!lesson || !vocab || !vocab.word) return null;
    const reading = vocab.reading || deriveKeigoReading(lesson, vocab);
    const rows = (lesson.dialogue || []).map((line, i) => ({
      ja: line.text, ko: line.translation, reading: line.pronunciation || '',
      audio: lesson.audioFiles ? lesson.audioFiles[i] : null
    }));
    const ex = pickExampleSentence({ word: vocab.word, reading }, rows);
    return {
      word: vocab.word, reading, meaning: vocab.meaning || '',
      senseKey: senseKeyOf(vocab),
      exampleJa: ex ? ex.ja : '', exampleReading: ex ? ex.reading : '',
      exampleKo: ex ? ex.ko : '',
      audio: (ex && ex.audio) || (lesson.audioFiles ? lesson.audioFiles[0] : null),
      source: `경어 (${lesson.title})`, cardType: 'vocab'
    };
  }
  function diaryVocabEntry(diary, vocab) {
    if (!diary || !vocab || !vocab.word) return null;
    const plain = (diary.contentJp || []).map((t) => t.text || '').join('');
    const plainReading = (diary.contentJp || [])
      .map((t) => t.ruby || t.text || '').join('');
    const ex = pickExampleSentence(vocab,
      [{ ja: plain, ko: diary.contentKo, reading: plainReading }]);
    return {
      word: vocab.word, reading: vocab.reading || '',
      meaning: vocab.meaning || '', senseKey: senseKeyOf(vocab),
      exampleJa: ex ? ex.ja : '', exampleReading: ex ? ex.reading : '',
      exampleKo: ex ? ex.ko : (diary.titleKo || ''),
      source: `학습 일기 (${diary.titleKo})`, cardType: 'vocab'
    };
  }
  // Cycle 111: nested grammar points (keigo 503 + diary 702 + anime
  // 46 = 1,251) rendered as read-only mini cards with no path into
  // the FSRS deck — the largest content class that could not be
  // collected. One entry builder for all three modals: the pattern
  // is the card front, the explanation the back (grammar cards are
  // recognition-only, cycle 35), and the example is a sentence from
  // the parent lesson that actually contains the pattern core
  // (pickExampleSentence returns null rather than a wrong example).
  // Identity is word-only (no reading/sense), so the same pattern
  // met in 17 lessons (〜ようになる) is one card, not 17.
  function nestedGrammarEntry(kind, parent, point) {
    if (!parent || !point) return null;
    const word = String(point.rule || point.pattern || '').trim();
    if (!word) return null;
    let meaning = '';
    let source = '';
    let rows = [];
    if (kind === 'keigo') {
      meaning = point.explanation || '';
      source = `문법 포인트 (경어: ${parent.title || ''})`;
      rows = (parent.dialogue || []).map((line, i) => ({
        ja: line.text, ko: line.translation, reading: line.pronunciation || '',
        audio: parent.audioFiles ? parent.audioFiles[i] : null
      }));
    } else if (kind === 'diary') {
      meaning = point.explanation || '';
      source = `문법 포인트 (학습 일기: ${parent.titleKo || ''})`;
      const plain = (parent.contentJp || []).map((t) => t.text || '').join('');
      const plainReading = (parent.contentJp || [])
        .map((t) => t.ruby || t.text || '').join('');
      rows = [{ ja: plain, ko: parent.contentKo, reading: plainReading }];
    } else if (kind === 'anime') {
      meaning = [point.meaning, point.explanation].filter(Boolean).join(' — ');
      source = `문법 포인트 (애니 명대사: ${parent.animeTitleKo || ''})`;
      rows = [{ ja: parent.quoteJa, ko: parent.quoteKo,
        reading: parent.quoteReading || '', audio: parent.audio || null }];
    } else {
      return null;
    }
    if (!meaning) return null;
    const ex = pickExampleSentence({ word }, rows);
    return {
      word, reading: '', meaning,
      exampleJa: ex ? ex.ja : '', exampleReading: ex ? ex.reading : '',
      exampleKo: ex ? ex.ko : '',
      audio: ex ? ex.audio : null,
      source, cardType: 'grammar', categoryLabel: '문법 포인트',
      // Canonical for deck-content refresh, but grammar cards are
      // recognition flips — 1,089 pattern entries must not bloat
      // every vocab review's distractor pool scan.
      choicePool: false
    };
  }
  // Merge candidate content into a card/entry: fill blanks, replace
  // a non-containing example with a containing one, never downgrade
  // and never touch schedule fields. Returns true when changed.
  function mergeCardContent(target, candidate) {
    if (!target || !candidate) return false;
    let changed = false;
    const kanaReading = (r) => !!r && /^[ぁ-んァ-ヶー]+$/.test(String(r).trim());
    if (candidate.reading && (!target.reading
      || (!kanaReading(target.reading) && kanaReading(candidate.reading)
        && target.cardType !== 'grammar'))) {
      target.reading = candidate.reading; changed = true;
    }
    if (candidate.meaning && !target.meaning) {
      target.meaning = candidate.meaning; changed = true;
    } else if (candidate.meaning && candidate.cardType === 'keigo'
      && target.cardType === 'keigo' && candidate.meaning !== target.meaning
      && target.source && target.source.includes(`(${target.meaning})`)) {
      // Cycle 68: pre-cycle-68 keigo fallback cards stored the lesson
      // title as the meaning; the canonical entry now carries the
      // grammar explanation / line translation, so replace the title.
      target.meaning = candidate.meaning; changed = true;
    }
    if (candidate.clearExample && target.exampleJa
      && exampleQuality(target) <= 1) {
      // Cycle 68: the old fallback example was the lesson's first
      // line whether or not it contained the expression; an empty
      // example beats an unrelated sentence on a recognition card.
      target.exampleJa = ''; target.exampleReading = '';
      target.exampleKo = ''; target.audio = null;
      changed = true;
    }
    const candQ = exampleQuality({ ...candidate, reading: candidate.reading || target.reading });
    const targetQ = exampleQuality(target);
    if (candidate.exampleJa && candQ > targetQ) {
      target.exampleJa = candidate.exampleJa;
      // The reading belongs to the example sentence: replace it
      // with the new example's reading (or clear a stale one).
      target.exampleReading = candidate.exampleReading || '';
      if (candidate.exampleKo) target.exampleKo = candidate.exampleKo;
      if (candidate.audio) target.audio = candidate.audio;
      changed = true;
    } else if (candidate.exampleJa && candQ === targetQ
      && candidate.exampleJa === target.exampleJa) {
      // Cycle 69: same example — backfill its kana reading (and
      // translation) onto cards registered before it was carried.
      if (candidate.exampleReading && !target.exampleReading) {
        target.exampleReading = candidate.exampleReading; changed = true;
      }
      if (candidate.exampleKo && !target.exampleKo) {
        target.exampleKo = candidate.exampleKo; changed = true;
      }
    }
    if (candidate.audio && !target.audio) {
      target.audio = candidate.audio; changed = true;
    }
    if (candidate.categoryLabel && !target.categoryLabel) {
      target.categoryLabel = candidate.categoryLabel; changed = true;
    }
    if (candidate.topicLabel && !target.topicLabel) {
      target.topicLabel = candidate.topicLabel; changed = true;
    }
    return changed;
  }
  // Canonical content index over every loaded dataset, cached until
  // a dataset (re)loads. Duplicate words keep every candidate so a
  // card can merge the best fields from each source.
  let contentIndexCache = null;
  function contentIndex() {
    if (contentIndexCache) return contentIndexCache;
    const index = {};
    const add = (entry) => {
      if (!entry || !entry.word) return;
      const key = String(entry.word).trim();
      if (!key) return;
      (index[key] = index[key] || []).push(entry);
    };
    for (const w of db.vocab || []) add({
      word: w.word, reading: w.reading, meaning: w.meaning, senseKey: senseKeyOf(w),
      exampleJa: w.exampleJa, exampleReading: w.exampleReading || '',
      exampleKo: w.exampleKo,
      categoryLabel: w.categoryLabel, topicLabel: w.topicLabel, cardType: 'vocab'
    });
    for (const i of db.idioms || []) add({
      word: i.idiom, reading: i.reading, meaning: i.actualMeaning,
      exampleJa: i.exampleJa, exampleReading: i.exampleReading || '',
      exampleKo: i.exampleKo,
      categoryLabel: i.categoryLabel, cardType: 'idiom'
    });
    for (const q of db.animeQuotes || []) {
      for (const v of q.vocabulary || []) add({
        word: v.word, reading: v.reading, meaning: v.meaning, senseKey: senseKeyOf(v),
        exampleJa: q.quoteJa, exampleReading: q.quoteReading || '',
        exampleKo: q.quoteKo, audio: q.audio,
        source: `애니 명대사 (${q.animeTitleKo})`, cardType: 'vocab'
      });
    }
    for (const lesson of db.keigo || []) {
      for (const v of lesson.vocab || []) add(keigoVocabEntry(lesson, v));
      // Cycle 68: canonical fallback entry per quiz so existing
      // keigo-expression cards refresh (reading/example/meaning)
      // even when the quiz now matches a vocab entry instead.
      for (const q of lesson.quiz || []) add(keigoQuizFallbackEntry(lesson, q));
    }
    for (const diary of db.diaries || []) {
      for (const v of diary.vocabulary || []) add(diaryVocabEntry(diary, v));
    }
    // Cycle 111: nested grammar points join the canonical index so
    // collected pattern cards refresh like every other card. The
    // same pattern recurs across lessons (162 repeats); keep one
    // candidate per pattern — shortest explanation among those
    // whose example actually contains the pattern core.
    const nestedByWord = new Map();
    const collectNested = (kind, parent) => {
      for (const point of parent.grammarPoints || []) {
        const entry = nestedGrammarEntry(kind, parent, point);
        if (!entry) continue;
        const prev = nestedByWord.get(entry.word);
        if (!prev) { nestedByWord.set(entry.word, entry); continue; }
        const score = (e) => (e.exampleJa ? 0 : 10000) + e.meaning.length;
        if (score(entry) < score(prev)) nestedByWord.set(entry.word, entry);
      }
    };
    for (const lesson of db.keigo || []) collectNested('keigo', lesson);
    for (const diary of db.diaries || []) collectNested('diary', diary);
    for (const quote of db.animeQuotes || []) collectNested('anime', quote);
    for (const entry of nestedByWord.values()) add(entry);
    contentIndexCache = index;
    return index;
  }
  // Cycle 65 identity-filtered enrichment. A canonical candidate may
  // only merge into an entry of the same variant: same card type,
  // non-contradictory normalized reading, and sense-compatible
  // (sense known on one side only requires an exact meaning match).
  // A reading-less entry whose candidates split across readings
  // (homographs) merges nothing reading/example-bearing from the
  // split set — guessing would weld the wrong reading onto the card.
  function candidateMatchesEntry(candidate, entry) {
    if (!candidate || !entry) return false;
    if (inferCardType(candidate) !== inferCardType(entry)) return false;
    const cr = normalizedReading(candidate.reading);
    const er = normalizedReading(entry.reading);
    if (cr && er && cr !== er) return false;
    const cs = senseKeyOf(candidate);
    const es = senseKeyOf(entry);
    if (cs && es && cs !== es) return false;
    if (!!cs !== !!es) {
      const cm = String(candidate.meaning || '').trim();
      const em = String(entry.meaning || '').trim();
      if (!cm || !em || cm !== em) return false;
    }
    return true;
  }
  // Adopt an explicit senseKey when canonical data has exactly one
  // sense for this word+type+meaning (reading compatible). Meaning
  // wording variants without a senseKey in data stay sense-less, so
  // they keep sharing one card.
  function inferSenseKey(entry, candidates) {
    if (!entry || senseKeyOf(entry)) return senseKeyOf(entry);
    const meaning = String(entry.meaning || '').trim();
    if (!meaning) return '';
    const senses = new Set();
    for (const c of candidates || []) {
      const cs = senseKeyOf(c);
      if (!cs) continue;
      if (inferCardType(c) !== inferCardType(entry)) continue;
      if (String(c.meaning || '').trim() !== meaning) continue;
      const cr = normalizedReading(c.reading);
      const er = normalizedReading(entry.reading);
      if (cr && er && cr !== er) continue;
      senses.add(cs);
    }
    if (senses.size === 1) {
      entry.senseKey = [...senses][0];
      return entry.senseKey;
    }
    return '';
  }
  function enrichEntryContent(entry) {
    if (!entry || !entry.word) return entry;
    const candidates = contentIndex()[String(entry.word).trim()] || [];
    inferSenseKey(entry, candidates);
    const compatible = candidates.filter((c) => candidateMatchesEntry(c, entry));
    if (!normalizedReading(entry.reading)) {
      const readings = new Set(compatible
        .map((c) => normalizedReading(c.reading)).filter(Boolean));
      if (readings.size > 1) {
        // Homograph split: only reading-less candidates may merge,
        // and only fields that cannot carry the wrong variant.
        for (const candidate of compatible) {
          if (normalizedReading(candidate.reading)) continue;
          if (candidate.meaning && !entry.meaning) entry.meaning = candidate.meaning;
          if (candidate.categoryLabel && !entry.categoryLabel) {
            entry.categoryLabel = candidate.categoryLabel;
          }
          if (candidate.topicLabel && !entry.topicLabel) entry.topicLabel = candidate.topicLabel;
        }
        return entry;
      }
    }
    for (const candidate of compatible) mergeCardContent(entry, candidate);
    return entry;
  }
  // Deck refresh: existing cards pick up readings/examples that
  // newer data or better extraction now provide, adopt an explicit
  // senseKey via exact meaning match, and re-key when their identity
  // sharpens (reading filled / sense adopted). Schedule, source and
  // queue state are untouched; a re-key collision keeps the more
  // progressed card's schedule and merges the other's content.
  function refreshDeckContent() {
    let changedCards = 0;
    for (const [oldKey, card] of Object.entries(profile.fsrsDeck || {})) {
      if (!card || !card.word) continue;
      const before = JSON.stringify([card.reading, card.meaning, card.exampleJa, card.exampleReading || '',
        card.exampleKo, card.audio, card.categoryLabel, card.topicLabel,
        card.senseKey || '', card.cardKey || '']);
      enrichEntryContent(card);
      card.senseKey = senseKeyOf(card);
      card.cardKey = deckKeyForEntry(card);
      if (card.cardKey !== oldKey) {
        delete profile.fsrsDeck[oldKey];
        const clash = profile.fsrsDeck[card.cardKey];
        if (!clash) {
          profile.fsrsDeck[card.cardKey] = card;
        } else if (cardProgressScore(card) > cardProgressScore(clash)) {
          mergeCardContent(card, clash);
          profile.fsrsDeck[card.cardKey] = card;
        } else {
          mergeCardContent(clash, card);
        }
      }
      const after = JSON.stringify([card.reading, card.meaning, card.exampleJa, card.exampleReading || '',
        card.exampleKo, card.audio, card.categoryLabel, card.topicLabel,
        card.senseKey || '', card.cardKey || '']);
      if (before !== after) changedCards++;
    }
    if (changedCards) saveProfile();
    return changedCards;
  }

  function registerWord(entry) {
    if (!entry || !entry.word) return false;
    const word = String(entry.word).trim();
    if (!word) return false;
    // Cycle 65: enrich first (identity-filtered; may adopt an
    // explicit senseKey / unique reading), then look up the exact
    // variant. A different variant of the same headword is a new
    // card; a compatible legacy card is adopted and re-keyed.
    const enriched = enrichEntryContent({ ...entry, word });
    const key = deckKeyForEntry(enriched);
    let existing = cardForEntry(enriched);
    if (!existing) {
      // Cycle 478: remember whether this registration can finish
      // the 40-word beginner curriculum. Checking the transition
      // here covers the phone batch, seed-more, lessons, signs and
      // every other registration path exactly once.
      const beginnerBefore = beginnerWords().some((w) => w.word === word)
        ? getBeginnerTrack() : null;
      // Collecting implies seen; record it in the same save.
      if (!profile.seenWords || typeof profile.seenWords !== 'object') profile.seenWords = {};
      if (!profile.seenWords[key]) profile.seenWords[key] = Date.now();
      profile.fsrsDeck[key] = {
        word,
        cardKey: key,
        senseKey: senseKeyOf(enriched),
        reading: enriched.reading || '',
        meaning: enriched.meaning || '',
        exampleJa: enriched.exampleJa || '',
        exampleReading: enriched.exampleReading || '',
        exampleKo: enriched.exampleKo || '',
        source: enriched.source || '시부야 탐험',
        // Cycle 34: additive fields so review distractors can match
        // the card's category/topic without parsing the source label.
        categoryLabel: enriched.categoryLabel || parseSourceCategory(enriched.source) || '',
        topicLabel: enriched.topicLabel || '',
        // Cycle 35: grammar/keigo-expression/idiom cards are typed so
        // review modes and distractor pools can treat them separately
        // from vocab cards.
        cardType: inferCardType(enriched),
        audio: enriched.audio || null,
        stability: 0,
        difficulty: 5,
        reps: 0,
        lapses: 0,
        state: 'new',
        step: 0,
        lastReviewAt: null,
        // Cycle 15: new cards wait instead of flooding the due queue.
        // promoteQueuedWords() flips up to NEW_CARD_DAILY_LIMIT per day
        // to active/due; pre-cycle-15 cards have no queueState and stay
        // active exactly as before.
        queueState: 'waiting',
        queuedAt: new Date().toISOString(),
        queuePriority: queuePriorityForEntry(enriched),
        nextReviewAt: null
      };
      saveProfile();
      // Batch registration (starter deck, beginner next-five) passes
      // silent so five collection cards do not queue behind the phone;
      // the caller shows one summary instead.
      if (!entry.silent) {
        try {
          window.dispatchEvent(new CustomEvent('kotoba:new-word', {
            detail: { word, cardKey: key, reading: enriched.reading || '', meaning: enriched.meaning || '', source: enriched.source || '', deckCount: Object.keys(profile.fsrsDeck).length }
          }));
        } catch (e) { /* card is cosmetic; never break registration */ }
      }
      promoteQueuedWords();
      if (beginnerBefore && !beginnerBefore.complete
        && beginnerBefore.remaining === 1) {
        const beginnerAfter = getBeginnerTrack();
        if (beginnerAfter.complete) {
          try {
            window.dispatchEvent(new CustomEvent('kotoba:beginner-track-complete', {
              detail: {
                completed: true,
                collected: beginnerAfter.collected,
                total: beginnerAfter.total,
                stageTotal: beginnerAfter.stageTotal,
                word
              }
            }));
          } catch (e) { /* celebration is cosmetic; never break registration */ }
        }
      }
      return true;
    }
    // Already collected: backfill the seen mark once (identity key).
    markSeenWords(enriched);
    // Cycle 34: old-save cards gain category/topic when a later
    // registration path knows them (additive, schedule untouched).
    const cat = enriched.categoryLabel || parseSourceCategory(enriched.source);
    const typed = CARD_TYPES.includes(enriched.cardType) ? enriched.cardType : null;
    // Cycle 46: meeting a waiting card again through a more important
    // path (beginner track, daily words, a sign in the world) raises
    // its queue priority instead of leaving it behind bulk imports.
    const priority = queuePriorityForEntry(enriched);
    const priorityRaised = existing.queueState === 'waiting'
      && priority > (Number(existing.queuePriority) || 0);
    // Cycle 47: re-registering merges better content (reading,
    // containing example, line audio) instead of freezing whatever
    // the first registration happened to carry. Cycle 65: the merge
    // source is identity-filtered, and a legacy card whose identity
    // sharpens (sense/reading adopted) is re-keyed in place.
    const contentMerged = mergeCardContent(existing, enriched);
    let rekeyed = false;
    if (!senseKeyOf(existing) && senseKeyOf(enriched)) existing.senseKey = senseKeyOf(enriched);
    const sharpKey = deckKeyForEntry(existing);
    if (sharpKey && sharpKey !== cardKeyOf(existing)) {
      const oldKey = cardKeyOf(existing);
      if (profile.fsrsDeck[oldKey] === existing) delete profile.fsrsDeck[oldKey];
      const clash = profile.fsrsDeck[sharpKey];
      if (!clash) {
        existing.cardKey = sharpKey;
        profile.fsrsDeck[sharpKey] = existing;
      } else if (cardProgressScore(existing) > cardProgressScore(clash)) {
        mergeCardContent(existing, clash);
        existing.cardKey = sharpKey;
        profile.fsrsDeck[sharpKey] = existing;
      } else {
        mergeCardContent(clash, existing);
        existing = clash;
      }
      rekeyed = true;
    } else if (!existing.cardKey) {
      existing.cardKey = sharpKey;
      rekeyed = true;
    }
    if (contentMerged || rekeyed || (cat && !existing.categoryLabel)
      || (enriched.topicLabel && !existing.topicLabel)
      || (typed && existing.cardType !== typed) || priorityRaised) {
      if (cat && !existing.categoryLabel) existing.categoryLabel = cat;
      if (enriched.topicLabel && !existing.topicLabel) existing.topicLabel = enriched.topicLabel;
      if (typed && existing.cardType !== typed) {
        existing.cardType = typed;
        // Type is part of identity; keep the deck key in sync.
        const oldKey = cardKeyOf(existing);
        const typedKey = deckKeyForEntry(existing);
        if (typedKey !== oldKey) {
          if (profile.fsrsDeck[oldKey] === existing) delete profile.fsrsDeck[oldKey];
          existing.cardKey = typedKey;
          if (!profile.fsrsDeck[typedKey]) profile.fsrsDeck[typedKey] = existing;
          else mergeCardContent(profile.fsrsDeck[typedKey], existing);
        }
      }
      if (priorityRaised) existing.queuePriority = priority;
      saveProfile();
    }
    if (priorityRaised) promoteQueuedWords();
    return false;
  }

  // Cycle 15: promote waiting new cards to due, capped per KST day so a
  // big collection session cannot avalanche tomorrow's queue. Cards that
  // were already due (including every pre-cycle-15 card) are untouched.
  // Cycle 27: promotion also pauses while a due backlog fills today's
  // session — new inflow stops until the backlog drops below the
  // session cap, then only the freed slots are filled.
  // Cycle 46: the quota also respects the next week's forecast, and
  // the queue is priority-ordered (curriculum/world encounters first,
  // aging + miss bonus, FIFO tie-break) instead of pure FIFO.
  function promoteQueuedWords() {
    const today = toDateStr(new Date());
    if (!isPlainObject(profile.newCardPromotion) || profile.newCardPromotion.dateStr !== today) {
      profile.newCardPromotion = { dateStr: today, count: 0 };
    }
    // Cycle 96/97: getDueReviews() calls this on every parry/sign-quiz
    // generation. One deckReviewStats pass collects waiting cards and
    // every quota input; nothing waiting returns after that single
    // pass (date-reset side effect above preserved).
    const stats = deckReviewStats(new Date(), true);
    const waitingItems = stats.waitingItems;
    if (!waitingItems.length) return 0;
    const quota = workloadFromStats(new Date(), stats).promotionQuota;
    if (quota <= 0) return 0;
    const nowMs = Date.now();
    const missCounts = {};
    for (const e of (Array.isArray(profile.reviewLog) ? profile.reviewLog : [])) {
      if (e.correct === false) {
        const k = e.cardKey || e.word;
        missCounts[k] = (missCounts[k] || 0) + 1;
      }
    }
    const waiting = waitingItems
      .map((item) => ({
        item,
        score: queuePriorityOf(item, nowMs, missCounts[cardKeyOf(item)] || missCounts[item.word] || 0)
      }))
      .sort((a, b) => (b.score - a.score)
        || String(a.item.queuedAt || '').localeCompare(String(b.item.queuedAt || ''))
        || String(a.item.word || '').localeCompare(String(b.item.word || '')))
      .map((x) => x.item);
    if (!waiting.length) return 0;
    const nowIso = new Date().toISOString();
    let promoted = 0;
    for (const item of waiting) {
      if (promoted >= quota) break;
      item.queueState = 'active';
      item.promotedAt = nowIso;
      item.nextReviewAt = nowIso;
      promoted++;
    }
    if (promoted > 0) {
      profile.newCardPromotion.count += promoted;
      saveProfile();
    }
    return promoted;
  }

  function getWaitingCount() {
    return Object.values(profile.fsrsDeck)
      .filter((item) => !item.suspended && item.queueState === 'waiting').length;
  }
  function getSuspendedCount() {
    return Object.values(profile.fsrsDeck || {})
      .filter((item) => item && item.suspended).length;
  }
  function getLeechCount() {
    return Object.values(profile.fsrsDeck || {})
      .filter((item) => item && !item.suspended && leechDecision(item).leech).length;
  }
  // Cycle 277: cards eligible for review-ahead (see AHEAD core),
  // soonest due first, capped for one session.
  function getReviewAheadCards(limit) {
    const cap = Math.max(0, Math.floor(Number(limit) || getReviewSessionGoal()));
    const nowMs = Date.now();
    const ahead = [];
    for (const item of Object.values(profile.fsrsDeck || {})) {
      if (!item) continue;
      const dueMs = item.nextReviewAt ? cardDueMs(item) : NaN;
      if (reviewAheadDecision({ ...item, dueMs }, nowMs).ahead) {
        ahead.push({ item, dueMs });
      }
    }
    ahead.sort((a, b) => a.dueMs - b.dueMs);
    return ahead.slice(0, cap).map((x) => x.item);
  }
  function getReviewAheadCount() {
    return getReviewAheadCards(Number.MAX_SAFE_INTEGER).length;
  }
  // Cycle 283: shift every eligible due date by whole days (see
  // POSTPONE core). Preview counts without mutating so the UI can
  // say how many cards move before the player confirms.
  function getPostponePreview(days) {
    const d = normalizePostponeDays(days);
    if (!d) return { days: 0, count: 0 };
    const nowMs = Date.now();
    let count = 0;
    for (const item of Object.values(profile.fsrsDeck || {})) {
      if (!item) continue;
      const dueMs = item.nextReviewAt ? cardNextReviewMs(item) : NaN;
      if (postponeDecision({ ...item, dueMs }, d, nowMs).shift) count++;
    }
    return { days: d, count };
  }
  function postponeReviews(days) {
    const d = normalizePostponeDays(days);
    if (!d) return { ok: false, days: 0, shifted: 0 };
    const nowMs = Date.now();
    let shifted = 0;
    for (const item of Object.values(profile.fsrsDeck || {})) {
      if (!item) continue;
      const dueMs = item.nextReviewAt ? cardNextReviewMs(item) : NaN;
      const decision = postponeDecision({ ...item, dueMs }, d, nowMs);
      if (!decision.shift) continue;
      item.nextReviewAt = new Date(decision.newDueMs).toISOString();
      shifted++;
    }
    if (shifted > 0) saveProfile();
    return { ok: shifted > 0, days: d, shifted };
  }
  // Cycle 114: deck management. Suspend/resume flips one flag and
  // saves; the FSRS schedule (stability/due/step) is untouched, so
  // resuming a long-suspended card simply makes it due again.
  function setCardSuspended(keyOrEntry, suspended) {
    const key = resolveCardKey(keyOrEntry);
    const item = profile.fsrsDeck[key];
    if (!item) return null;
    const next = suspended === true;
    if (!!item.suspended !== next) {
      item.suspended = next;
      item.suspendedAt = next ? new Date().toISOString() : null;
      saveProfile();
    }
    return item;
  }
  // Search the player's own deck by word/reading/meaning/example/
  // source/category, optionally narrowed to one workload bucket.
  // Returns { total, cards } with cards capped for rendering; due
  // first, then waiting, then suspended, each by next review.
  function searchDeck(query, filter, limit) {
    const q = String(query || '').trim().toLowerCase();
    const bucket = ['due', 'waiting', 'suspended', 'leech'].includes(filter) ? filter : 'all';
    const cap = Math.max(1, Math.floor(Number(limit) || 30));
    const nowMs = Date.now();
    const bucketOf = (item) => item.suspended ? 'suspended'
      : item.queueState === 'waiting' ? 'waiting'
      : (!item.nextReviewAt || cardDueMs(item) <= nowMs) ? 'due' : 'scheduled';
    const rank = { due: 0, scheduled: 1, waiting: 2, suspended: 3 };
    const matched = [];
    for (const item of Object.values(profile.fsrsDeck || {})) {
      if (!item || !item.word) continue;
      const b = bucketOf(item);
      if (bucket === 'leech') {
        if (item.suspended || !leechDecision(item).leech) continue;
      } else if (bucket !== 'all' && b !== bucket) continue;
      if (q) {
        const hay = [item.word, item.reading, item.meaning, item.exampleJa,
          item.exampleKo, item.source, item.categoryLabel, item.topicLabel]
          .join(' ').toLowerCase();
        if (!hay.includes(q)) continue;
      }
      matched.push({ item, bucket: b,
        ms: item.nextReviewAt ? cardDueMs(item) : Number.MAX_SAFE_INTEGER });
    }
    matched.sort((a, b) => (bucket === 'leech'
        ? (leechDecision(b.item).lapses - leechDecision(a.item).lapses) : 0)
      || (rank[a.bucket] - rank[b.bucket])
      || (a.ms - b.ms)
      || String(a.item.word).localeCompare(String(b.item.word)));
    return { total: matched.length,
      cards: matched.slice(0, cap).map((x) => x.item) };
  }

  function isDueWord(wordKey) {
    const item = profile.fsrsDeck[resolveCardKey(wordKey)];
    if (!item || item.suspended || item.queueState === 'waiting') return false;
    return !item.nextReviewAt || cardDueMs(item) <= Date.now();
  }

  function getDueReviews() {
    promoteQueuedWords();
    const nowMs = Date.now();
    // Cycle 97: collect only due cards (the old map decorated every
    // card in the deck before filtering). Sort order is unchanged:
    // nextReviewAt ascending, missing date = 0, stable for ties.
    const due = [];
    for (const item of Object.values(profile.fsrsDeck || {})) {
      if (!item || item.suspended || item.queueState === 'waiting') continue;
      const ms = item.nextReviewAt ? cardDueMs(item) : 0;
      if (!item.nextReviewAt || ms <= nowMs) due.push({ item, ms });
    }
    due.sort((a, b) => a.ms - b.ms);
    return due.map((x) => x.item);
  }

  // Length-only callers (badges, guided CTA, session-complete counts)
  // skip collecting and sorting the due list entirely. Promotion
  // side effect is identical to getDueReviews().
  function getDueReviewCount() {
    promoteQueuedWords();
    const nowMs = Date.now();
    let count = 0;
    for (const item of Object.values(profile.fsrsDeck || {})) {
      if (!item || item.suspended || item.queueState === 'waiting') continue;
      if (!item.nextReviewAt || cardDueMs(item) <= nowMs) count++;
    }
    return count;
  }

  function getAllDeckWords() {
    return Object.values(profile.fsrsDeck);
  }
  function getAnkiExport() {
    return ankiExportText(Object.values(profile.fsrsDeck || {}));
  }
  // Cycle 280: add a player-typed word through the same
  // registration path as game content. registerWord returns true
  // only for a brand-new card; an already-collected word merges
  // (filling empty fields, never overwriting the player's or the
  // game's meaning) and reports added:false.
  function addCustomWord(input) {
    const decision = customWordDecision(input);
    if (!decision.ok) return { ok: false, error: decision.error, added: false };
    const added = registerWord(decision.entry);
    return { ok: true, error: '', added, word: decision.entry.word };
  }
  // Cycle 282: import a pasted list through the same path; each
  // card queues/merges exactly like a single custom word, and the
  // summary reports new vs already-in-deck vs invalid lines.
  function addCustomWords(text) {
    const parsed = customWordListDecision(text);
    let added = 0; let merged = 0;
    for (const entry of parsed.entries) {
      if (registerWord(entry)) added++; else merged++;
    }
    return { ok: parsed.entries.length > 0, added, merged,
      invalid: parsed.invalid, duplicates: parsed.duplicates,
      overflow: parsed.overflow, total: parsed.total };
  }
  // Cycle 281: fix a typo in a self-added card, or remove it.
  // Before this, a mistyped meaning was permanent: re-adding the
  // word merged without overwriting, and no delete existed. The
  // headword itself is the card identity, so it stays fixed
  // (delete + re-add renames); reading/meaning/example are
  // revalidated by the same decision as entry. Reading feeds the
  // deck key, so an edit may rekey the card — refused when the
  // new key would collide with a different existing card.
  function updateCustomWord(keyOrEntry, input) {
    const key = resolveCardKey(keyOrEntry);
    const item = profile.fsrsDeck[key];
    if (!item) return { ok: false, error: 'not-found', word: '' };
    if (!customCardDecision(item)) {
      return { ok: false, error: 'not-custom', word: item.word };
    }
    const decision = customWordDecision({ ...(input || {}), word: item.word });
    if (!decision.ok) return { ok: false, error: decision.error, word: item.word };
    const next = { ...item, reading: decision.entry.reading,
      meaning: decision.entry.meaning, exampleJa: decision.entry.exampleJa };
    const newKey = deckKeyForEntry(next);
    if (newKey !== key && profile.fsrsDeck[newKey]) {
      return { ok: false, error: 'duplicate', word: item.word };
    }
    item.reading = next.reading;
    item.meaning = next.meaning;
    item.exampleJa = next.exampleJa;
    if (newKey !== key) {
      delete profile.fsrsDeck[key];
      item.cardKey = newKey;
      profile.fsrsDeck[newKey] = item;
    }
    saveProfile();
    return { ok: true, error: '', word: item.word, key: newKey };
  }
  function deleteCustomWord(keyOrEntry) {
    const key = resolveCardKey(keyOrEntry);
    const item = profile.fsrsDeck[key];
    if (!item) return { ok: false, error: 'not-found', word: '' };
    if (!customCardDecision(item)) {
      return { ok: false, error: 'not-custom', word: item.word };
    }
    delete profile.fsrsDeck[key];
    saveProfile();
    return { ok: true, error: '', word: item.word };
  }

  // --- CYCLE 26 MULTI-MODE REVIEW ---
  function hashWord(str) {
    let h = 0;
    for (const ch of String(str || '')) h = ((h * 31) + ch.codePointAt(0)) >>> 0;
    return h;
  }
  function modeFeasible(card, mode) {
    if (!card) return false;
    // Cycle 35: grammar titles (reading = JLPT level) and keigo
    // expressions (meaning = lesson title) only make sense as flip
    // cards; idioms can be heard/reversed but not typed or clozed.
    const type = cardTypeOf(card);
    if (type === 'grammar' || type === 'keigo') return mode === 'recognition';
    if (type === 'idiom' && (mode === 'typing' || mode === 'cloze')) return false;
    if (mode === 'cloze') {
      return !!(card.exampleJa && (card.exampleJa.includes(card.word)
        || (card.reading && card.exampleJa.includes(card.reading))));
    }
    if (mode === 'typing') return !!(card.reading || card.word);
    if (mode === 'listening' || mode === 'reverse') return !!card.meaning;
    return true;
  }
  // Cycle 27 weakness focus: recent answer-log stats per mode/word.
  // Only the last 120 answers count, so the focus follows the player
  // as they improve instead of pinning an old weakness forever.
  function reviewLogStats() {
    const log = (Array.isArray(profile.reviewLog) ? profile.reviewLog : []).slice(-120);
    const byMode = {};
    const byWord = {};
    for (const e of log) {
      // Cycle 82: unscheduled correct answers do not dilute misses.
      if (e.scheduled === false && e.correct) continue;
      // Cycle 32: quiz-source entries count toward weak words but not
      // toward the focus mode — that stays a review-session mode.
      if (!e.source) {
        const m = byMode[e.mode] || (byMode[e.mode] = { mode: e.mode, seen: 0, correct: 0 });
        m.seen++; if (e.correct) m.correct++;
      }
      const statKey = e.cardKey || e.word;
      const w = byWord[statKey] || (byWord[statKey] = {
        word: e.word, cardKey: e.cardKey || '', seen: 0, correct: 0, misses: 0, lastMode: '', lastCorrect: true
      });
      w.seen++; if (e.correct) w.correct++; else w.misses++;
      w.lastMode = e.mode; w.lastCorrect = e.correct === true;
    }
    let focusMode = null;
    for (const m of Object.values(byMode)) {
      const accuracy = m.seen ? Math.round((m.correct / m.seen) * 100) : null;
      if (m.seen >= 5 && accuracy < 80
        && (!focusMode || accuracy < focusMode.accuracy
          || (accuracy === focusMode.accuracy && m.seen > focusMode.seen))) {
        focusMode = { ...m, accuracy, label: REVIEW_MODE_LABELS[m.mode] || m.mode };
      }
    }
    return { byMode, byWord, focusMode };
  }
  function weakScore(card, stats) {
    const w = stats.byWord[cardKeyOf(card)] || stats.byWord[card.word];
    let score = (card.lapses || 0) * 2;
    if (w) score += w.misses * 2 + (w.lastCorrect ? 0 : 2);
    return score;
  }
  // First encounter stays recognition (the player has not learned the
  // word yet). Afterwards: a word whose last attempt failed retries
  // that mode on alternate encounters (scaffold in between), a card
  // that keeps lapsing is pulled back to recognition/listening, the
  // weakest mode gets a deterministic ~40% share, and the rest rotate
  // by reps + a per-word offset so one session mixes modes.
  function chooseReviewMode(card) {
    if (!card || !(card.reps > 0)) return 'recognition';
    const stats = reviewLogStats();
    const wordStats = stats.byWord[cardKeyOf(card)] || stats.byWord[card.word];
    const scaffold = () => (modeFeasible(card, 'listening') ? 'listening' : 'recognition');
    if ((card.lapses || 0) >= 2 && (card.reps || 0) % 2 === 0) return scaffold();
    if (wordStats && !wordStats.lastCorrect && wordStats.seen % 2 === 1
      && modeFeasible(card, wordStats.lastMode)) {
      // Retry the failed mode — unless the card keeps lapsing and the
      // failed mode is a hard production mode; then scaffold first.
      if ((card.lapses || 0) >= 2
        && (wordStats.lastMode === 'typing' || wordStats.lastMode === 'reverse')) {
        return scaffold();
      }
      return wordStats.lastMode;
    }
    if (stats.focusMode && modeFeasible(card, stats.focusMode.mode)
      && hashWord(cardKeyOf(card) + '|' + (card.reps || 0)) % 5 < 2) {
      if ((card.lapses || 0) >= 2
        && (stats.focusMode.mode === 'typing' || stats.focusMode.mode === 'reverse')) {
        return scaffold();
      }
      return stats.focusMode.mode;
    }
    const start = (hashWord(cardKeyOf(card)) + (card.reps || 0)) % REVIEW_MODES.length;
    for (let i = 0; i < REVIEW_MODES.length; i++) {
      const mode = REVIEW_MODES[(start + i) % REVIEW_MODES.length];
      if (modeFeasible(card, mode)) return mode;
    }
    return 'recognition';
  }
  // Plan one bounded session from the due list (oldest first): pull
  // weak words up from a 2x candidate pool (max 40% of the session,
  // interleaved so the session does not open with a wall of failures)
  // and assign the weakest mode to at most 40% of feasible cards.
  // The rest keep due order and mode rotation — focus, not punishment.
  function planReviewSession(dueCards, goal) {
    const limit = Math.max(0, Math.floor(Number(goal) || getReviewSessionGoal()));
    const due = Array.isArray(dueCards) ? dueCards.filter(Boolean) : [];
    const stats = reviewLogStats();
    const pool = due.slice(0, Math.max(limit, limit * 2));
    const weakQuota = Math.ceil(limit * 0.4);
    const weakPool = pool
      .map((card, idx) => ({ card, idx, score: weakScore(card, stats) }))
      .filter((x) => x.score > 0)
      .sort((a, b) => (b.score - a.score) || (a.idx - b.idx))
      .slice(0, weakQuota);
    const weakWords = new Set(weakPool.map((x) => cardKeyOf(x.card)));
    const selected = [];
    const selectedWords = new Set();
    for (const x of weakPool) {
      selected.push(x.card); selectedWords.add(cardKeyOf(x.card));
    }
    for (const card of due) {
      if (selected.length >= limit) break;
      if (!selectedWords.has(cardKeyOf(card))) {
        selected.push(card); selectedWords.add(cardKeyOf(card));
      }
    }
    const weakSelected = selected.filter((c) => weakWords.has(cardKeyOf(c)));
    const restSelected = selected.filter((c) => !weakWords.has(cardKeyOf(c)));
    const queue = [];
    while (weakSelected.length || restSelected.length) {
      if (restSelected.length) queue.push(restSelected.shift());
      if (weakSelected.length) queue.push(weakSelected.shift());
      if (restSelected.length) queue.push(restSelected.shift());
    }
    const modesByWord = {};
    for (const card of queue) modesByWord[cardKeyOf(card)] = chooseReviewMode(card);
    let focusCount = 0;
    if (stats.focusMode) {
      const focusQuota = Math.ceil(limit * 0.4);
      const focusMode = stats.focusMode.mode;
      const candidates = queue
        .filter((card) => (card.reps || 0) > 0 && modeFeasible(card, focusMode)
          && !((card.lapses || 0) >= 2 && (focusMode === 'typing' || focusMode === 'reverse')))
        .sort((a, b) => weakScore(b, stats) - weakScore(a, stats));
      for (const card of candidates) {
        if (focusCount >= focusQuota) break;
        modesByWord[cardKeyOf(card)] = focusMode;
        focusCount++;
      }
      // Cards already on the focus mode beyond the quota keep it only
      // if they are weak words; otherwise rotate them back out so the
      // session stays mixed.
      for (const card of queue) {
        if (modesByWord[cardKeyOf(card)] === focusMode && !weakWords.has(cardKeyOf(card))
          && !candidates.slice(0, focusQuota).includes(card)) {
          const start = (hashWord(cardKeyOf(card)) + (card.reps || 0)) % REVIEW_MODES.length;
          for (let i = 0; i < REVIEW_MODES.length; i++) {
            const mode = REVIEW_MODES[(start + i) % REVIEW_MODES.length];
            if (mode !== focusMode && modeFeasible(card, mode)) {
              modesByWord[cardKeyOf(card)] = mode;
              break;
            }
          }
        }
      }
      focusCount = queue.filter((c) => modesByWord[cardKeyOf(c)] === focusMode).length;
    }
    return {
      queue,
      modesByWord,
      modesByCardKey: modesByWord,
      focusMode: stats.focusMode,
      focusCount,
      weakCount: weakWords.size,
      weakWords: [...weakWords]
    };
  }
  // Cycle 90: choice generation runs these pure string transforms
  // over the whole 3,920-entry pool for every review card (measured
  // 10-40ms per card on desktop, several frames on a phone). Cache
  // by input string; the datasets hold a few thousand distinct
  // readings/glosses, so the caps below never bite in practice.
  const normalizeKanaCache = new Map();
  function normalizeKana(text) {
    const key = String(text || '');
    let out = normalizeKanaCache.get(key);
    if (out === undefined) {
      out = key.trim().replace(/\s+/g, '')
        .replace(/[ァ-ヶ]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0x60));
      if (normalizeKanaCache.size > 20000) normalizeKanaCache.clear();
      normalizeKanaCache.set(key, out);
    }
    return out;
  }
  // Cycle 53: typing mode demanded kana, which a phone without a
  // Japanese keyboard cannot produce. Accept romaji (Hepburn and
  // Kunrei spellings) by converting to hiragana before grading;
  // kana already typed passes through, so mixed input works too.
  const ROMAJI_KANA = {
    a: 'あ', i: 'い', u: 'う', e: 'え', o: 'お',
    ka: 'か', ki: 'き', ku: 'く', ke: 'け', ko: 'こ',
    ga: 'が', gi: 'ぎ', gu: 'ぐ', ge: 'げ', go: 'ご',
    sa: 'さ', shi: 'し', si: 'し', su: 'す', se: 'せ', so: 'そ',
    za: 'ざ', ji: 'じ', zi: 'じ', zu: 'ず', ze: 'ぜ', zo: 'ぞ',
    ta: 'た', chi: 'ち', ti: 'ち', tsu: 'つ', tu: 'つ', te: 'て', to: 'と',
    da: 'だ', di: 'ぢ', du: 'づ', de: 'で', do: 'ど',
    na: 'な', ni: 'に', nu: 'ぬ', ne: 'ね', no: 'の',
    ha: 'は', hi: 'ひ', fu: 'ふ', hu: 'ふ', he: 'へ', ho: 'ほ',
    ba: 'ば', bi: 'び', bu: 'ぶ', be: 'べ', bo: 'ぼ',
    pa: 'ぱ', pi: 'ぴ', pu: 'ぷ', pe: 'ぺ', po: 'ぽ',
    ma: 'ま', mi: 'み', mu: 'む', me: 'め', mo: 'も',
    ya: 'や', yu: 'ゆ', yo: 'よ',
    ra: 'ら', ri: 'り', ru: 'る', re: 'れ', ro: 'ろ',
    wa: 'わ', wi: 'ゐ', we: 'ゑ', wo: 'を',
    kya: 'きゃ', kyu: 'きゅ', kyo: 'きょ',
    gya: 'ぎゃ', gyu: 'ぎゅ', gyo: 'ぎょ',
    sha: 'しゃ', shu: 'しゅ', sho: 'しょ',
    sya: 'しゃ', syu: 'しゅ', syo: 'しょ',
    ja: 'じゃ', ju: 'じゅ', jo: 'じょ',
    jya: 'じゃ', jyu: 'じゅ', jyo: 'じょ',
    zya: 'じゃ', zyu: 'じゅ', zyo: 'じょ',
    cha: 'ちゃ', chu: 'ちゅ', cho: 'ちょ',
    tya: 'ちゃ', tyu: 'ちゅ', tyo: 'ちょ',
    cya: 'ちゃ', cyu: 'ちゅ', cyo: 'ちょ',
    nya: 'にゃ', nyu: 'にゅ', nyo: 'にょ',
    hya: 'ひゃ', hyu: 'ひゅ', hyo: 'ひょ',
    bya: 'びゃ', byu: 'びゅ', byo: 'びょ',
    pya: 'ぴゃ', pyu: 'ぴゅ', pyo: 'ぴょ',
    mya: 'みゃ', myu: 'みゅ', myo: 'みょ',
    rya: 'りゃ', ryu: 'りゅ', ryo: 'りょ',
    fa: 'ふぁ', fi: 'ふぃ', fe: 'ふぇ', fo: 'ふぉ',
    va: 'ゔぁ', vi: 'ゔぃ', vu: 'ゔ', ve: 'ゔぇ', vo: 'ゔぉ',
    xa: 'ぁ', xi: 'ぃ', xu: 'ぅ', xe: 'ぇ', xo: 'ぉ',
    la: 'ぁ', li: 'ぃ', lu: 'ぅ', le: 'ぇ', lo: 'ぉ',
    xya: 'ゃ', xyu: 'ゅ', xyo: 'ょ', xwa: 'ゎ',
    lya: 'ゃ', lyu: 'ゅ', lyo: 'ょ', lwa: 'ゎ',
    xtsu: 'っ', xtu: 'っ', ltsu: 'っ', ltu: 'っ'
  };
  function romajiToKana(text) {
    const s = String(text || '').toLowerCase();
    let out = '';
    let i = 0;
    while (i < s.length) {
      const ch = s[i];
      if (ch === '-') { out += 'ー'; i++; continue; }
      if (ch === "'" || ch === '_') { i++; continue; }
      if (ch === 'n') {
        const next = s[i + 1] || '';
        // n' / n before a consonant or at the end is ん;
        // na/ni/nu/ne/no/nya... fall through to the table.
        if (next === "'" || next === '_') { out += 'ん'; i += 2; continue; }
        if (next === 'n') {
          // tennyuu/konnichiha: first n is ん, second starts the
          // next syllable. honn (nn at the end): one ん total.
          out += 'ん';
          i += /[aiueoy]/.test(s[i + 2] || '') ? 1 : 2;
          continue;
        }
        if (!/[aiueoy]/.test(next)) { out += 'ん'; i++; continue; }
      }
      // Sokuon: doubled consonant (gakkou) or tch (matcha).
      if (/[bcdfghjklmpqrstvwz]/.test(ch)
        && (s[i + 1] === ch || (ch === 't' && s.startsWith('ch', i + 1)))) {
        out += 'っ'; i++; continue;
      }
      let matched = false;
      for (const len of [4, 3, 2, 1]) {
        const kana = ROMAJI_KANA[s.slice(i, i + len)];
        if (kana) { out += kana; i += len; matched = true; break; }
      }
      if (!matched) { out += ch; i++; }
    }
    return out;
  }
  function checkTypedAnswer(card, answer) {
    if (!card) return false;
    const raw = String(answer || '').trim();
    if (!raw) return false;
    const given = normalizeKana(romajiToKana(raw));
    if (given && (given === normalizeKana(card.reading)
      || given === normalizeKana(card.word))) return true;
    // A few readings keep latin letters (ETCカード); accept the
    // reading typed as-is, case-insensitively.
    const flat = raw.replace(/\s+/g, '').toLowerCase();
    return flat === String(card.reading || '').replace(/\s+/g, '').toLowerCase()
      || flat === String(card.word || '').replace(/\s+/g, '').toLowerCase();
  }

  // Cycle 289: speaking practice. Listening, reading, typing, and
  // diary writing were covered, but the player never produced the
  // word aloud with any check. Pure verdict over the browser
  // recognizer's alternatives: exact word/reading (katakana folded,
  // punctuation stripped, homophone kana merged) or a sentence
  // containing it is a match, one kana off on a 3+ kana reading is
  // close, anything else is a miss. The verdict never touches the
  // FSRS rating — recognizer errors must not punish recall.
  /*SPEECH-CORE-START*/
  function speechNormalize(text) {
    return normalizeKana(String(text == null ? '' : text))
      .replace(/[\s、。！？!?・「」『』()（）"']/g, '')
      .replace(/づ/g, 'ず').replace(/ぢ/g, 'じ').replace(/を/g, 'お');
  }
  function speechEditDistance(a, b) {
    const x = [...a]; const y = [...b];
    let prev = y.map((_, j) => j + 1); prev.unshift(0);
    for (let i = 1; i <= x.length; i++) {
      const cur = [i];
      for (let j = 1; j <= y.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1,
          prev[j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1));
      }
      prev = cur;
    }
    return prev[y.length];
  }
  function speechPracticeDecision(card, alternatives) {
    const targetWord = speechNormalize(card && card.word);
    const targetReading = speechNormalize(card && card.reading);
    const targets = [targetWord, targetReading,
      targetReading.replace(/ー/g, '')].filter(Boolean)
      .filter((t, i, a) => a.indexOf(t) === i);
    const heardList = (Array.isArray(alternatives) ? alternatives : [])
      .map((a) => String(a && typeof a === 'object' ? a.transcript : a || '').trim())
      .filter(Boolean).slice(0, 5);
    if (!targets.length || !heardList.length) {
      return { verdict: 'empty', heard: heardList[0] || '' };
    }
    let best = null;
    for (const heard of heardList) {
      const norm = speechNormalize(heard);
      const bare = norm.replace(/ー/g, '');
      for (const target of targets) {
        if (norm === target || bare === target
            || (target.length >= 2 && norm.includes(target))) {
          return { verdict: 'match', heard };
        }
        const dist = speechEditDistance(bare, target.replace(/ー/g, ''));
        if (!best || dist < best.dist) best = { dist, heard, target };
      }
    }
    if (best && best.dist <= 1 && [...best.target].length >= 3) {
      return { verdict: 'close', heard: best.heard };
    }
    return { verdict: 'miss', heard: heardList[0] };
  }
  /*SPEECH-CORE-END*/
  function clozeExample(card) {
    if (!card || !card.exampleJa) return '';
    if (card.word && card.exampleJa.includes(card.word)) {
      return card.exampleJa.split(card.word).join('＿＿＿');
    }
    if (card.reading && card.exampleJa.includes(card.reading)) {
      return card.exampleJa.split(card.reading).join('＿＿＿');
    }
    return '';
  }
  // Cycle 34: deck cards historically stored only a display source
  // like "단어 (여행 & 교통)", so comparing categoryLabel === source
  // never matched and same-category distractors never happened.
  // Parse the parenthesised category back out (old saves included);
  // new cards also carry categoryLabel directly (registerWord).
  function parseSourceCategory(source) {
    const s = String(source || '').trim();
    const m = /\(([^()]*)\)\s*$/.exec(s);
    return m ? m[1].trim() : '';
  }
  function cardCategoryLabel(card) {
    if (!card) return '';
    return String(card.categoryLabel || '').trim()
      || parseSourceCategory(card.category)
      || parseSourceCategory(card.source)
      // Some registrations used the bare category label as source.
      || String(card.source || '').trim();
  }
  // Cycle 70: Korean glosses often list several senses
  // ("환승, 갈아타기"). Exact-string comparison missed pairs such as
  // 乗り継ぎ/乗換 that share one sense, so the shared sense could appear
  // as a distractor and also be correct. Parenthetical examples and
  // qualifiers are not senses; compare the remaining sense tokens.
  // Cycle 89: the same sense also appears in noun/verb/nominalised
  // dress ("개선" vs "개선하기", "조각" vs "조각하다", "정리 정돈" vs
  // "정리정돈") — 68 such groups across the datasets, and a synonym
  // distractor actually landed in 30/1690 sampled listening builds.
  // Normalise spacing, leading ~, and 하다/되다/이다/하기/함 endings
  // before comparing. Over-exclusion (감사 audit vs 감사함) only
  // shrinks a huge pool slightly; under-exclusion makes two answers.
  const glossSensesCache = new Map();
  function glossSenses(meaning) {
    const key = String(meaning || '');
    let out = glossSensesCache.get(key);
    if (out === undefined) {
      out = key
        .replace(/\([^)]*\)/g, ' ')
        .split(/[,/·;|／、]/)
        .map((sense) => sense.trim().replace(/\s+/g, '').replace(/[。.]$/, '')
          .replace(/^(~|〜)/, '').replace(/(하다|되다|이다|하기|함)$/, ''))
        .filter(Boolean);
      if (glossSensesCache.size > 20000) glossSensesCache.clear();
      glossSensesCache.set(key, out);
    }
    return out;
  }
  function glossesOverlap(a, b) {
    const senses = new Set(glossSenses(a));
    return glossSenses(b).some((sense) => senses.has(sense));
  }
  // Cycle 83: length is a tell. An idiom gloss is a full clause
  // while vocab glosses are short nouns, so idiom listening choices
  // drawn from the vocab pool had the answer as the strictly
  // longest choice 82% of the time (reverse 47%) — elimination by
  // length alone, no listening required. Order each distractor tier
  // by length distance to the answer (small seeded jitter so the
  // same nearest neighbours do not repeat every rep) so choices
  // share a length band; tier priority itself is unchanged.
  const codePointLengthCache = new Map();
  function codePointLength(text) {
    const key = String(text || '');
    let out = codePointLengthCache.get(key);
    if (out === undefined) {
      out = [...key].length;
      if (codePointLengthCache.size > 20000) codePointLengthCache.clear();
      codePointLengthCache.set(key, out);
    }
    return out;
  }
  // Cycle 92: optional top-k limit. Callers keep only the first few
  // distractors, but every tier was fully scored and sorted (the
  // review rest tier alone is ~3,000 entries; the vocab tier 852).
  // Scoring still walks the whole tier and consumes one rng() per
  // value in order, so seeded callers (buildReviewChoices) keep the
  // exact same scores, tie order, and downstream shuffle; only the
  // sort becomes a bounded insertion into the surviving prefix.
  function lengthMatchedOrder(values, answer, rng, textOf, limit) {
    const answerLen = codePointLength(answer);
    const rand = typeof rng === 'function' ? rng : Math.random;
    const text = typeof textOf === 'function' ? textOf : (v) => v;
    const list = values || [];
    const cap = Number.isFinite(limit)
      ? Math.max(0, Math.floor(limit)) : list.length;
    if (cap <= 0) {
      // Still consume the rng sequence a full ordering would.
      for (let i = 0; i < list.length; i++) rand();
      return [];
    }
    if (cap >= list.length) {
      return list
        .map((v) => ({
          v,
          score: Math.abs(codePointLength(text(v)) - answerLen) + rand() * 1.5
        }))
        .sort((a, b) => a.score - b.score)
        .map((x) => x.v);
    }
    const top = [];
    for (const v of list) {
      const score = Math.abs(codePointLength(text(v)) - answerLen) + rand() * 1.5;
      if (top.length >= cap && score >= top[top.length - 1].score) continue;
      // Insert after equal scores: stable, matching Array.sort.
      let pos = top.length;
      while (pos > 0 && top[pos - 1].score > score) pos--;
      top.splice(pos, 0, { v, score });
      if (top.length > cap) top.length = cap;
    }
    return top.map((x) => x.v);
  }
  // Cycle 92: encounter distractor tiers only need `needed` picks,
  // but exclusions (target, duplicate/overlapping meanings) are
  // known only while walking the ordered tier. Take a bounded
  // length-matched batch first and widen it only if exclusions ate
  // the batch; the final widening covers the whole tier, so the
  // pick count and exclusion rules match the full-order walk.
  function pickLengthMatchedDistractors(tier, answer, textOf, needed,
    isEligible, meaningOf, seenMeanings) {
    const picks = [];
    if (!tier || !tier.length || needed <= 0) return picks;
    const considered = new Set();
    let batchSize = Math.min(tier.length, Math.max(needed * 4, 12));
    while (picks.length < needed) {
      const ordered = lengthMatchedOrder(tier, answer, null, textOf, batchSize);
      for (const item of ordered) {
        if (considered.has(item)) continue;
        considered.add(item);
        if (!isEligible(item)) continue;
        const meaning = meaningOf(item);
        if (seenMeanings.has(meaning) || glossesOverlap(answer, meaning)) continue;
        seenMeanings.add(meaning);
        picks.push(item);
        if (picks.length >= needed) break;
      }
      if (picks.length >= needed || batchSize >= tier.length) break;
      batchSize = Math.min(tier.length, Math.max(batchSize * 2, batchSize + 12));
    }
    return picks;
  }
  // The review choice pool used to be vocab + deck only, so idiom
  // cards (and keigo/diary lesson vocab not yet in the deck) drew
  // distractors from a different gloss register entirely. The
  // canonical content index already holds every dataset's entries
  // with card types; flatten it (plus the deck) so same-type
  // distractors exist before the first idiom is ever collected.
  // Deferred datasets join the pool once loaded.
  // Cycle 90: flattening + deduping the canonical index cost ~10ms
  // and ran for every review card. Cache the canonical part keyed
  // by the content-index object (a dataset load replaces it); the
  // deck part is appended fresh each call so newly registered
  // cards join immediately. Callers only read pool entries.
  let choicePoolCache = null;
  function getReviewChoicePool() {
    const index = contentIndex();
    if (!choicePoolCache || choicePoolCache.index !== index) {
      const entries = [];
      const seen = new Set();
      for (const list of Object.values(index)) {
        for (const entry of list) {
          if (!entry || !entry.word || !entry.meaning) continue;
          // Cycle 111: canonical-only entries (nested grammar
          // patterns) refresh deck cards but stay out of the
          // distractor pool — recognition flips need no choices.
          if (entry.choicePool === false) continue;
          const key = [inferCardType(entry), entry.word,
            normalizedReading(entry.reading), senseKeyOf(entry) || '',
            entry.meaning].join('|');
          if (seen.has(key)) continue;
          seen.add(key);
          entries.push(entry);
        }
      }
      choicePoolCache = { index, entries, seen };
    }
    const pool = choicePoolCache.entries.slice();
    const deckSeen = new Set();
    for (const card of getAllDeckWords()) {
      if (!card || !card.word || !card.meaning) continue;
      const key = [inferCardType(card), card.word,
        normalizedReading(card.reading), senseKeyOf(card) || '',
        card.meaning].join('|');
      if (choicePoolCache.seen.has(key) || deckSeen.has(key)) continue;
      deckSeen.add(key);
      pool.push(card);
    }
    return pool;
  }
  // Per-entry derived fields buildReviewChoices needs for every
  // pool entry (type, category, normalised reading, gloss senses).
  // WeakMap keyed by the entry object, validated against the source
  // fields so a deck-content refresh that rewrites a card in place
  // cannot serve stale derivations.
  const choiceEntryCache = new WeakMap();
  function choiceEntryDerived(entry) {
    let d = choiceEntryCache.get(entry);
    if (!d || d.meaning !== entry.meaning || d.reading !== entry.reading
      || d.categoryLabel !== entry.categoryLabel
      || d.category !== entry.category || d.source !== entry.source
      || d.cardType !== entry.cardType) {
      d = {
        meaning: entry.meaning,
        reading: entry.reading,
        categoryLabel: entry.categoryLabel,
        category: entry.category,
        source: entry.source,
        cardType: entry.cardType,
        type: cardTypeOf(entry),
        cat: cardCategoryLabel(entry),
        normReading: entry.reading ? normalizeKana(entry.reading) : '',
        senses: glossSenses(entry.meaning)
      };
      choiceEntryCache.set(entry, d);
    }
    return d;
  }
  // Deterministic 4-choice set: same-topic, then same-category/source
  // distractors first, seeded by word+mode+reps so re-renders never
  // reshuffle under the player's finger. Answer position is seeded
  // too (cycle 23 lesson).
  function buildReviewChoices(card, mode, pool) {
    const field = mode === 'listening' ? 'meaning' : 'word';
    const answer = card ? card[field] : '';
    const seen = new Set([answer]);
    const cardCat = cardCategoryLabel(card);
    const sameTopic = [];
    const same = [];
    const sameType = [];
    const rest = [];
    const cardType = cardTypeOf(card);
    // Cycle 90: hoist the card-side derivations out of the pool
    // loop (glossSenses(card.meaning) alone ran ~3,920 times per
    // card) and read per-entry derivations from the WeakMap cache.
    // Iteration order, exclusions, and tier assignment are unchanged.
    const cardSenses = card && card.meaning
      ? new Set(glossSenses(card.meaning)) : null;
    const cardNormReading = field === 'meaning' && card && card.reading
      ? normalizeKana(card.reading) : null;
    for (const w of pool || []) {
      if (!w || !w[field] || seen.has(w[field])) continue;
      // Cycle 45 (P1-4) + cycle 70: never offer another correct
      // answer — a synonym or partially overlapping gloss in any
      // choice mode, or a homophone's meaning (same reading) in
      // listening mode.
      if (card && w.word && card.word && w.word === card.word) continue;
      const d = choiceEntryDerived(w);
      if (cardSenses && w.meaning
        && d.senses.some((sense) => cardSenses.has(sense))) continue;
      if (cardNormReading !== null && w.reading
        && d.normReading === cardNormReading) continue;
      seen.add(w[field]);
      // Cycle 35: same card type first — a grammar title must not
      // appear as a vocab word choice (and vice versa).
      if (d.type !== cardType) { rest.push(w[field]); continue; }
      if (card && card.topicLabel && w.topicLabel && w.topicLabel === card.topicLabel) {
        sameTopic.push(w[field]);
      } else if ((cardCat && d.cat && d.cat === cardCat)
        || (card && w.source && card.source && w.source === card.source)) same.push(w[field]);
      else sameType.push(w[field]);
    }
    const rng = createSeededRng(hashWord(cardKeyOf(card) + '|' + mode + '|' + (card.reps || 0)) || 1);
    const shuffle = (arr) => {
      const a = arr.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    };
    // Cycle 90: only the first 3 distractors survive, so once the
    // earlier tiers fill them the later tiers (rest alone is ~3,000
    // entries) need no scoring or sorting. Advance the seeded rng
    // by the skipped tier sizes so the shuffle below — and thus
    // the exact choices for a given card+mode+reps — is identical
    // to the pre-optimisation output.
    const distractors = [];
    for (const tier of [sameTopic, same, sameType, rest]) {
      if (distractors.length >= 3) {
        for (let i = 0; i < tier.length; i++) rng();
        continue;
      }
      for (const value of lengthMatchedOrder(tier, answer, rng, null, 3 - distractors.length)) {
        distractors.push(value);
      }
    }
    const choices = shuffle([answer].concat(distractors));
    return { choices, answer };
  }
  /*ACTIVE-CLOCK-CORE-START*/
  // Cycle 237: answer clocks are wall-clock (review card startedAt,
  // daily startedAt), so a phone call or app switch mid-question
  // counted as thinking time: >20s hidden capped a correct review
  // answer at Hard, and the daily share time inflated by the whole
  // absence. On resume, shift the start forward by the hidden span
  // (only the part after the clock started) so elapsed measures
  // time actually spent looking at the question.
  function activeClockShiftMs(hiddenAtMs, nowMs, startedAtMs) {
    if (!isFinite(hiddenAtMs) || !isFinite(nowMs) || !isFinite(startedAtMs)
        || hiddenAtMs <= 0 || startedAtMs <= 0) return 0;
    return Math.max(0, nowMs - Math.max(hiddenAtMs, startedAtMs));
  }
  /*ACTIVE-CLOCK-CORE-END*/
  // Rating calibration: the objective answer caps the self-rating.
  // Wrong = 1. Hint/reveal or a slow correct answer caps at 2. A normal
  // correct answer caps at 3; 4 is reserved for fast correct answers in
  // active modes (typing/listening/cloze/reverse), never for a flip.
  function calibratedRating(opts) {
    const o = opts || {};
    const self = Math.min(4, Math.max(1, Math.floor(Number(o.rating) || 3)));
    if (o.correct === false) return 1;
    // Cycle 37: a hint (incl. pre-flip pronunciation in recognition)
    // caps even self-assessed ratings — the recall was assisted.
    if (o.hintUsed) return Math.min(self, 2);
    if (o.correct !== true) {
      // Cycle 41: recognition is unverified self-assessment, so Easy
      // cannot graduate a new card 16 days out; slow answers cap at 2
      // like objective modes.
      let cap = 3;
      if (Number(o.elapsedMs) > 20000) cap = 2;
      return Math.min(self, cap);
    }
    let cap = 3;
    if (o.hintUsed) cap = 2;
    else if (Number(o.elapsedMs) > 20000) cap = 2;
    else if (o.mode && o.mode !== 'recognition' && Number(o.elapsedMs) > 0
      && Number(o.elapsedMs) <= 6000) cap = 4;
    return Math.min(self, cap);
  }
  function recordReviewAnswer(entry) {
    if (!entry || !entry.word) return null;
    if (!Array.isArray(profile.reviewLog)) profile.reviewLog = [];
    const rec = {
      word: entry.word,
      cardKey: typeof entry.cardKey === 'string' ? entry.cardKey : '',
      mode: REVIEW_MODES.includes(entry.mode) ? entry.mode : 'recognition',
      correct: entry.correct === true,
      rating: Math.min(4, Math.max(1, Math.floor(Number(entry.rating) || 1))),
      elapsedMs: Math.max(0, Math.floor(Number(entry.elapsedMs) || 0)),
      hintUsed: entry.hintUsed === true,
      source: QUIZ_SOURCE_LABELS[entry.source] ? entry.source : '',
      exposure: ['assisted', 'exposed'].includes(entry.exposure) ? entry.exposure : '',
      scheduled: entry.scheduled === true,
      counted: entry.counted !== false,
      at: new Date().toISOString()
    };
    profile.reviewLog.push(rec);
    if (profile.reviewLog.length > REVIEW_LOG_LIMIT) {
      profile.reviewLog = profile.reviewLog.slice(-REVIEW_LOG_LIMIT);
    }
    return rec;
  }
  // Weakness summary from the answer log: per-mode accuracy (only modes
  // with >=3 attempts are judged) and the words missed most recently /
  // most often, so the session-complete screen can name what to shore up.
  function getReviewWeakness() {
    const log = Array.isArray(profile.reviewLog) ? profile.reviewLog : [];
    const byMode = {};
    const byWord = {};
    for (const e of log) {
      // Cycle 45: an exposed correct answer (lesson just read) is not
      // a memory measurement — keep it out of accuracy/weakness. An
      // exposed miss stays: failing with the answer on screen is a
      // strong forgetting signal.
      if (e.exposure === 'exposed' && e.correct) continue;
      // Cycle 82: an unscheduled correct (waiting/seen/not-due log)
      // is not a memory measurement either; the miss still counts.
      if (e.scheduled === false && e.correct) continue;
      const key = e.source || e.mode;
      const m = byMode[key] || (byMode[key] = { mode: key, seen: 0, correct: 0 });
      m.seen++; if (e.correct) m.correct++;
      const statKey = e.cardKey || e.word;
      const w = byWord[statKey] || (byWord[statKey] = { word: e.word, cardKey: e.cardKey || '', seen: 0, correct: 0, lastAt: '' });
      w.seen++; if (e.correct) w.correct++;
      if (e.at > w.lastAt) w.lastAt = e.at;
    }
    const modes = Object.values(byMode).map((m) => ({
      ...m, label: QUIZ_SOURCE_LABELS[m.mode] || REVIEW_MODE_LABELS[m.mode] || m.mode,
      accuracy: m.seen ? Math.round((m.correct / m.seen) * 100) : null
    })).sort((a, b) => (a.accuracy - b.accuracy) || (b.seen - a.seen));
    const weakWords = Object.values(byWord)
      .filter((w) => w.seen - w.correct > 0)
      .map((w) => ({ ...w, misses: w.seen - w.correct,
        accuracy: Math.round((w.correct / w.seen) * 100) }))
      .sort((a, b) => (b.misses - a.misses) || (a.accuracy - b.accuracy)
        || String(b.lastAt).localeCompare(String(a.lastAt)))
      .slice(0, 5)
      // Cycle 118: enrich with the deck card so the weakness box can
      // show meaning + schedule state and jump into deck management.
      // A weak word whose card left the deck stays listed (inDeck
      // false) so the miss history is not silently dropped.
      .map((w) => {
        const card = (w.cardKey && profile.fsrsDeck[w.cardKey])
          || Object.values(profile.fsrsDeck).find((c) => c.word === w.word)
          || null;
        if (!card) return { ...w, inDeck: false };
        const dueMs = card.nextReviewAt ? new Date(card.nextReviewAt).getTime() : NaN;
        return {
          ...w,
          inDeck: true,
          cardKey: card.cardKey || w.cardKey,
          reading: card.reading || '',
          meaning: card.meaning || '',
          reps: card.reps || 0,
          lapses: card.lapses || 0,
          state: card.suspended ? 'suspended'
            : card.queueState === 'waiting' ? 'waiting'
            : (!card.nextReviewAt || dueMs <= Date.now()) ? 'due' : 'scheduled',
          nextReviewAt: card.nextReviewAt || null,
        };
      });
    const measured = log.filter((e) => !(e.exposure === 'exposed' && e.correct)
      && !(e.scheduled === false && e.correct));
    const total = measured.length;
    const correct = measured.filter((e) => e.correct).length;
    return {
      total, correct,
      accuracy: total ? Math.round((correct / total) * 100) : null,
      modes,
      weakestMode: modes.find((m) => m.seen >= 3) || null,
      weakWords
    };
  }

  // Cycle 266: review-rating undo. A misclick on 다시/쉬움 used to be
  // permanent — the FSRS schedule, answer log, weekly/daily counts and
  // reward all moved with no way back, so one fat-fingered tap could
  // bury a known card in relearning or push a forgotten one weeks out.
  // A review-session submit now snapshots the card and every counter it
  // is about to move; undoLastReview restores the card exactly, removes
  // the appended log entry, and subtracts the reward/count deltas
  // (clamped at zero, so currency spent in between is never resurrected
  // and rate→undo→rate nets exactly one reward). Only the latest
  // rating is undoable, and only while the card still matches its
  // post-submit state — an intervening quiz signal makes it 'changed'.
  let lastReviewUndo = null;
  function reviewUndoDecision(snap, currentCard) {
    if (!snap) return 'none';
    if (!currentCard) return 'changed';
    if (Number(currentCard.reps || 0) !== snap.postReps) return 'changed';
    if (String(currentCard.nextReviewAt || '') !== snap.postNextReviewAt) return 'changed';
    return 'undo';
  }
  function captureReviewUndo(wordKey, item, weeklyCounted) {
    return {
      wordKey,
      word: item.word,
      cardBefore: JSON.parse(JSON.stringify(item)),
      logRec: null,
      weeklyCounted: !!weeklyCounted,
      weekStart: profile.weeklyGoal ? profile.weeklyGoal.weekStart : '',
      dailyDateStr: profile.daily ? profile.daily.dateStr : '',
      dailyReviewBefore: profile.daily && profile.daily.progress
        ? Number(profile.daily.progress.REVIEW || 0) : 0,
      streakBefore: {
        lastStudyDate: profile.lastStudyDate || '',
        streakDays: Number(profile.streakDays || 0),
        streakFreezes: Number(profile.streakFreezes || 0),
        brokenStreak: profile.brokenStreak
          ? JSON.parse(JSON.stringify(profile.brokenStreak)) : null
      },
      reward: { xp: 0, stamps: 0, yen: 0 },
      postReps: 0,
      postNextReviewAt: ''
    };
  }
  function finishReviewUndo(snap) {
    const card = profile.fsrsDeck[snap.wordKey];
    snap.postReps = card ? Number(card.reps || 0) : 0;
    snap.postNextReviewAt = card ? String(card.nextReviewAt || '') : '';
    snap.postDailyDateStr = profile.daily ? profile.daily.dateStr : '';
    snap.postWeekStart = profile.weeklyGoal ? profile.weeklyGoal.weekStart : '';
    lastReviewUndo = snap;
  }
  function undoLastReview() {
    const snap = lastReviewUndo;
    const decision = reviewUndoDecision(snap,
      snap ? profile.fsrsDeck[snap.wordKey] : null);
    if (decision !== 'undo') {
      if (snap) lastReviewUndo = null;
      return { ok: false, reason: decision };
    }
    lastReviewUndo = null;
    profile.fsrsDeck[snap.wordKey] = snap.cardBefore;
    if (snap.logRec && Array.isArray(profile.reviewLog)) {
      // Identity first; save-sync merges can replace the log array with
      // cloned entries, so fall back to the newest content match.
      let idx = profile.reviewLog.indexOf(snap.logRec);
      if (idx < 0) {
        for (let i = profile.reviewLog.length - 1; i >= 0; i--) {
          const e = profile.reviewLog[i];
          if (e && e.at === snap.logRec.at && e.word === snap.logRec.word
            && e.cardKey === snap.logRec.cardKey
            && e.rating === snap.logRec.rating
            && e.mode === snap.logRec.mode) { idx = i; break; }
        }
      }
      if (idx >= 0) profile.reviewLog.splice(idx, 1);
    }
    if (snap.weeklyCounted && profile.weeklyGoal
      && profile.weeklyGoal.weekStart === snap.postWeekStart) {
      profile.weeklyGoal.reviews = Math.max(0,
        Number(profile.weeklyGoal.reviews || 0) - 1);
    }
    if (profile.daily && profile.daily.dateStr === snap.postDailyDateStr
      && profile.daily.progress) {
      const before = snap.dailyDateStr === snap.postDailyDateStr
        ? snap.dailyReviewBefore : 0;
      profile.daily.progress.REVIEW = Math.max(before,
        Number(profile.daily.progress.REVIEW || 0) - 1);
    }
    profile.xp = Math.max(0, Number(profile.xp || 0) - snap.reward.xp);
    profile.level = calculateLevel(profile.xp);
    profile.stamps = Math.max(0, Number(profile.stamps || 0) - snap.reward.stamps);
    profile.yen = Math.max(0, Number(profile.yen || 0) - snap.reward.yen);
    // Streak fields restore only if the submit actually moved them and
    // nothing else has since (lastStudyDate still at the post value).
    if (snap.streakBefore.lastStudyDate !== profile.lastStudyDate
      || snap.streakBefore.streakDays !== profile.streakDays
      || JSON.stringify(snap.streakBefore.brokenStreak)
        !== JSON.stringify(profile.brokenStreak || null)) {
      profile.lastStudyDate = snap.streakBefore.lastStudyDate;
      profile.streakDays = snap.streakBefore.streakDays;
      profile.streakFreezes = snap.streakBefore.streakFreezes;
      profile.brokenStreak = snap.streakBefore.brokenStreak;
    }
    saveProfile();
    return { ok: true, word: snap.word, wordKey: snap.wordKey };
  }

  // opts: { reward: false } = schedule-only light path for combat recall
  // (the fight already paid its own reward; no double ¥/XP/stamp).
  // opts: { onlyIfDue: true } = never touch the schedule of a card that
  // is not due, so repeat-farming a known word cannot inflate intervals.
  function submitReview(wordKey, rating, opts) {
    // Cycle 65: accepts an identity key, an entry/card object, or a
    // legacy headword (resolved to a unique/due variant).
    wordKey = resolveCardKey(wordKey);
    const item = profile.fsrsDeck[wordKey];
    if (!item) return null;
    if (item.suspended) return { item, reward: null, skipped: true, suspended: true };
    if (opts && opts.onlyIfDue && !isDueWord(wordKey)) {
      return { item, reward: null, skipped: true };
    }
    // Cycle 26: objective modes pass correct/elapsed/hint so the rating
    // is calibrated before scheduling, and the answer is logged for
    // weakness analysis. Plain calls (combat recall) behave as before.
    const effectiveRating = (opts && opts.mode)
      ? calibratedRating({ rating, mode: opts.mode, correct: opts.correct,
          elapsedMs: opts.elapsedMs, hintUsed: opts.hintUsed })
      : rating;
    // Cycle 70 learning-step graduation integrity. A learning step is
    // a timed measurement: rehearsing a not-yet-due card inside the
    // same review session (answer just revealed seconds earlier) is
    // practice, not evidence for advancing or graduating it. Likewise
    // an in-world quiz may advance an early step, but the final step
    // graduates only in the review session, where the card is due and
    // the mode/rating calibration applies. A miss still resets the
    // step at either boundary.
    const state = cardStateOf(item);
    const inSteps = state === 'learning' || state === 'relearning';
    const steps = state === 'learning' ? LEARNING_STEPS_MIN : RELEARNING_STEPS_MIN;
    const finalStep = inSteps
      && Math.max(0, Math.floor(Number(item.step) || 0)) >= steps.length - 1;
    const dueAtMs = item.nextReviewAt ? new Date(item.nextReviewAt).getTime() : NaN;
    const stepNotDue = inSteps && Number.isFinite(dueAtMs) && dueAtMs > Date.now();
    const earlyStepPractice = !!(opts && opts.reviewSession && stepNotDue
      && effectiveRating >= 2);
    const quizGraduationDeferred = !!(opts && opts.quizSignal
      && opts.correct === true && effectiveRating >= 3 && finalStep);
    // Cycle 79: an assisted correct answer (cues on screen, rating 2)
    // on a learning/relearning step used to take the FSRS Hard path —
    // same step, due pushed minutes later, difficulty up, no stability
    // gain — so repeated sign/chant hits kept deferring graduation.
    // Like the clean final-step case it is log-only evidence; the step
    // itself is measured in the due review session.
    const quizAssistedStepDeferred = !!(opts && opts.quizSignal
      && opts.correct === true && opts.exposure === 'assisted'
      && effectiveRating === 2 && inSteps);
    if (earlyStepPractice || quizGraduationDeferred || quizAssistedStepDeferred) {
      if ((quizGraduationDeferred || quizAssistedStepDeferred) && opts.mode) {
        recordReviewAnswer({ word: item.word, cardKey: wordKey, mode: opts.mode,
          correct: true, rating: effectiveRating, source: opts.source,
          elapsedMs: opts.elapsedMs, hintUsed: opts.hintUsed,
          exposure: opts.exposure });
        saveProfile();
      }
      return { item, reward: null, rating: effectiveRating, skipped: true,
        practiceOnly: earlyStepPractice,
        stepDeferred: earlyStepPractice,
        graduationDeferred: quizGraduationDeferred,
        assistedStepDeferred: quizAssistedStepDeferred };
    }
    // Cycle 79: early-miss compounding. Correct rehearsals of a
    // not-yet-due card are practice-only (cycle 77), but every wrong
    // rehearsal was submitted: three session-requeue misses took a
    // fresh card from S=3.17/D=5.28 to S=0.40/D=8.50 and logged three
    // weakness entries for one forgetting event. The first miss
    // (due or early) stamps the window; a not-due miss inside it is
    // practice-only — no FSRS move, no log, no weekly count — while a
    // due miss always submits as a real measurement.
    const nowMs = Date.now();
    const notDue = Number.isFinite(dueAtMs) && dueAtMs > nowMs;
    if (effectiveRating === 1 && notDue
      && Number(item.lastEarlyMissAt) > 0
      && nowMs - Number(item.lastEarlyMissAt) < EARLY_MISS_WINDOW_MS) {
      return { item, reward: null, rating: effectiveRating, skipped: true,
        practiceOnly: true, stepDeferred: true, earlyMissRepeat: true };
    }
    // Cycle 266: snapshot before anything moves (review session only).
    const undoSnap = (opts && opts.reviewSession)
      ? captureReviewUndo(wordKey, item, !opts || opts.weekly !== false)
      : null;
    // Cycle 35: session requeue re-submits learning-step transitions
    // with weekly:false so one card is not counted twice.
    if (!opts || opts.weekly !== false) recordWeeklyReview();
    if (opts && opts.mode) {
      const rec = recordReviewAnswer({ word: item.word, cardKey: wordKey, mode: opts.mode,
        correct: opts.correct === true
          || (opts.correct === undefined && effectiveRating >= 3),
        rating: effectiveRating, source: opts.source,
        elapsedMs: opts.elapsedMs, hintUsed: opts.hintUsed,
        exposure: opts.exposure, scheduled: true,
        counted: !opts || opts.weekly !== false });
      if (undoSnap) undoSnap.logRec = rec;
    }
    const now = new Date();
    const updated = calculateFSRS(item, effectiveRating, now,
      schedulingOptionsFor(wordKey, now));
    profile.fsrsDeck[wordKey] = { ...item, ...updated, cardKey: wordKey, senseKey: senseKeyOf(item),
      lastEarlyMissAt: effectiveRating === 1 ? nowMs : (Number(item.lastEarlyMissAt) || 0) };
    if (opts && opts.reward === false) {
      saveProfile();
      if (undoSnap) finishReviewUndo(undoSnap);
      return { item: profile.fsrsDeck[wordKey], reward: null, rating: effectiveRating,
        undoable: !!undoSnap };
    }
    const reward = awardReward({ xp: effectiveRating >= 3 ? 8 : 3, stamps: effectiveRating >= 3 ? 1 : 0, yen: 200, questType: 'REVIEW' });
    if (undoSnap) {
      undoSnap.reward = { xp: reward.xp || 0, stamps: reward.stamps || 0,
        yen: reward.yen || 0 };
      finishReviewUndo(undoSnap);
    }
    return { item: profile.fsrsDeck[wordKey], reward, rating: effectiveRating,
      undoable: !!undoSnap };
  }

  // Cycle 15 combat recall + cycle 32 quiz-signal unification.
  // Every quiz answer in play is a recall event:
  //  - due card: rating 3 (correct) / 1 (wrong), reward-free.
  //  - active but not due: a wrong answer is an early-forgetting
  //    lapse (rating 1 pulls the interval in); a correct answer only
  //    logs, so repeat-farming a known word cannot inflate intervals.
  //  - waiting card / uncollected word missed: register if needed and
  //    activate immediately, so today's review session includes it
  //    while the explanation is fresh (opts can limit this for
  //    multi-vocab signals like parry/diary to avoid deck flooding).
  //  - every outcome lands in the answer log tagged by source, so
  //    weak-word focus (cycle 27) sees misses from all of play.
  // Same word+source within 5 minutes is one signal (sign-quiz wrong
  // mashing, level-test retakes), not several.
  // Cycle 45 signal separation by answer exposure (opts.exposure):
  //  - 'clean' (default): pure recall (level test, dungeon quiz,
  //    death quiz, daily first try) — correct rating 3.
  //  - 'assisted': cues on screen (sign gloss choices, chant tokens,
  //    delivery gloss, post-hint retry) — correct caps at rating 2.
  //  - 'exposed': answer visible before answering (keigo/anime/diary
  //    lesson quiz; boss parry shows the quote/first line plus its
  //    Korean translation, cycle 58) — a
  //    correct answer only logs; the schedule does not move, so a due
  //    card stays due for a real review-session check. Registration
  //    of new words still happens.
  // A miss lapses/activates the same way at every exposure level:
  // failing with the answer visible is a strong forgetting signal.
  // Cycle 82: consume one of today's promotion slots for a specific
  // card (miss activation). Returns false when the workload
  // governor's quota is exhausted, so the card stays waiting.
  function tryConsumePromotionSlot() {
    const today = toDateStr(new Date());
    if (!isPlainObject(profile.newCardPromotion)
      || profile.newCardPromotion.dateStr !== today) {
      profile.newCardPromotion = { dateStr: today, count: 0 };
    }
    if (getReviewWorkload().promotionQuota <= 0) return false;
    profile.newCardPromotion.count += 1;
    return true;
  }
  function recordQuizOutcome(words, correct, source, opts) {
    const o = opts || {};
    const src = QUIZ_SOURCE_LABELS[source] ? source : 'combat';
    const exposure = ['assisted', 'exposed'].includes(o.exposure) ? o.exposure : 'clean';
    const correctRating = exposure === 'assisted' ? 2 : 3;
    const logRating = correct ? (exposure === 'exposed' ? 2 : correctRating) : 1;
    const logEntry = (word, cardKey) => ({ word, cardKey: cardKey || '', mode: 'recognition',
      correct: !!correct, rating: logRating, source: src,
      hintUsed: exposure !== 'clean', exposure });
    const list = (Array.isArray(words) ? words : [words]).filter(Boolean);
    const seenKeys = new Set();
    const results = [];
    const nowMs = Date.now();
    const log = Array.isArray(profile.reviewLog) ? profile.reviewLog : [];
    for (const entry of list) {
      const word = String((typeof entry === 'string' ? entry : entry.word) || '').trim();
      if (!word) continue;
      // Cycle 65: entry objects signal their exact variant; a bare
      // headword (chant token) signals whichever variant card exists
      // (due first), recorded under that card's identity key.
      let item = typeof entry === 'object' ? cardForEntry(entry) : anyCardForWord(word);
      if (!item && typeof entry === 'object' && entry.meaning && o.registerMissing !== false) {
        registerWord(entry);
        item = cardForEntry(entry);
      }
      const key = item ? cardKeyOf(item)
        : (typeof entry === 'object' ? deckKeyForEntry(entry) : word);
      if (seenKeys.has(key)) continue;
      seenKeys.add(key);
      const recent = log.some((e) => (e.cardKey ? e.cardKey === key : e.word === word)
        && e.source === src
        && e.at && nowMs - new Date(e.at).getTime() < QUIZ_SIGNAL_COOLDOWN_MS);
      if (recent) { results.push({ word, cardKey: key, action: 'cooldown' }); continue; }
      if (!item) {
        markSeenWords(entry);
        if (o.log !== false) {
          recordReviewAnswer(logEntry(word, typeof entry === 'object' ? key : ''));
          saveProfile();
        }
        results.push({ word, cardKey: key, action: 'seen' });
        continue;
      }
      // Cycle 114: a suspended card is out of rotation by player
      // choice — quiz encounters only log, never activate or lapse it.
      if (item.suspended) {
        if (o.log !== false) { recordReviewAnswer(logEntry(word, key)); saveProfile(); }
        results.push({ word, cardKey: key, action: 'suspended-logged' });
        continue;
      }
      // A just-registered missed word may auto-promote on register;
      // either way a reps-0 miss activates for today instead of
      // taking an FSRS lapse that would push it to tomorrow.
      if (item.queueState === 'waiting' || (!correct && !item.reps)) {
        // Cycle 82: miss activation used to bypass the workload
        // governor entirely — with today's quota exhausted a missed
        // waiting word still went active/due (11 due against a
        // 10-card session) and the promotion was never counted.
        // Activation now consumes a promotion slot; with none left
        // the card stays waiting (the miss log still raises its
        // queue priority) and promotes on a later day. An already-
        // active reps-0 card was counted when it was promoted.
        let activated = false;
        if (!correct && o.activateWaiting !== false) {
          if (item.queueState !== 'waiting' || tryConsumePromotionSlot()) {
            item.queueState = 'active';
            item.promotedAt = new Date().toISOString();
            item.nextReviewAt = item.promotedAt;
            activated = true;
          }
        }
        if (o.log !== false) {
          recordReviewAnswer(logEntry(word, key));
        }
        saveProfile();
        results.push({ word, cardKey: key,
          action: correct ? 'waiting-logged'
            : activated ? 'activated' : 'waiting-queued' });
        continue;
      }
      const due = isDueWord(key);
      if (correct && exposure === 'exposed') {
        // Recognition check only — schedule untouched (see header).
        if (o.log !== false) { recordReviewAnswer(logEntry(word, key)); saveProfile(); }
        results.push({ word, cardKey: key, action: 'exposed-logged', exposure });
      } else if (due || (!correct && o.lapseNotDue !== false)) {
        const res = submitReview(key, correct ? correctRating : 1,
          { reward: false, mode: 'recognition', correct: !!correct, source: src,
            hintUsed: exposure !== 'clean', exposure, quizSignal: true });
        const graduationDeferred = !!(res && res.graduationDeferred);
        const assistedStepDeferred = !!(res && res.assistedStepDeferred);
        const bond = (correct && due && !graduationDeferred && !assistedStepDeferred)
          ? addPetBond(1, { kind: 'combat' }) : null;
        results.push({ word, cardKey: key,
          action: graduationDeferred ? 'graduation-deferred'
            : assistedStepDeferred ? 'assisted-deferred' : 'reviewed',
          item: res && res.item, bond, exposure, graduationDeferred,
          assistedStepDeferred });
      } else {
        if (o.log !== false) {
          recordReviewAnswer(logEntry(word, key));
          saveProfile();
        }
        results.push({ word, cardKey: key, action: 'logged' });
      }
    }
    return results;
  }
  function submitCombatRecall(entry, correct, source, opts) {
    const results = recordQuizOutcome([entry], correct, source || 'combat', opts);
    return results[0] || null;
  }
  // Cycle 32: the single tested item of a keigo quiz — the vocab entry
  // the answer matches, else the answer expression itself.
  // Cycle 68: the old exact/includes match missed 〜-prefixed patterns
  // (〜と申します vs スズキと申します) and conjugated surfaces
  // (お待ちいただく vs 少々お待ちいただけますでしょうか), so 474/700
  // quizzes fell back to a card with no reading, the lesson title as
  // its meaning, and the lesson's first line as its example (only
  // 60/474 contained the answer). Match on surface candidates
  // (stripped pattern / dictionary stem, longest wins), and build the
  // fallback from the dialogue line that actually contains the
  // answer: aligned reading, containing example + its audio, and the
  // grammar explanation (else the line translation) as the meaning.
  function matchKeigoVocab(lesson, answer) {
    const ans = stripWordPrefix(answer);
    let best = null;
    for (const v of lesson.vocab || []) {
      if (!v || !v.word) continue;
      for (const cand of wordSurfaceCandidates(v)) {
        const surface = cand.surface;
        if (!surface || (surface.length < 2 && !/[一-龯]/.test(surface))) continue;
        let score = 0;
        if (ans === surface) score = 1000 + surface.length;
        else if (ans.includes(surface)) score = surface.length;
        else if (surface.includes(ans) && ans.length >= 2) score = ans.length;
        if (score && (!best || score > best.score)) best = { vocab: v, score };
      }
    }
    return best ? best.vocab : null;
  }
  function keigoQuizFallbackEntry(lesson, quiz) {
    if (!lesson || !quiz || !quiz.answer) return null;
    let answer = String(quiz.answer).trim();
    let gloss = '';
    if (!/[ぁ-んァ-ヶ一-龯]/.test(answer)) {
      // A Korean-gloss answer (拝見する의 뜻은? -> 보다/검토하다) is
      // not a Japanese headword; card the quoted term instead, with
      // the answer as its gloss. No quoted term -> no card at all.
      const quoted = [...String(quiz.question || '')
        .matchAll(/['「『]([^'」』]+)['」』]/g)]
        .map((m) => m[1].trim())
        .find((t) => /[ぁ-んァ-ヶ一-龯]/.test(t));
      if (!quoted) return null;
      gloss = answer;
      answer = quoted;
    }
    const rows = (lesson.dialogue || []).map((line, i) => ({
      ja: line.text, ko: line.translation, reading: line.pronunciation || '',
      audio: lesson.audioFiles ? lesson.audioFiles[i] : null
    }));
    const ex = pickExampleSentence({ word: answer }, rows);
    let reading = '';
    if (/^[ぁ-んァ-ヶー]+$/.test(answer.replace(/[、。！？\s]/g, ''))) {
      reading = answer.replace(/[、。！？\s]/g, '');
    } else {
      reading = deriveKeigoReading(lesson, { word: answer });
    }
    let meaning = gloss;
    if (!meaning) {
      const ans = stripWordPrefix(answer);
      const rule = (lesson.grammarPoints || []).find((g) => {
        const r = stripWordPrefix(g && g.rule);
        return r && r.length >= 2 && (ans === r || ans.includes(r) || r.includes(ans));
      });
      meaning = (rule && rule.explanation) || (ex && ex.ko) || lesson.title || '경어 표현';
    }
    return { word: answer, reading, meaning,
      exampleJa: ex ? ex.ja : '', exampleReading: ex ? ex.reading : '',
      exampleKo: ex ? ex.ko : '',
      audio: ex ? ex.audio : null, clearExample: !ex,
      source: `경어 (${lesson.title})`, cardType: 'keigo' };
  }
  function keigoQuizSrsWord(lesson, quiz) {
    if (!lesson || !quiz || !quiz.answer) return null;
    const vocab = matchKeigoVocab(lesson, String(quiz.answer));
    if (vocab) return keigoVocabEntry(lesson, vocab);
    return keigoQuizFallbackEntry(lesson, quiz);
  }

  // Cycle 37: one quiz question = one schedule signal. Pick the vocab
  // entry the question actually tests (longest match inside the correct
  // choice / answer texts); otherwise a representative entry, preferring
  // a due card, then a deck card, then the first entry. Registering the
  // rest of the lesson vocab stays a separate, schedule-free action.
  function pickQuizSignalWord(words, targetTexts, opts) {
    const list = (Array.isArray(words) ? words : []).filter((w) => w && w.word);
    if (!list.length) return null;
    const targets = (Array.isArray(targetTexts) ? targetTexts : [targetTexts])
      .filter((t) => typeof t === 'string' && t);
    let best = null;
    for (const w of list) {
      if (targets.some((t) => t === w.word || t.includes(w.word))) {
        if (!best || w.word.length > best.word.length) best = w;
      }
    }
    if (best) return best;
    // Cycle 79: strict callers (anime quiz/parry) get no signal word
    // when nothing in the vocab list is what the question tests —
    // the representative fallback lapsed/activated an unrelated card
    // on a miss while a correct answer only logged (asymmetric
    // contamination). 23/32 anime quizzes have no vocab[0] link and
    // 11/32 have no question/answer match at all.
    if (opts && opts.strict) return null;
    const byWord = lazyDeckIndex();
    const cards = list.map((w) => cardForEntryWithDeckIndex(w, byWord));
    const dueIdx = cards.findIndex((c) => c && isDueWord(cardKeyOf(c)));
    if (dueIdx >= 0) return list[dueIdx];
    const deckIdx = cards.findIndex((c) => !!c);
    return deckIdx >= 0 ? list[deckIdx] : list[0];
  }

  // --- BOOKMARKS ---
  function isBookmarked(type, id) {
    return profile.bookmarks.some((b) => b.type === type && b.id === id);
  }

  function toggleBookmark(item) {
    const idx = profile.bookmarks.findIndex((b) => b.type === item.type && b.id === item.id);
    if (idx >= 0) {
      profile.bookmarks.splice(idx, 1);
      saveProfile();
      return false;
    }
    profile.bookmarks.unshift({ ...item, savedAt: new Date().toISOString() });
    saveProfile();
    return true;
  }

  // --- DATABASE STORE (Loaded from game/data/*.json) ---
  const db = {
    loaded: false,
    allLoaded: false,
    vocabCategories: [],
    vocab: [],
    grammarCategories: [],
    grammar: [],
    idiomCategories: [],
    idioms: [],
    animeCategories: [],
    animeQuotes: [],
    keigo: [],
    diaries: [],
    wardrobe: [],
    osm: null,
    npcs: [],
    shops: []
  };

  async function fetchJson(url, priority) {
    // Background prefetch yields the network to gameplay/on-demand
    // requests (cycle 95); on-demand loads keep default priority.
    const res = priority ? await fetch(url, { priority }) : await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
    return res.json();
  }

  // --- LAZY DATA (cycle 7) ---
  // Boot JSON was 2.7MB raw / 664KB gzip, all blocking first paint via
  // Promise.all. Core (vocab/osm/npcs/shops/wardrobe, ~481KB raw) is all
  // the title screen, daily words and world build need. The rest
  // (keigo/diaries/grammar/idioms/anime, ~2.2MB raw) loads on idle after
  // core, or on demand via ensureData() at its entry points.
  // Cycle 489 (user feedback): kanji-reading quiz questions
  // ('徹底'의 읽기는?, 「掃除」의 읽는 법은?, 발음은?) are removed
  // from every quiz surface by filtering them out at data load.
  // Meaning/expression questions stay.
  const READING_QUIZ_RE = /읽기|읽는 법|발음|読み方/;
  function isReadingQuizQuestion(q) {
    return !!(q && typeof q.question === 'string' && READING_QUIZ_RE.test(q.question));
  }
  function dropReadingQuizzes(items) {
    for (const item of items || []) {
      if (!item) continue;
      if (Array.isArray(item.quiz)) item.quiz = item.quiz.filter((q) => !isReadingQuizQuestion(q));
      else if (isReadingQuizQuestion(item.quiz)) item.quiz = null;
    }
    return items;
  }
  const DATA_SOURCES = {
    vocab: { url: 'data/vocab.json', apply: (d) => { db.vocabCategories = d.categories || []; db.vocab = d.words || []; } },
    grammar: { url: 'data/grammar.json', apply: (d) => { db.grammarCategories = d.categories || []; db.grammar = d.items || []; } },
    idioms: { url: 'data/idioms.json', apply: (d) => { db.idiomCategories = d.categories || []; db.idioms = d.items || []; } },
    anime: { url: 'data/anime_quotes.json', apply: (d) => { db.animeCategories = d.categories || []; db.animeQuotes = dropReadingQuizzes(d.items || []); } },
    keigo: { url: 'data/keigo.json', apply: (d) => { db.keigo = dropReadingQuizzes(d || []); } },
    diaries: { url: 'data/diaries.json', apply: (d) => { db.diaries = dropReadingQuizzes(d || []); } },
    wardrobe: { url: 'data/wardrobe.json', apply: (d) => { db.wardrobe = d || []; } },
    osm: { url: 'data/shibuya_osm.json', fallback: null, apply: (d) => { db.osm = d; } },
    npcs: { url: 'data/shibuya_npcs.json', fallback: [], apply: (d) => { db.npcs = d || []; } },
    shops: { url: 'data/shibuya_shops.json', fallback: [], apply: (d) => { db.shops = d || []; } }
  };
  const CORE_DATA = ['vocab', 'wardrobe', 'osm', 'npcs', 'shops'];
  // Gameplay-relevant first, biggest last.
  const DEFERRED_DATA = ['anime', 'idioms', 'grammar', 'keigo', 'diaries'];
  const dataPromises = {};
  const dataLoaded = {};
  // Cycle 34: a failed fetch used to be marked loaded, so the empty
  // dataset was frozen for the whole session with no retry path.
  // Failures now stay unloaded (fallback data still applies so the
  // world degrades instead of breaking), are remembered here, and
  // any later ensureData()/init() call refetches them.
  const dataFailed = {};
  // Cycle 95: background prefetch used to rebuild the canonical
  // content index and rescan the whole deck after EVERY deferred
  // dataset (5x). Batch it: background loads only mark the refresh
  // pending; it runs once when the deferred set completes, on a
  // background failure, or when an on-demand ensureData() needs the
  // deck current.
  let deckRefreshPending = false;
  function flushDeckRefresh() {
    if (!deckRefreshPending) return;
    deckRefreshPending = false;
    contentIndexCache = null;
    try { refreshDeckContent(); } catch (e) { /* content only */ }
  }

  function loadData(name, opts) {
    if (dataLoaded[name]) return Promise.resolve(db);
    if (dataPromises[name]) return dataPromises[name];
    const src = DATA_SOURCES[name];
    if (!src) return Promise.resolve(db);
    const background = !!(opts && opts.background);
    dataPromises[name] = fetchJson(src.url, background ? 'low' : null)
      .then((data) => {
        src.apply(data);
        dataLoaded[name] = true;
        // Cycle 47: fresh canonical content refreshes existing cards.
        contentIndexCache = null;
        delete dataFailed[name];
        db.allLoaded = DEFERRED_DATA.every((n) => dataLoaded[n]);
        if (background && !db.allLoaded) deckRefreshPending = true;
        else { deckRefreshPending = true; flushDeckRefresh(); }
        window.dispatchEvent(new CustomEvent('kotoba:study-data-loaded', { detail: { name, db } }));
        return db;
      })
      .catch((err) => {
        console.warn(`KotobaStudy ${name} load warning:`, err);
        if ('fallback' in src) {
          try { src.apply(src.fallback); } catch (e) { /* keep prior state */ }
        }
        dataFailed[name] = true;
        db.allLoaded = DEFERRED_DATA.every((n) => dataLoaded[n]);
        flushDeckRefresh();
        window.dispatchEvent(new CustomEvent('kotoba:study-data-failed', {
          detail: { name, db, failed: Object.keys(dataFailed) }
        }));
        return db;
      })
      .then((result) => {
        // Settled: drop the cached promise so a failed dataset can
        // be retried by the next call (loaded ones short-circuit).
        delete dataPromises[name];
        return result;
      });
    return dataPromises[name];
  }

  // Await specific datasets before using them (learn tab, NPC lesson, ...).
  function ensureData() {
    const names = Array.prototype.slice.call(arguments).flat();
    return Promise.all(names.map((n) => loadData(n))).then(() => {
      flushDeckRefresh();
      return db;
    });
  }

  function isDataLoaded(name) {
    return !!dataLoaded[name];
  }

  function getFailedData() {
    return Object.keys(dataFailed);
  }

  // Retry whatever failed earlier this session. Core failures go
  // through init() so db.loaded/study-ready are re-evaluated; the
  // rest refetch directly. Resolves to db either way.
  function retryFailedData() {
    const failed = getFailedData();
    if (!failed.length) return Promise.resolve(db);
    if (failed.some((n) => CORE_DATA.includes(n))) return init();
    return ensureData(failed);
  }

  function scheduleDeferredPrefetch() {
    // Cycle 95: join boot-loader's shared idle queue at the
    // lowest priority (gameplay modules and mode-system warming go
    // first) and inherit its data-saver/2g policy — this queue used
    // to fetch ~2.2MB raw of JSON even under saveData. Wait for the
    // load event first so the module tasks are already queued ahead.
    // On-demand ensureData() still bypasses the queue at full
    // priority; a dataset already warming in the background is
    // shared via dataPromises.
    const enqueue = () => {
      const lazy = window.KotobaLazy;
      if (lazy && lazy.scheduleIdle) {
        // One queue task for the whole deferred set, loaded
        // sequentially at low fetch priority inside it: a separate
        // idle wait per dataset starved warming entirely on a busy
        // main thread (measured cycle 95).
        lazy.scheduleIdle(() => DEFERRED_DATA.reduce(
          (chain, name) => chain.then(() => loadData(name, { background: true })),
          Promise.resolve()), 60);
        return;
      }
      // Standalone fallback (no boot-loader): same connection policy.
      const conn = navigator.connection;
      if (conn && (conn.saveData || /2g/.test(conn.effectiveType || ''))) return;
      let i = 0;
      const step = () => {
        if (i >= DEFERRED_DATA.length) return;
        loadData(DEFERRED_DATA[i++], { background: true }).then(() => {
          if (window.requestIdleCallback) window.requestIdleCallback(step, { timeout: 10000 });
          else setTimeout(step, 600);
        });
      };
      if (window.requestIdleCallback) window.requestIdleCallback(step, { timeout: 10000 });
      else setTimeout(step, 1500);
    };
    if (document.readyState === 'complete') enqueue();
    else window.addEventListener('load', enqueue, { once: true });
  }

  // Core datasets without a fallback: without these the study layer
  // is empty, so init must not declare ready (cycle 34). Fallback
  // core data (osm/npcs/shops) degrades the world instead and still
  // counts as ready, with the failure kept for retry.
  const CRITICAL_DATA = CORE_DATA.filter((n) => !('fallback' in DATA_SOURCES[n]));
  let initPromise = null;
  let deferredScheduled = false;
  function init() {
    if (initPromise) return initPromise;
    initPromise = Promise.all(CORE_DATA.map(loadData)).then(() => {
      const failedCore = CORE_DATA.filter((n) => dataFailed[n]);
      const failedCritical = CRITICAL_DATA.filter((n) => dataFailed[n]);
      if (failedCritical.length) {
        // Do not freeze an empty study layer as "loaded": keep the
        // retry path open and tell the UI (title status + retry).
        db.loaded = false;
        initPromise = null;
        window.dispatchEvent(new CustomEvent('kotoba:study-load-failed', {
          detail: { db, failed: failedCore, critical: failedCritical }
        }));
        return db;
      }
      db.loaded = true;

      // Seed beginner stage 1 (greetings/requests) on the very first
      // run so the Review tab opens on usable Japanese. This used to
      // take vocab.slice(0, 4): ward-office paperwork (転入届・住民票・
      // マイナンバー) because society was the first category in data.
      if (Object.keys(profile.fsrsDeck).length === 0 && db.vocab.length > 0) {
        const starters = beginnerWords().slice(0, BEGINNER_STARTER_COUNT);
        starters.forEach((w) => registerWord({
          word: w.word,
          reading: w.reading,
          meaning: w.meaning,
          senseKey: w.senseKey,
          exampleJa: w.exampleJa,
          exampleReading: w.exampleReading || '',
          exampleKo: w.exampleKo,
          source: `입문 트랙 (${w.topicLabel})`,
          categoryLabel: w.categoryLabel,
          topicLabel: w.topicLabel,
          silent: true
        }));
      }

      promoteQueuedWords();
      window.dispatchEvent(new CustomEvent('kotoba:study-ready', { detail: db }));
      if (failedCore.length) {
        // Degraded but playable; a later init()/retry refetches the
        // failed fallback datasets instead of serving them empty.
        initPromise = null;
        window.dispatchEvent(new CustomEvent('kotoba:study-load-failed', {
          detail: { db, failed: failedCore, critical: [] }
        }));
      }
      if (!deferredScheduled) {
        deferredScheduled = true;
        scheduleDeferredPrefetch();
      }
      return db;
    }).catch((err) => {
      console.warn('KotobaStudy JSON load warning:', err);
      initPromise = null;
      window.dispatchEvent(new CustomEvent('kotoba:study-load-failed', {
        detail: { db, failed: getFailedData(), critical: CRITICAL_DATA.slice() }
      }));
      return db;
    });
    return initPromise;
  }

  // --- WORD OF THE DAY (from 왕왕일본어 wotd-logic.ts) ---
  function getWordOfTheDay(beginnerTrack) {
    if (!db.vocab.length) return null;
    // Early players get a basic word here instead of a random
    // advanced one; the shared daily-five quiz is unchanged.
    const beginner = beginnerTrack || getBeginnerTrack();
    const deckCount = Object.keys(profile.fsrsDeck || {}).length;
    const pool = beginner.total > 0 && !beginner.complete && deckCount <= beginner.total
      ? beginnerWords() : db.vocab;
    const seed = dateToSeed(new Date());
    const rng = createSeededRng(seed);
    const idx = Math.floor(rng() * pool.length);
    return pool[idx];
  }

  // --- GUIDED RECOMMENDATION CTA (Hick's Law from 왕왕일본어) ---
  // Cycle 92: phone home already computes the today plan (due
  // count, quests, weekly, beginner, daily words) for its checklist;
  // accept it here instead of recomputing every leg a second time
  // in the same render. Standalone callers keep the old behavior.
  function getGuidedRecommendation(opts) {
    const plan = opts && opts.plan ? opts.plan : null;
    const dueCount = plan ? plan.dueCount : getDueReviewCount();
    if (profile.brokenStreak) {
      return {
        icon: 'flame',
        badge: '스트릭 복구 긴급 퀘스트',
        title: `단어 ${profile.brokenStreak.needed - profile.brokenStreak.repairedCount}개 복습하고 ${profile.brokenStreak.previousDays}일 스트릭 복구`,
        action: 'review'
      };
    }
    if (dueCount > 0) {
      return {
        icon: 'repeat',
        badge: '오늘의 복습 세션 · FSRS 최적 타이밍',
        title: `오늘의 복습 ${Math.min(getReviewSessionGoal(), dueCount)}개 시작하기`,
        action: 'review'
      };
    }
    // Cycle 36: claimable rewards (daily quests + weekly goal) come
    // before the level test — one tap, and the weekly claim used to
    // be invisible outside the review tab.
    const quests = plan ? plan.quests : getTodayQuests();
    const claimable = quests.find((q) => q.done && !q.claimed);
    const weekly = plan ? plan.weekly : getWeeklyGoal();
    if (claimable || weekly.claimable) {
      const count = quests.filter((q) => q.done && !q.claimed).length
        + (weekly.claimable ? 1 : 0);
      return {
        icon: 'gift',
        badge: '보상 수령 대기',
        title: claimable
          ? `「${claimable.title}」 등 보상 ${count}개 수령하기`
          : `주간 목표 보상 수령하기 (스탬프 ${weekly.reward.stamps} · ¥${weekly.reward.yen.toLocaleString()})`,
        action: 'home',
        questId: claimable ? claimable.id : null
      };
    }
    const beginner = plan ? plan.beginner : getBeginnerTrack();
    const deckCount = Object.keys(profile.fsrsDeck || {}).length;
    if (beginner.total > 0 && !beginner.complete
      && (!profile.levelTestResult || deckCount <= beginner.total)) {
      return {
        icon: 'book',
        badge: `입문 기초 ${beginner.collected}/${beginner.total} · ${beginner.stage}/${beginner.stageTotal}단계`,
        title: `${beginner.nextTopicLabel} 다음 단어 ${Math.min(BEGINNER_BATCH_SIZE, beginner.remaining)}개 모으기`,
        action: 'learn-basics'
      };
    }
    if (!profile.levelTestResult) {
      return {
        icon: 'bolt',
        badge: '1분 실전 감각 진단',
        title: '내 일본어 레벨 측정하고 시부야 난이도 맞추기',
        action: 'level-test'
      };
    }
    // Cycle 58: daily words are reachable in-game now (phone row /
    // daily dialog), so the guided CTA can recommend them. After
    // review/claims/beginner/level-test so onboarding order holds.
    const dailyWords = plan ? plan.dailyWords : readDailyWordsProgress();
    if (dailyWords.answered < dailyWords.total) {
      return {
        icon: 'star',
        badge: `오늘의 단어 ${dailyWords.answered}/${dailyWords.total} · 전원 같은 5개`,
        title: '오늘의 단어 마저 풀고 공유 그리드 완성하기',
        action: 'daily-words'
      };
    }
    // Cycle 109: recommend the specific next lesson (lowest
    // completion type, first incomplete by level) and open its
    // modal directly, instead of always dumping the player on the
    // keigo list — diaries had no other entry point at all.
    const nextLesson = getNextLesson();
    if (nextLesson) {
      return {
        icon: 'book',
        badge: `다음 레슨 · ${nextLesson.label} ${nextLesson.done}/${nextLesson.total} 완료`,
        title: nextLesson.title,
        action: 'next-lesson',
        lessonKind: nextLesson.kind,
        lessonId: nextLesson.id
      };
    }
    return {
      icon: 'chat',
      badge: '레슨 전체 완료',
      title: '경어·일기·애니 레슨을 모두 마쳤어요. 시부야를 자유롭게 탐험해요',
      action: 'learn-keigo'
    };
  }

  // --- DYNAMIC GAME QUIZ & SCENARIO GENERATORS ---
  function pickRandom(arr) {
    if (!arr || !arr.length) return null;
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  // Cycle 23 quiz integrity: every choice in a quiz carries the SAME
  // label/tag format (no '정답 ·' / '문법 포인트' / '言霊 COUNTER'-only
  // markers), options are shuffled at render time on every path, and
  // distractors come from the same topic/category first so elimination
  // by category no longer solves the question. Same headword (e.g. the
  // two パンフレット entries) and same meaning are always excluded, so
  // a distractor can never also be correct.
  function pickVocabDistractors(target, n) {
    const seenMeanings = new Set([target.meaning]);
    const tiers = [
      db.vocab.filter((w) => w.topicId && w.topicId === target.topicId),
      db.vocab.filter((w) => w.category === target.category),
      db.vocab
    ];
    const picks = [];
    for (const tier of tiers) {
      if (picks.length >= n) break;
      // Cycle 83: length-matched order, same tell as review choices.
      // Cycle 92: bounded batch instead of sorting the whole tier.
      picks.push(...pickLengthMatchedDistractors(
        tier, target.meaning, (w) => w.meaning, n - picks.length,
        (w) => !!w && w.id !== target.id && w.word !== target.word,
        (w) => w.meaning, seenMeanings));
    }
    return picks;
  }

  function pickIdiomDistractors(target, n) {
    const seenMeanings = new Set([target.actualMeaning]);
    const tiers = [
      db.idioms.filter((x) => x.categoryLabel === target.categoryLabel),
      db.idioms
    ];
    const picks = [];
    for (const tier of tiers) {
      if (picks.length >= n) break;
      picks.push(...pickLengthMatchedDistractors(
        tier, target.actualMeaning, (i) => i.actualMeaning, n - picks.length,
        (x) => !!x && x.id !== target.id && x.idiom !== target.idiom,
        (x) => x.actualMeaning, seenMeanings));
    }
    return picks;
  }

  // Cycle 652: the keigo retry button promises a different
  // question ("다른 문제로 다시 도전"), but a plain random redraw
  // repeated the just-failed question one time in three on the
  // 200 three-quiz lessons -- with its answer already revealed.
  // Pick an offset of 1..count-1 from the current index so the
  // retry question always differs when another one exists.
  function pickDifferentQuizIndex(count, currentIndex, randomValue) {
    const n = Math.floor(Number(count) || 0);
    if (n <= 0) return -1;
    if (n === 1) return 0;
    const r = Number.isFinite(randomValue)
      ? Math.min(Math.max(randomValue, 0), 0.999999999)
      : Math.random();
    const cur = Math.floor(Number(currentIndex));
    if (!(cur >= 0 && cur < n)) return Math.floor(r * n);
    return (cur + 1 + Math.floor(r * (n - 1))) % n;
  }

  // Shuffle a stored option list without mutating the source data;
  // returns the new options plus the tracked answer index.
  function shuffledOptions(options, answerIndex) {
    const tagged = options.map((opt, idx) => ({ opt, correct: idx === answerIndex }));
    const mixed = shuffle(tagged);
    return {
      options: mixed.map((t) => t.opt),
      answerIndex: mixed.findIndex((t) => t.correct)
    };
  }

  // Cycle 653: an anime-quote retry reshuffled with no guarantee,
  // so the revealed answer stayed in the same slot one time in
  // four (identical layout one in twenty-four) and the retry could
  // be passed by position recall -- the diary (651) and keigo
  // (652) surfaces already guard their layouts; anime was the
  // residual. Reshuffle, and if the answer lands back in its
  // previous slot, swap it to a randomly picked different slot.
  function reshuffledOptions(options, answerIndex, previousAnswerIndex) {
    const result = shuffledOptions(options, answerIndex);
    const n = result.options.length;
    const prev = Math.floor(Number(previousAnswerIndex));
    if (n > 1 && prev >= 0 && prev < n && result.answerIndex === prev) {
      const target = pickDifferentQuizIndex(n, prev, Math.random());
      const opts = result.options.slice();
      [opts[prev], opts[target]] = [opts[target], opts[prev]];
      return { options: opts, answerIndex: target };
    }
    return result;
  }

  // Cycle 656: keigo paid its full first-completion reward only on
  // a first-try pass (cycle 30), but the anime (yen 800) and diary
  // (yen 600) modals paid full after a failed attempt had already
  // revealed every answer and the retry merely recalled it. One
  // shared decision: full reward needs a first completion with no
  // prior failed attempt in this modal session; anything else
  // takes the bounded lesson-repeat decay plan. Completion itself
  // still records either way (keigo precedent).
  /*LESSON-FULL-REWARD-CORE-START*/
  function lessonFullRewardDecision(firstCompletion, failedAttempts) {
    return firstCompletion === true
      && !(Number(failedAttempts) > 0);
  }
  // Cycle 664: the failed-attempt counts above lived in modal
  // locals (keigo/anime/diary) or a module Map (codex), so closing
  // the modal -- or reloading, for codex -- reset them while the
  // lesson was still uncompleted, and the retry that merely
  // recalled the revealed answer paid the full first-completion
  // reward again. Persist fails per kind:id until first
  // completion clears them; the effective count is the max of the
  // persisted and in-modal counts so neither path can undercount.
  function lessonQuizFailKey(kind, id) {
    const k = typeof kind === 'string' ? kind.trim().slice(0, 40) : '';
    const i = (typeof id === 'string' || typeof id === 'number')
      ? String(id).trim().slice(0, 80) : '';
    return k && i ? k + ':' + i : '';
  }
  function effectiveLessonWrongCount(persisted, local) {
    const p = Number(persisted) > 0 ? Math.floor(Number(persisted)) : 0;
    const l = Number(local) > 0 ? Math.floor(Number(local)) : 0;
    return Math.max(p, l);
  }
  /*LESSON-FULL-REWARD-CORE-END*/
  function lessonQuizFailCount(kind, id) {
    const key = lessonQuizFailKey(kind, id);
    if (!key || !isPlainObject(profile.lessonQuizFails)) return 0;
    return Number(profile.lessonQuizFails[key]) || 0;
  }
  function noteLessonQuizFail(kind, id) {
    const key = lessonQuizFailKey(kind, id);
    if (!key) return 0;
    if (!isPlainObject(profile.lessonQuizFails)) profile.lessonQuizFails = {};
    profile.lessonQuizFails[key] = (Number(profile.lessonQuizFails[key]) || 0) + 1;
    saveProfile();
    return profile.lessonQuizFails[key];
  }
  function clearLessonQuizFails(kind, id) {
    const key = lessonQuizFailKey(kind, id);
    if (key && isPlainObject(profile.lessonQuizFails)
      && profile.lessonQuizFails[key]) {
      delete profile.lessonQuizFails[key];
    }
  }
  // Cycle 666: sign dialogue and the ougi chip modal reroll a fresh
  // question/sentence on reopen, and their wrong counts were modal
  // locals -- wrong pick, close, reopen, flawless pass paid the
  // full reward (sign yen 1000 / chant yen 600) as if no elimination
  // had happened, and reloading reset it too. A wrong pick now
  // records a persisted pending fail (lessonQuizFails kind:pending,
  // same sanitize as cycle 664); the next pass/completion on that
  // surface consumes it and claims only the decayed tier, once.
  function pendingQuizFailCount(kind) {
    return lessonQuizFailCount(kind, 'pending');
  }
  function notePendingQuizFail(kind) {
    return noteLessonQuizFail(kind, 'pending');
  }
  function consumePendingQuizFails(kind) {
    const n = pendingQuizFailCount(kind);
    if (n > 0) clearLessonQuizFails(kind, 'pending');
    return n;
  }

  // Cycle 30: keigo quizzes (700) carry no explanation field, so the
  // modal could only say right/wrong and let players guess again.
  // Build the explanation from the lesson's own data: the grammar
  // point whose rule actually appears in the answer (not always
  // grammarPoints[0]), a matching vocab gloss, and the dialogue line
  // that uses the answer in context.
  // Cycle 108: that only covered 429/700 — reading/meaning quizzes put
  // the target word in the QUESTION ('徹底'의 읽기는?) and a kana or
  // Korean answer, so answer-string matching found nothing and 271
  // quizzes fell back to a generic core-expression line (or, after a
  // wrong pick, no explanation at all). Now also match the quoted
  // term in the question against vocab (word/reading/meaning),
  // grammar rules, and dialogue lines, match vocab by reading and by
  // answer core, and honor an authored quiz.explanation when present.
  function keigoQuizExplanation(lesson, quiz, chosen) {
    if (!lesson || !quiz || !quiz.answer) return '';
    // Cycle 184: translate each assembled part before joining, so the
    // English pack's template patterns match whole parts (the joined
    // string is one DOM text node and would only get fragments).
    const T = (str) => (typeof window !== 'undefined' && window.KotobaI18n)
      ? window.KotobaI18n.t(str) : str;
    const answer = String(quiz.answer);
    const question = String(quiz.question || '');
    const parts = [];
    if (chosen && chosen !== answer) {
      parts.push(T(`「${chosen}」는 이 상황(${T(lesson.title || '경어')})에서는 맞지 않습니다.`));
    }
    parts.push(T(`정답은 「${answer}」입니다.`));
    if (quiz.explanation) {
      parts.push(T(String(quiz.explanation)));
      return parts.join(' ');
    }
    const baseCount = parts.length;
    const ruleParts = (rule) => String(rule || '')
      .split(/[〜～~・、，。\s]+/)
      .map((s) => s.replace(/[()（）]/g, ''))
      .filter((s) => s.length >= 2);
    let best = null;
    let bestScore = 0;
    for (const g of lesson.grammarPoints || []) {
      let score = 0;
      for (const part of ruleParts(g.rule)) {
        if (answer.includes(part)) score = Math.max(score, 3 + Math.min(part.length, 6) / 10);
        else if (question.includes(part)) score = Math.max(score, 1);
      }
      if (score > bestScore) { bestScore = score; best = g; }
    }
    if (best && bestScore >= 1) parts.push(`${best.rule} — ${T(best.explanation)}`);
    const answerCore = answer.replace(/^[〜～~]+/, '');
    const vocab = (lesson.vocab || []).find((v) => v.word && (
      v.word === answer || answer.includes(v.word)
      || (answerCore.length >= 2 && v.word.includes(answerCore))
      || (v.reading && v.reading === answer)));
    if (vocab && !(best && bestScore >= 3)) {
      parts.push(T(`「${vocab.word}」${vocab.reading ? `(${vocab.reading})` : ''}는 ${T(vocab.meaning)}라는 뜻입니다.`));
    }
    const line = (lesson.dialogue || []).find((l) => l.text
      && (l.text.includes(answer) || (answerCore.length >= 2 && l.text.includes(answerCore))));
    if (line && line.text !== answer) {
      parts.push(T(`대화 예: 「${line.text}」${line.translation ? ` (${T(line.translation)})` : ''}`));
    }
    if (parts.length === baseCount) {
      // Nothing matched the answer itself: the target term is quoted
      // in the question. Match it against the lesson's own data.
      const terms = [...question.matchAll(/[「『'‘’"]([^」』'‘’"]{1,40})[」』'‘’"]/g)]
        .map((m) => m[1].trim()).filter(Boolean);
      for (const term of terms) {
        const core = term.replace(/^[〜～~]+/, '');
        const v = (lesson.vocab || []).find((x) => x.word && (
          x.word === term || x.word === core
          || (core.length >= 2 && (x.word.includes(core) || core.includes(x.word)))
          || (x.meaning && (x.meaning === term
            || x.meaning.split(/[,/]/).map((s) => s.trim()).includes(term)))));
        if (v) {
          parts.push(T(`「${v.word}」${v.reading ? `(${v.reading})` : ''}는 ${T(v.meaning)}라는 뜻입니다.`));
          break;
        }
        const g = (lesson.grammarPoints || []).find((x) => core.length >= 2
          && ruleParts(x.rule).some((p) => core.includes(p) || p.includes(core)));
        if (g) { parts.push(`${g.rule} — ${T(g.explanation)}`); break; }
        const l = (lesson.dialogue || []).find((x) => x.text && core.length >= 2 && x.text.includes(core));
        if (l) {
          parts.push(T(`대화 예: 「${l.text}」${l.translation ? ` (${T(l.translation)})` : ''}`));
          break;
        }
      }
    }
    if (parts.length === baseCount && lesson.grammarPoints && lesson.grammarPoints[0]) {
      const g = lesson.grammarPoints[0];
      parts.push(T(`이 레슨의 핵심 표현 ${g.rule} — ${T(g.explanation)}`));
    }
    // Cycle 290: always close with the lesson's key words (reading
    // derived like the vocab chips) and grammar points, so the
    // explanation teaches the words/grammar behind the answer.
    const extras = quizExplanationExtras(
      (lesson.vocab || []).map((v) => ({
        word: v.word,
        reading: v.reading || deriveKeigoReading(lesson, v),
        meaning: v.meaning
      })),
      (lesson.grammarPoints || []).filter((g) => !(best && g === best)));
    if (extras) parts.push(extras);
    return parts.join(' ');
  }

  // Cycle 15 due-weighted prompts: half of sign-quiz / parry prompts are
  // drawn from due cards first (seen/collected when nothing is due), so
  // review actually happens inside play instead of by coincidence. The
  // other half keeps the old random mix for new-word discovery.
  function pickWeightedVocabTarget() {
    if (Math.random() >= 0.5 || db.vocab.length < 4) return null;
    const dueKeys = new Set(getDueReviews().map((i) => cardKeyOf(i)));
    const byWord = lazyDeckIndex();
    const duePool = db.vocab.filter((w) => {
      const c = cardForEntryWithDeckIndex(w, byWord);
      return c && dueKeys.has(cardKeyOf(c));
    });
    if (duePool.length) return pickRandom(duePool);
    const seenPool = db.vocab.filter((w) => cardForEntryWithDeckIndex(w, byWord) || isSeenWord(w));
    return seenPool.length ? pickRandom(seenPool) : null;
  }

  function makeVocabSignQuiz(target, showPitch) {
    const distractors = pickVocabDistractors(target, 3);
    // Cycle 23: identical label on every choice; staged hint (topic
    // first, example translation only after a wrong pick — 69% of
    // example translations contain the answer meaning verbatim).
    const choices = shuffle([
      { jp: target.meaning, kr: target.categoryLabel, correct: true, reply: `해독 완료! 「${target.word}(${target.reading})」 = ${target.meaning}${target.exampleJa ? ` 예문: ${target.exampleJa} (${target.exampleKo})` : ''} (복습 덱 등록!)` },
      // Cycle 31: wrong reply must not reveal the answer (it made
      // click-anything -> read answer -> click answer a guaranteed
      // 3-click farm). The explanation stays on the correct reply.
      ...distractors.map((d) => ({ jp: d.meaning, kr: d.categoryLabel, correct: false, reply: '오답! 힌트를 보고 다시 골라 보세요.' }))
    ]);
    return {
      kind: 'billboard',
      speaker: `AI WANGWANG // ${target.categoryLabel}`,
      hint: `주제 힌트: ${target.topicLabel || target.categoryLabel}`,
      hintAfterWrong: `예문 힌트: ${target.exampleKo}`,
      jpHtml: `${buildRubyHtml(target.word, target.reading, showPitch)}<br><small style="font-size:calc(12px * var(--ui-font-scale, 1));color:#94a3b8">${buildRubyHtml(target.exampleJa, target.exampleReading, showPitch)}</small>`,
      tts: target.reading || target.word,
      kr: '오염된 시부야 간판의 정확한 한국어 뜻은?',
      choices,
      srsWord: {
        word: target.word,
        reading: target.reading,
        meaning: target.meaning,
        senseKey: senseKeyOf(target),
        exampleJa: target.exampleJa,
        exampleReading: target.exampleReading || '',
        exampleKo: target.exampleKo,
        source: `간판 해독 (${target.categoryLabel})`,
        categoryLabel: target.categoryLabel,
        topicLabel: target.topicLabel
      }
    };
  }

  function getSignQuiz() {
    if (!db.loaded) return null;
    const showPitch = profile.pitchAccentOn;

    const weighted = pickWeightedVocabTarget();
    if (weighted) return makeVocabSignQuiz(weighted, showPitch);

    const roll = Math.random();
    // 45% Topic Vocab, 30% Confusing Grammar, 25% Idioms
    if (roll < 0.45 && db.vocab.length >= 4) {
      return makeVocabSignQuiz(pickRandom(db.vocab), showPitch);
    }

    if (roll < 0.75 && db.grammar.length > 0) {
      const levelFilter = db.grammar.filter((g) => g.level === profile.jlptLevel || g.level === '공통');
      const g = pickRandom(levelFilter.length ? levelFilter : db.grammar);
      const choices = g.quiz.options.map((opt, idx) => ({
        jp: opt,
        kr: '선택지',
        correct: idx === g.quiz.answerIndex,
        reply: idx === g.quiz.answerIndex
          ? `정확합니다! ${g.quiz.explanation} ${quizExplanationExtras(vocabInTexts([g.quiz.question, g.quiz.options[g.quiz.answerIndex]]), [{ rule: g.title, explanation: g.coreDifference || g.summary }])}`
          : '아쉬워요! 힌트를 보고 다시 골라 보세요.'
      }));
      return {
        kind: 'billboard',
        speaker: `GRAMMAR SCAN // ${g.level} · ${g.title}`,
        hint: g.tip || g.summary,
        jpHtml: annotateKanjiHtml(g.quiz.question, showPitch),
        tts: (g.quiz.question || '').replace(/\[([^|]+)\|([^\]]+)\]/g, '$2'),
        kr: g.summary,
        choices: shuffle(choices),
        srsWord: {
          word: g.title,
          reading: g.level,
          meaning: g.summary,
          exampleJa: g.comparisonPoints[0] ? g.comparisonPoints[0].exampleJa.replace(/\[([^|]+)\|[^\]]+\]/g, '$1') : '',
          exampleReading: g.comparisonPoints[0] ? g.comparisonPoints[0].exampleJa.replace(/\[([^|]+)\|([^\]]+)\]/g, '$2') : '',
          exampleKo: g.comparisonPoints[0] ? g.comparisonPoints[0].exampleKo : '',
          source: '헷갈리는 문법', cardType: 'grammar'
        }
      };
    }

    if (db.idioms.length >= 4) {
      const idm = pickRandom(db.idioms);
      const distractors = pickIdiomDistractors(idm, 3);
      const choices = shuffle([
        { jp: idm.actualMeaning, kr: idm.categoryLabel, correct: true, reply: `관용구 정화 완료! 「${idm.idiom}(${idm.reading})」 = ${idm.actualMeaning} (직역: ${idm.literalMeaning})${idm.exampleJa ? ` 예문: ${idm.exampleJa} (${idm.exampleKo})` : ''}` },
        ...distractors.map((d) => ({ jp: d.actualMeaning, kr: d.categoryLabel, correct: false, reply: '오답! 직역 힌트를 보고 다시 골라 보세요.' }))
      ]);
      return {
        kind: 'billboard',
        speaker: `IDIOM DECODE // ${idm.categoryLabel}`,
        hint: `직역 힌트: "${idm.literalMeaning}"`,
        jpHtml: `${buildRubyHtml(idm.idiom, idm.reading, showPitch)}`,
        tts: idm.reading || idm.idiom,
        kr: '이 일본어 관용구의 실제 의미는?',
        choices,
        srsWord: {
          word: idm.idiom,
          reading: idm.reading,
          meaning: idm.actualMeaning,
          exampleJa: idm.exampleJa,
          exampleReading: idm.exampleReading || '',
          exampleKo: idm.exampleKo,
          source: `관용구 (${idm.categoryLabel})`, cardType: 'idiom'
        }
      };
    }

    return null;
  }

  function getVenueKeigoLesson(venue) {
    if (!db.keigo.length) return null;
    const pool = db.keigo.filter((l) => l.venue === venue);
    const candidates = pool.length ? pool : db.keigo;
    const uncompleted = candidates.filter((l) => !profile.completed.keigo.includes(l.id));
    return pickRandom(uncompleted.length ? uncompleted : candidates);
  }

  // Cycle 96: keigo quiz/voiced pools are pure functions of the
  // loaded dataset; filtering all 300 lessons twice per parry
  // generation was pure waste. Cache by dataset array identity
  // (a reload replaces the array; length/endpoints validated too,
  // same pattern as the cycle-92 difficulty bands).
  let keigoPoolCache = null;
  function keigoPools() {
    const all = db.keigo || [];
    if (!keigoPoolCache || keigoPoolCache.all !== all
      || keigoPoolCache.length !== all.length
      || keigoPoolCache.first !== all[0]
      || keigoPoolCache.last !== all[all.length - 1]) {
      keigoPoolCache = {
        all,
        length: all.length,
        first: all[0],
        last: all[all.length - 1],
        quiz: all.filter((l) => l.quiz && l.quiz.length),
        voiced: all.filter((l) => l.audioFiles && l.audioFiles.length && l.quiz && l.quiz.length)
      };
    }
    return keigoPoolCache;
  }

  // Cycle 96: word -> parry sources index. A source can only match
  // the due/seen predicates if one of its vocab entries shares a
  // headword with a due/collected/seen word (card resolution and
  // seen marks are both headword-keyed), so the forced scan only
  // needs to run its exact original predicate over candidate
  // sources. Candidates are returned in pool order, so the matched
  // set — and the uniform pick over it — is identical to the full
  // scan; sources with no overlapping headword are never touched.
  // Headword segment of an identity key, without parseCardKey's
  // full five-segment decode (candidate building touches every
  // deck/seen key, so the cheap extraction matters).
  function cardKeyWord(key) {
    const parts = String(key || '').split('|');
    if (parts.length !== 5 || parts[0] !== 'v1') return '';
    try { return decodeURIComponent(parts[2]); } catch (e) { return ''; }
  }
  // Seen-fallback candidate headwords: every deck card word (plus
  // identity-key words for hand-built decks) and every seen mark's
  // word. Card words never mutate after registration and seen marks
  // only accumulate, so the set is cached against deck/seen object
  // identity + sizes + endpoint keys; any registration, mark, or
  // profile replacement rebuilds it.
  let seenCandidateCache = null;
  function seenCandidateWords() {
    const deck = profile.fsrsDeck || {};
    const seen = profile.seenWords || {};
    const deckKeys = Object.keys(deck);
    const seenKeys = Object.keys(seen);
    const cache = seenCandidateCache;
    if (cache && cache.deck === deck && cache.seen === seen
      && cache.deckSize === deckKeys.length
      && cache.seenSize === seenKeys.length
      && cache.deckFirst === deckKeys[0]
      && cache.deckLast === deckKeys[deckKeys.length - 1]
      && cache.seenFirst === seenKeys[0]
      && cache.seenLast === seenKeys[seenKeys.length - 1]) {
      return cache.words;
    }
    const words = new Set();
    for (const key of deckKeys) {
      const card = deck[key];
      const word = String((card && card.word) || '').trim();
      if (word) words.add(word);
      const keyWord = cardKeyWord(key);
      if (keyWord) words.add(keyWord);
    }
    for (const key of seenKeys) {
      words.add(cardKeyWord(key) || key);
    }
    seenCandidateCache = {
      deck, seen,
      deckSize: deckKeys.length, seenSize: seenKeys.length,
      deckFirst: deckKeys[0], deckLast: deckKeys[deckKeys.length - 1],
      seenFirst: seenKeys[0], seenLast: seenKeys[seenKeys.length - 1],
      words
    };
    return words;
  }
  let parrySourceIndexCache = null;
  function parryCandidateSources(candidateWords) {
    const animePool = db.animeQuotes || [];
    const keigoPool = keigoPools().quiz;
    let cache = parrySourceIndexCache;
    if (!cache || cache.animePool !== animePool || cache.keigoPool !== keigoPool
      || cache.animeLength !== animePool.length
      || cache.keigoLength !== keigoPool.length
      || cache.animeFirst !== animePool[0]
      || cache.keigoFirst !== keigoPool[0]) {
      const byWord = new Map();
      const add = (words, kind, idx) => {
        for (const v of words || []) {
          const word = String((v && v.word) || '').trim();
          if (!word) continue;
          let slot = byWord.get(word);
          if (!slot) { slot = { anime: new Set(), keigo: new Set() }; byWord.set(word, slot); }
          slot[kind].add(idx);
        }
      };
      animePool.forEach((q, i) => add(q.vocabulary, 'anime', i));
      keigoPool.forEach((l, i) => add(l.vocab, 'keigo', i));
      cache = {
        animePool, keigoPool,
        animeLength: animePool.length, keigoLength: keigoPool.length,
        animeFirst: animePool[0], keigoFirst: keigoPool[0],
        byWord
      };
      parrySourceIndexCache = cache;
    }
    const animeIdx = new Set();
    const keigoIdx = new Set();
    for (const word of candidateWords) {
      const slot = cache.byWord.get(word);
      if (!slot) continue;
      for (const i of slot.anime) animeIdx.add(i);
      for (const i of slot.keigo) keigoIdx.add(i);
    }
    return {
      anime: [...animeIdx].sort((a, b) => a - b).map((i) => animePool[i]),
      keigo: [...keigoIdx].sort((a, b) => a - b).map((i) => keigoPool[i])
    };
  }

  function getBossParryChallenge() {
    const showPitch = profile.pitchAccentOn;
    // Cycle 15: with 50% probability force a source (anime quote / keigo
    // lesson) that contains a due word, else a seen/collected word.
    let forced = null;
    // Cycle 96: with an empty deck and no seen marks the forced scan
    // cannot match anything, yet it was the most expensive parry
    // case (~5.8ms/call headless: due scan + seen scan over all
    // 332 sources). Skip it; the random branch below is unchanged.
    const hasDeckOrSeen = Object.keys(profile.fsrsDeck || {}).length > 0
      || Object.keys(profile.seenWords || {}).length > 0;
    if (hasDeckOrSeen && Math.random() < 0.5) {
      const dueCards = getDueReviews();
      const dueKeys = new Set(dueCards.map((i) => cardKeyOf(i)));
      const dueWords = new Set(dueCards.map((i) => i.word));
      const hasWord = (words, pred) => (words || []).some((v) => pred(v));
      // Lazy deck index + per-call entry memo: the due scan and the
      // seen fallback resolve the same anime entries twice.
      let byWord = null;
      const lazyByWord = () => (byWord || (byWord = deckCardsByWord()));
      const cardMemo = new Map();
      const cardFor = (v) => {
        let c = cardMemo.get(v);
        if (c === undefined) {
          c = cardForEntryWithDeckIndex(v, lazyByWord);
          cardMemo.set(v, c);
        }
        return c;
      };
      const dueCandidateWords = new Set();
      for (const card of dueCards) {
        const word = String((card && card.word) || '').trim();
        if (word) dueCandidateWords.add(word);
        const keyWord = cardKeyWord(cardKeyOf(card));
        if (keyWord) dueCandidateWords.add(keyWord);
      }
      const dueCandidates = parryCandidateSources(dueCandidateWords);
      const dueSources = [
        ...dueCandidates.anime.filter((q) => hasWord(q.vocabulary, (v) => {
            const c = cardFor(v);
            return c && dueKeys.has(cardKeyOf(c));
          }))
          .map((q) => ({ type: 'anime', item: q })),
        ...dueCandidates.keigo.filter((l) => hasWord(l.vocab, (v) => dueWords.has(v.word)))
          .map((l) => ({ type: 'keigo', item: l }))
      ];
      if (dueSources.length) {
        forced = pickRandom(dueSources);
      } else {
        const seenPred = (v) => !!(cardFor(v) || isSeenWord(v));
        const seenCandidates = parryCandidateSources(seenCandidateWords());
        const seenSources = [
          ...seenCandidates.anime.filter((q) => hasWord(q.vocabulary, seenPred))
            .map((q) => ({ type: 'anime', item: q })),
          ...seenCandidates.keigo.filter((l) => hasWord(l.vocab, seenPred))
            .map((l) => ({ type: 'keigo', item: l }))
        ];
        if (seenSources.length) forced = pickRandom(seenSources);
      }
    }
    if ((forced && forced.type === 'anime')
      || (!forced && db.animeQuotes.length > 0 && Math.random() < 0.65)) {
      const q = forced ? forced.item : pickRandom(db.animeQuotes);
      const opts = q.quiz.options.map((opt, idx) => ({
        tag: '言霊 COUNTER',
        jp: opt,
        correct: idx === q.quiz.correctIndex
      }));
      return {
        bossHtml: `<span style="font-size:calc(11px * var(--ui-font-scale, 1));color:#e0aa3e;display:block">[${escapeHtml(q.animeTitleKo)} · ${escapeHtml(q.characterJa)}]</span>${buildRubyHtml(q.quoteJa, q.quoteReading, showPitch)}`,
        kr: `${q.quoteKo} — Q: ${q.quiz.question}`,
        tts: q.quoteJa,
        audio: q.audio,
        explanation: `${q.quiz.explanation} ${quizExplanationExtras(q.vocabulary, q.grammarPoints)}`,
        choices: shuffle(opts),
        srsWords: (q.vocabulary || []).map((v) => ({
          word: v.word, reading: v.reading, meaning: v.meaning, senseKey: senseKeyOf(v),
          exampleJa: q.quoteJa, exampleReading: q.quoteReading || '',
          exampleKo: q.quoteKo, source: `애니 명대사 (${q.animeTitleKo})`, audio: q.audio
        })),
        // Cycle 37: single tested item for the schedule signal.
        // Cycle 79: match against the question/answer only, strict —
        // matching the full quote picked the longest quote vocab,
        // not the tested item (exact answer match only 3/32), and a
        // parry miss then lapsed an unrelated card. No match means
        // no signal; the vocab still registers schedule-free.
        srsWord: pickQuizSignalWord((q.vocabulary || []).map((v) => ({
          word: v.word, reading: v.reading, meaning: v.meaning, senseKey: senseKeyOf(v),
          exampleJa: q.quoteJa, exampleReading: q.quoteReading || '',
          exampleKo: q.quoteKo, source: `애니 명대사 (${q.animeTitleKo})`, audio: q.audio
        })), [q.quiz.question, q.quiz.options[q.quiz.correctIndex]], { strict: true })
      };
    }
    if (db.keigo.length > 0) {
      const pools = keigoPools();
      const lesson = (forced && forced.type === 'keigo')
        ? forced.item
        : pickRandom(pools.voiced.length ? pools.voiced : pools.quiz);
      if (lesson) {
        // Cycle 23: draw any of the lesson's quizzes (400 of 700 were
        // unreachable behind quiz[0]).
        const q = pickRandom(lesson.quiz);
        const firstLine = lesson.dialogue && lesson.dialogue[0];
        return {
          bossHtml: `<span style="font-size:calc(11px * var(--ui-font-scale, 1));color:#5b9db8;display:block">[경어 패링 · ${escapeHtml(lesson.title)}]</span>${firstLine ? buildRubyHtml(firstLine.text, firstLine.pronunciation, showPitch) : escapeHtml(q.question)}`,
          kr: `${firstLine ? firstLine.translation + ' — ' : ''}${q.question}`,
          tts: firstLine ? firstLine.text : q.answer,
          audio: lesson.audioFiles ? lesson.audioFiles[0] : null,
          explanation: keigoQuizExplanation(lesson, q),
          choices: shuffle(q.options.map((opt) => ({
            tag: '경어 응답',
            jp: opt,
            correct: opt === q.answer
          }))),
          srsWords: (lesson.vocab || []).map((v) => keigoVocabEntry(lesson, v)),
          // Cycle 37: single tested item for the schedule signal.
          srsWord: pickQuizSignalWord(
            (lesson.vocab || []).map((v) => keigoVocabEntry(lesson, v)),
            [q.answer, q.question])
        };
      }
    }
    return null;
  }

  // --- 1-MINUTE DIAGNOSTIC LEVEL TEST (cycle 28: stratified) ---
  // 10 questions, difficulty-banded so every attempt measures the
  // same span: keigo by lesson level (1-3/4-7/8-10), grammar by JLPT
  // (N5-N4/N3/N2-N1), idioms/vocab by a length+kanji proxy (easy/hard).
  // Grading weights bands easy1/mid2/hard3, so easy-only correct
  // answers cannot reach the top ranks. Full reward once per KST day.
  // Cycle 92: difficulty scores and band orderings are pure
  // functions of the loaded datasets, but pickByBand re-sorted the
  // 852-entry vocab (and 100 idioms) per band with a comparator
  // that recomputed the score — string spread + kanji filter — on
  // every comparison (~26ms per generateLevelTest headless).
  // Cache scores by text+reading and the sorted pool by array
  // identity (a dataset reload replaces the array; length and
  // endpoints are validated too). Stable score functions keep the
  // cache key valid across calls.
  const textDifficultyCache = new Map();
  function textDifficultyScore(text, reading) {
    const key = `${String(text || '')}\u0000${String(reading || '')}`;
    let out = textDifficultyCache.get(key);
    if (out === undefined) {
      const t = String(text || '');
      const kanji = [...t].filter((ch) => isKanji(ch)).length;
      out = t.length + kanji * 1.5 + Math.max(0, String(reading || '').length - 4) * 0.3;
      if (textDifficultyCache.size > 20000) textDifficultyCache.clear();
      textDifficultyCache.set(key, out);
    }
    return out;
  }
  const idiomDifficultyScore = (x) => textDifficultyScore(x.idiom, x.reading);
  const vocabDifficultyScore = (x) => textDifficultyScore(x.word, x.reading);
  const difficultyBandCache = new WeakMap();
  function sortedByDifficulty(pool, scoreFn) {
    let cached = difficultyBandCache.get(pool);
    if (!cached || cached.scoreFn !== scoreFn
      || cached.length !== pool.length
      || cached.first !== pool[0]
      || cached.last !== pool[pool.length - 1]) {
      cached = {
        scoreFn,
        length: pool.length,
        first: pool[0],
        last: pool[pool.length - 1],
        items: pool
          .map((item, index) => ({ item, index, score: scoreFn(item) }))
          .sort((a, b) => (a.score - b.score) || (a.index - b.index))
          .map((x) => x.item)
      };
      difficultyBandCache.set(pool, cached);
    }
    return cached.items;
  }
  function pickByBand(pool, band, scoreFn, used) {
    const sorted = sortedByDifficulty(pool, scoreFn)
      .filter((x) => !used.has(x));
    if (!sorted.length) return null;
    const third = Math.max(1, Math.floor(sorted.length / 3));
    const slice = band === 'easy' ? sorted.slice(0, third)
      : band === 'hard' ? sorted.slice(-third)
      : sorted.slice(third, sorted.length - third || undefined);
    const item = pickRandom(slice.length ? slice : sorted);
    used.add(item);
    return item;
  }
  function generateLevelTest() {
    const questions = [];
    const showPitch = profile.pitchAccentOn;

    // Keigo: one per level band.
    const keigoBands = [
      ['easy', (l) => l.level <= 3],
      ['mid', (l) => l.level >= 4 && l.level <= 7],
      ['hard', (l) => l.level >= 8]
    ];
    for (const [band, inBand] of keigoBands) {
      const pool = db.keigo.filter((l) => inBand(l) && l.quiz && l.quiz.some((q) => q.options.length >= 3));
      if (!pool.length) continue;
      const l = pickRandom(pool);
      const q = pickRandom(l.quiz.filter((x) => x.options.length >= 3));
      const mixed = shuffledOptions(q.options, q.options.indexOf(q.answer));
      questions.push({
        category: '경어', domain: 'keigo', band,
        promptHtml: annotateKanjiHtml(q.question, showPitch),
        sub: l.title,
        options: mixed.options,
        answerIndex: mixed.answerIndex,
        explanation: keigoQuizExplanation(l, q),
        srsWord: keigoQuizSrsWord(l, q)
      });
    }

    // Grammar: one per JLPT band.
    const grammarBands = [
      ['easy', (g) => g.level === 'N5' || g.level === 'N4'],
      ['mid', (g) => g.level === 'N3'],
      ['hard', (g) => g.level === 'N2' || g.level === 'N1']
    ];
    for (const [band, inBand] of grammarBands) {
      const pool = db.grammar.filter(inBand);
      if (!pool.length) continue;
      const g = pickRandom(pool);
      const mixed = shuffledOptions(g.quiz.options, g.quiz.answerIndex);
      questions.push({
        category: `문법 (${g.level})`, domain: 'grammar', band,
        promptHtml: annotateKanjiHtml(g.quiz.question, showPitch),
        sub: g.title,
        options: mixed.options,
        answerIndex: mixed.answerIndex,
        explanation: `${g.quiz.explanation} ${quizExplanationExtras(vocabInTexts([g.quiz.question, g.quiz.options[g.quiz.answerIndex]]), [{ rule: g.title, explanation: g.coreDifference || g.summary }])}`,
        srsWord: { word: g.title, reading: g.level, meaning: g.summary, source: '헷갈리는 문법', cardType: 'grammar' }
      });
    }

    // Idioms: easy + hard by proxy score.
    const usedIdioms = new Set();
    for (const band of ['easy', 'hard']) {
      const idm = pickByBand(db.idioms, band, idiomDifficultyScore, usedIdioms);
      if (!idm) continue;
      const dist = pickIdiomDistractors(idm, 3).map((x) => x.actualMeaning);
      const opts = shuffle([idm.actualMeaning, ...dist]);
      questions.push({
        category: '관용구', domain: 'idiom', band,
        promptHtml: `「${buildRubyHtml(idm.idiom, idm.reading, showPitch)}」의 뜻은?`,
        sub: `직역: ${idm.literalMeaning}`,
        options: opts,
        answerIndex: opts.indexOf(idm.actualMeaning),
        explanation: `${idm.idiom}(${idm.reading}) = ${idm.actualMeaning} (직역: ${idm.literalMeaning})${idm.exampleJa ? ` 예문: ${idm.exampleJa} (${idm.exampleKo})` : ''}`,
        srsWord: { word: idm.idiom, reading: idm.reading, meaning: idm.actualMeaning,
          exampleJa: idm.exampleJa, exampleReading: idm.exampleReading || '',
          exampleKo: idm.exampleKo, source: `관용구 (${idm.categoryLabel})`, cardType: 'idiom' }
      });
    }

    // Vocab: easy + hard by proxy score (sub is the topic, not the
    // example translation — 69% of translations contain the answer).
    const usedVocab = new Set();
    for (const band of ['easy', 'hard']) {
      const v = pickByBand(db.vocab, band, vocabDifficultyScore, usedVocab);
      if (!v) continue;
      const dist = pickVocabDistractors(v, 3).map((x) => x.meaning);
      const opts = shuffle([v.meaning, ...dist]);
      questions.push({
        category: `단어 (${v.categoryLabel})`, domain: 'vocab', band,
        word: v.word, // cycle 9: showing the prompt marks the word as seen
        promptHtml: `「${buildRubyHtml(v.word, v.reading, showPitch)}」의 뜻은?`,
        sub: v.topicLabel || v.categoryLabel,
        options: opts,
        answerIndex: opts.indexOf(v.meaning),
        explanation: `${v.word}(${v.reading}) = ${v.meaning}${v.exampleJa ? ` 예문: ${v.exampleJa} (${v.exampleKo})` : ''}`,
        srsWord: { word: v.word, reading: v.reading, meaning: v.meaning, senseKey: senseKeyOf(v),
          exampleJa: v.exampleJa, exampleReading: v.exampleReading || '',
          exampleKo: v.exampleKo, source: `단어 (${v.categoryLabel})`,
          categoryLabel: v.categoryLabel, topicLabel: v.topicLabel }
      });
    }

    return shuffle(questions).slice(0, 10);
  }

  // Cycle 28: claim a full-reward slot for today (KST). Returns true
  // while under the daily cap; counters reset on date change.
  function claimRewardSlot(kind, cap) {
    const today = toDateStr(new Date());
    let rc = sanitizeRewardCooldowns(profile.rewardCooldowns);
    if (rc.dateStr !== today) {
      rc = sanitizeRewardCooldowns(null);
      rc.dateStr = today;
    }
    const full = (rc[kind] || 0) < cap;
    rc[kind] = (rc[kind] || 0) + 1;
    profile.rewardCooldowns = rc;
    return full;
  }
  // Cycle 614: one parry payoff decision. Full tier claims a
  // parry slot (repeat-day world parries skip it, cycle 67);
  // decayed tier claims a parryDecay slot and pays XP only;
  // beyond both caps the parry still staggers but pays nothing.
  function claimParryReward(repeatDay) {
    if (!repeatDay && claimRewardSlot('parry', PARRY_FULL_REWARD_PER_DAY)) {
      return { tier: 'full', reward: { xp: 20, stamps: 1, yen: 800, purified: 5, questType: 'QUIZ' } };
    }
    if (claimRewardSlot('parryDecay', PARRY_DECAY_REWARD_PER_DAY)) {
      return { tier: 'decay', reward: { xp: 8 } };
    }
    return { tier: 'none', reward: { xp: 0 } };
  }
  // Cycle 615: repeat-lesson payoff decision (see constant above).
  function claimLessonRepeatReward() {
    if (claimRewardSlot('lessonDecay', LESSON_DECAY_REWARD_PER_DAY)) {
      return { tier: 'decay', reward: { xp: 5 } };
    }
    return { tier: 'none', reward: { xp: 0 } };
  }
  // Cycle 616: bounded decay tier for sign/chant/purge repeats.
  // Callers claim the full slot first; this only decides whether
  // the +5 XP decayed payoff still has a daily slot left.
  function claimDecayedReward(kind) {
    const tiers = {
      sign: { cap: SIGN_DECAY_REWARD_PER_DAY, reward: { xp: 5 } },
      chant: { cap: CHANT_DECAY_REWARD_PER_DAY, reward: { xp: 5 } },
      purge: { cap: PURGE_DECAY_REWARD_PER_DAY, reward: { xp: 5 } },
      levelTest: { cap: LEVEL_TEST_DECAY_REWARD_PER_DAY, reward: { xp: 5 } },
      arena: { cap: ARENA_DECAY_REWARD_PER_DAY, reward: { xp: 3 } },
      boss: { cap: BOSS_DECAY_REWARD_PER_DAY, reward: { xp: 24, yen: 2400, purified: 8 } },
    };
    if (!Object.prototype.hasOwnProperty.call(tiers, kind)) {
      return { tier: 'none', reward: { xp: 0 } };
    }
    if (claimRewardSlot(kind + 'Decay', tiers[kind].cap)) {
      return { tier: 'decay', reward: { ...tiers[kind].reward } };
    }
    return { tier: 'none', reward: { xp: 0 } };
  }
  // Cycle 658: dialogue (sign/NPC) quiz payoff. Wrong picks did not
  // disable choices, so elimination clicking paid the full sign
  // reward (yen 1000 + stamp) and burned a daily full slot. A pass
  // after any wrong pick now claims only the decayed tier and keeps
  // the full slot for an honest first-try answer. Non-billboard
  // dialogue (onboarding NPC) keeps its slot-free full reward only
  // on a first-try pass.
  function claimDialogueQuizReward(kind, wrongCount) {
    const fullReward = { xp: 15, stamps: 1, yen: 1000, purified: 6, questType: 'QUIZ' };
    // Cycle 666: a pending fail from a closed/reloaded dialogue
    // counts exactly like a wrong pick in this one.
    const effectiveWrong = (Number(wrongCount) || 0)
      + consumePendingQuizFails(kind === 'billboard' ? 'sign' : 'dialogue');
    if (!(effectiveWrong > 0)) {
      if (kind !== 'billboard' || claimRewardSlot('sign', SIGN_FULL_REWARD_PER_DAY)) {
        return { tier: 'full', reward: fullReward };
      }
    }
    const decay = claimDecayedReward('sign');
    return { tier: decay.tier, reward: decay.reward, eliminated: effectiveWrong > 0 };
  }
  // Cycle 661: ougi chip modal / chant strip payoff. Wrong chips
  // were never disabled (modal: no timer at all; strip: only a
  // small time penalty), so elimination tapping always completed
  // and paid the full chant reward + burned a daily full slot.
  // A completion after any wrong pick now claims only the decayed
  // tier and keeps the full slot; attack damage never changes.
  function claimChantReward(fullReward, wrongCount) {
    // Cycle 666: pending ougi-modal fails survive close/reload and
    // surface switches (strip/writing completion consumes them too,
    // since all three share the chant slot).
    const effectiveWrong = (Number(wrongCount) || 0)
      + consumePendingQuizFails('chant');
    if (!(effectiveWrong > 0)
      && claimRewardSlot('chant', CHANT_FULL_REWARD_PER_DAY)) {
      return { tier: 'full', reward: { ...(fullReward || {}) } };
    }
    const decay = claimDecayedReward('chant');
    return { tier: decay.tier, reward: decay.reward, eliminated: effectiveWrong > 0 };
  }
  // Cycle 671: a timed-out purge below the 72% clear line is a
  // failed attempt, not a clear. It used to claim the once-a-day
  // full slot for a proportional yen/purification payoff, so one
  // stray voxel + waiting out the timer burned the day's full
  // reward. Partial runs now claim only the bounded decay tier
  // (XP scaled by destruction) and preserve the full slot for an
  // actual clear later today.
  function claimPurgePartialReward(ratio) {
    const r = Math.max(0, Math.min(1, Number(ratio) || 0));
    const fullPreserved = rewardSlotCount('purge') < PURGE_FULL_REWARD_PER_DAY;
    if (!(r > 0)) return { tier: 'none', reward: { xp: 0 }, fullPreserved };
    const decay = claimDecayedReward('purge');
    return {
      tier: decay.tier,
      reward: { xp: decay.tier === 'none' ? 0 : Math.max(1, Math.round(5 * r)) },
      fullPreserved,
    };
  }
  // Cycle 623: poodle lucky-yen payoff decision. Pays the skill
  // bonus while today's hit slots remain, then nothing.
  function claimPetLuckyYen(bonusYen) {
    const bonus = Math.max(0, Math.floor(Number(bonusYen) || 0));
    if (!bonus) return { tier: 'none', yen: 0, left: Math.max(0, PET_LUCKY_YEN_HITS_PER_DAY - rewardSlotCount('petLucky')) };
    if (claimRewardSlot('petLucky', PET_LUCKY_YEN_HITS_PER_DAY)) {
      return { tier: 'full', yen: bonus, left: Math.max(0, PET_LUCKY_YEN_HITS_PER_DAY - rewardSlotCount('petLucky')) };
    }
    return { tier: 'none', yen: 0, left: 0 };
  }
  // Cycle 31: today's claimed count for a kind, without claiming.
  // Lets the dungeon final boss snapshot "repeat day" at entry so parry
  // rewards decay together with the victory reward.
  function rewardSlotCount(kind) {
    const rc = sanitizeRewardCooldowns(profile.rewardCooldowns);
    if (rc.dateStr !== toDateStr(new Date())) return 0;
    return rc[kind] || 0;
  }
  // Cycle 670: guide notes synced with the 656-669 elimination/
  // retry/short-entry decay rules (stale full-reward promises).
  // Cycle 139: daily full-reward guide. Nine repeatable activities
  // share the rewardCooldowns counters, but their remaining full
  // rewards were visible only after the payoff toast said the cap
  // was already used. This read model mirrors every cap and the
  // full/decayed payoff without claiming a slot or mutating the
  // profile; stale dates read as a fresh KST day and over-cap
  // counters clamp to the cap for display.
  function getDailyRewardGuide(now) {
    const today = toDateStr(now || new Date());
    const rc = sanitizeRewardCooldowns(profile.rewardCooldowns);
    const defs = [
      { kind: 'levelTest', group: '학습', label: '레벨 테스트', cap: LEVEL_TEST_FULL_REWARD_PER_DAY,
        fullReward: '40% 이상 XP 25+점수×3 · 스탬프 1~3 · ¥480~1,200', decayedReward: '+5 XP',
        note: `40% 미만은 감쇠 +5 XP만·전액 슬롯 보존 · 감쇠 보상 하루 ${LEVEL_TEST_DECAY_REWARD_PER_DAY}회` },
      { kind: 'diary', group: '학습', label: '작문 제출', cap: DIARY_FULL_REWARD_PER_DAY,
        fullReward: 'XP 15~25 · 스탬프 2 · ¥720 · 정화 +4', decayedReward: '+5 XP',
        note: `일본어 8글자 이상 문장만 전액 · 감쇠 보상 하루 ${DIARY_DECAY_REWARD_PER_DAY}회 · 같은 문장 연속 제출은 보상 없음` },
      { kind: 'codexQuiz', group: '학습', label: '문법·관용구 도감 퀴즈', cap: CODEX_QUIZ_FULL_REWARD_PER_DAY,
        fullReward: '+10 XP · 스탬프 1 · ¥300 · 정화 +1', decayedReward: '+5 XP',
        note: '첫 완료만 보상 · 오답 뒤 완료는 감쇠 +5 XP만·전액 슬롯 보존 · 반복 완료는 보상 없음' },
      { kind: 'sign', group: '학습', label: '간판 퀴즈', cap: SIGN_FULL_REWARD_PER_DAY,
        fullReward: '+15 XP · 스탬프 1 · ¥1,000 · 정화 +6', decayedReward: '+5 XP',
        note: `첫 시도 정답만 전액 · 오답 뒤 정답은 감쇠 +5 XP만·전액 슬롯 보존 · 감쇠 보상 하루 ${SIGN_DECAY_REWARD_PER_DAY}회` },
      { kind: 'chant', group: '전투', label: '오의·영창', cap: CHANT_FULL_REWARD_PER_DAY,
        fullReward: '스탬프 1 · ¥320~600 · 정화 +2~4', decayedReward: '+5 XP',
        note: `무오답 완성만 전액 · 오답 뒤 완성은 감쇠 +5 XP만·전액 슬롯 보존 · 작문 오의와 영창 스트립이 같은 횟수를 써요 · 감쇠 보상 하루 ${CHANT_DECAY_REWARD_PER_DAY}회` },
      { kind: 'parry', group: '전투', label: '경어 패링', cap: PARRY_FULL_REWARD_PER_DAY,
        fullReward: '+20 XP · 스탬프 1 · ¥800 · 정화 +5', decayedReward: '+8 XP',
        note: `감쇠 보상 하루 ${PARRY_DECAY_REWARD_PER_DAY}회 · 던전 최종 보스 재격파일의 패링은 처음부터 감쇠 보상` },
      { kind: 'arena', group: '전투', label: '전투 아레나', cap: ARENA_FULL_REWARD_PER_DAY,
        fullReward: '1체당 +12 XP · ¥192 · 정화 +2', decayedReward: '1체당 +3 XP',
        note: `감쇠 보상 하루 ${ARENA_DECAY_REWARD_PER_DAY}체` },
      { kind: 'purge', group: '전투', label: '지하철 봉인 정화', cap: PURGE_FULL_REWARD_PER_DAY,
        fullReward: '+35 XP · 스탬프 2 · ¥2,000 · 정화 +18', decayedReward: '+5 XP',
        note: `시간 종료 부분 파괴는 감쇠 XP만·전액 슬롯 보존 · 감쇠 보상 하루 ${PURGE_DECAY_REWARD_PER_DAY}회` },
      { kind: 'boss', group: '전투', label: '던전 최종 보스 격파', cap: BOSS_FULL_REWARD_PER_DAY,
        fullReward: '+60 XP · 스탬프 4 · ¥6,000 · 정화 +20', decayedReward: '+24 XP · ¥2,400 · 정화 +8',
        note: `감쇠 보상 하루 ${BOSS_DECAY_REWARD_PER_DAY}회` },
    ];
    const rows = defs.map((def) => {
      const usedRaw = rc.dateStr === today ? (rc[def.kind] || 0) : 0;
      const used = Math.min(def.cap, Math.max(0, usedRaw));
      const left = Math.max(0, def.cap - used);
      return { ...def, usedRaw, used, left, exhausted: left === 0 };
    });
    return {
      dateStr: today,
      rows,
      totalCap: rows.reduce((sum, row) => sum + row.cap, 0),
      totalUsed: rows.reduce((sum, row) => sum + row.used, 0),
      totalLeft: rows.reduce((sum, row) => sum + row.left, 0),
      availableCount: rows.filter((row) => !row.exhausted).length,
      exhaustedCount: rows.filter((row) => row.exhausted).length,
    };
  }

  // Cycle 141: weather/time/season guide. The auto clock durations,
  // pause rules, precipitation chances, snow share, season months and
  // the season-word registrations all lived in game.js, and the
  // current mode/weather getters existed only on the debug object, so
  // no surface could explain why it started raining or when night
  // would come. This read model mirrors those constants
  // (validate-content drift guard vs game.js) and reads the live
  // state through the public KotobaGame getters when available;
  // opts overrides every field for tests. Read-only.
  function getWeatherGuide(opts) {
    const o = opts || {};
    const game = (typeof window !== 'undefined' && window.KotobaGame) || null;
    const read = (key, getter) => {
      if (o[key] !== undefined) return o[key];
      try { return game && game[getter] ? game[getter]() : undefined; }
      catch (e) { return undefined; }
    };
    const now = o.now ? new Date(o.now) : new Date();
    const month = now.getMonth() + 1;
    const day = now.getDate();
    const seasonOf = (m) => (m === 12 || m <= 2) ? 'winter'
      : m <= 5 ? 'spring' : m <= 8 ? 'summer' : 'autumn';
    const seasonState = read('seasonState', 'getSeason');
    const season = ['spring', 'summer', 'autumn', 'winter'].includes(o.season)
      ? o.season
      : (seasonState && seasonState.season) || seasonOf(month);
    const christmasWeek = o.christmasWeek !== undefined ? !!o.christmasWeek
      : seasonState && seasonState.christmasWeek !== undefined
        ? !!seasonState.christmasWeek
        : (month === 12 && day >= 20 && day <= 26);
    const hour = now.getHours();
    const initialMode = hour >= 6 && hour < 16 ? 'day'
      : hour >= 16 && hour < 19 ? 'sunset' : 'night';
    const modeRaw = read('mode', 'getTimeMode');
    const mode = ['day', 'sunset', 'night'].includes(modeRaw) ? modeRaw : initialMode;
    const weatherRaw = read('weather', 'getWeather');
    const weather = ['clear', 'rain', 'snow'].includes(weatherRaw) ? weatherRaw : 'clear';
    const choiceRaw = read('choice', 'getTimeChoice');
    const choice = ['auto', 'day', 'sunset', 'night'].includes(choiceRaw) ? choiceRaw : 'auto';
    // Mirrored from game.js TIME_DURATIONS / RAIN_CHANCE / SNOW_SHARE.
    const durations = { day: 360, sunset: 180, night: 360 };
    const precipChance = { day: 0.28, sunset: 0.22, night: 0.18 };
    const snowShare = christmasWeek ? 0.85 : 0.65;
    const order = ['day', 'sunset', 'night'];
    const nextMode = order[(order.indexOf(mode) + 1) % order.length];
    const pct = (v) => Math.round(v * 1000) / 10;
    const modes = order.map((m) => {
      const precip = precipChance[m];
      const snow = season === 'winter' ? precip * snowShare : 0;
      return {
        mode: m, minutes: durations[m] / 60,
        precipPct: pct(precip), snowPct: pct(snow), rainPct: pct(precip - snow),
        current: m === mode, next: m === nextMode,
      };
    });
    return {
      mode, weather, choice, season, christmasWeek, nextMode,
      auto: choice === 'auto',
      modes,
      snowSharePct: pct(snowShare),
      seatedSpeed: 20,
      words: [
        { word: '朝', reading: 'あさ', when: '낮이 될 때' },
        { word: '夕方', reading: 'ゆうがた', when: '노을이 될 때' },
        { word: '夜', reading: 'よる', when: '밤이 될 때' },
        { word: '雨', reading: 'あめ', when: '비가 시작될 때' },
        { word: '雪', reading: 'ゆき', when: '눈이 시작될 때 (겨울)' },
        { word: 'クリスマス', reading: 'くりすます', when: '크리스마스 주간 입장' },
      ],
    };
  }

  // Cycle 142: rare-event guide. The golden mob (10%), kotodama
  // wisp (6%), kotodama storm (12%) and golden gathering node (30%)
  // chances, their payouts, the 18s flee timer, the date+floor KST
  // seed and the once-per-floor-per-day claim all lived in
  // dungeon-system/outskirts-system, so a rare spawn looked like
  // pure luck with no way to plan around it. This read model
  // mirrors those constants (validate-content drift guard) and
  // reads today's claimed rare floors without claiming or
  // mutating the profile; a stale farmLog date reads as fresh.
  function getRareEventGuide(now) {
    const today = toDateStr(now || new Date());
    const log = profile && profile.farmLog;
    const fresh = log && log.dateStr === today ? log : null;
    const typeFor = (f) => (f === 10 || f === 20 ? 'boss'
      : f % 5 === 4 ? 'rest' : f % 5 === 3 ? 'treasure' : 'combat');
    const eligibleFloors = [];
    for (let f = 1; f <= 20; f++) {
      const t = typeFor(f);
      if (t === 'combat' || t === 'treasure') eligibleFloors.push(f);
    }
    const claimedFloors = fresh && fresh.rareFloors
      ? Object.keys(fresh.rareFloors)
        .map((k) => Math.floor(Number(k)))
        .filter((f) => eligibleFloors.includes(f) && Number(fresh.rareFloors[String(f)]) > 0)
        .sort((a, b) => a - b)
      : [];
    return {
      dateStr: today,
      eligibleFloors,
      claimedFloors,
      claimedCount: claimedFloors.length,
      unclaimedCount: eligibleFloors.length - claimedFloors.length,
      golden: { chancePct: 10, hpMult: 0.75, xpMult: 3, yenMult: 6, stoneChancePct: 100 },
      wisp: { chancePct: 6, hpMult: 0.6, xpMult: 2, yenMult: 2, stoneChancePct: 50 },
      storm: { chancePct: 12, yenMult: 2 },
      goldenNode: { chancePct: 30, qtyMult: 3 },
      fleeSec: 18,
    };
  }

  // Cycle 153: street-furniture guide. The five street props each
  // hide a rule in game/quest code: vending drinks sell at 40% of
  // pharmacy list and are drunk on the spot (never stocked), the
  // postbox letter is once per KST day (an uncollected word becomes
  // "seen" plus XP 5 / yen 50), the bus stop GPS-points at the
  // nearest unstamped landmark (or today's revisit spot), the
  // planter heals HP +5 on a 60s cooldown, and first touches
  // register the prop word. Nothing on the phone home said any of
  // it, so the daily letter habit was invisible. This read model
  // mirrors those constants (validate-content drift guard vs
  // rpg-data/quest-system/game) and takes the street state as opts
  // (the RPG module lazy-loads after phone home can render), never
  // mutating anything.
  function getStreetGuide(opts) {
    const o = opts || {};
    const today = toDateStr(o.now || new Date());
    const postboxDay = typeof o.postboxDay === 'string' ? o.postboxDay : '';
    const buys = Math.max(0, Math.floor(Number(o.vendingBuys) || 0));
    const drinks = [
      { id: 'ocha', nameJa: 'お茶', nameKo: '차', price: 280, pharmacyPrice: 700, healHp: 30, healSp: 80, atkPct: 0, dropPct: 0, durationSec: 0 },
      { id: 'ramune', nameJa: 'ラムネ', nameKo: '라무네', price: 300, pharmacyPrice: 750, healHp: 20, healSp: 70, atkPct: 0, dropPct: 0, durationSec: 0 },
      { id: 'matcha_elixir', nameJa: '特製抹茶', nameKo: '특제 말차', price: 880, pharmacyPrice: 2200, healHp: 55, healSp: 100, atkPct: 15, dropPct: 0, durationSec: 180 },
      { id: 'genki_drink', nameJa: '元気ドリンク', nameKo: '원기 드링크', price: 960, pharmacyPrice: 2400, healHp: 40, healSp: 60, atkPct: 20, dropPct: 10, durationSec: 180 },
    ].map((d) => ({ ...d, discountPct: Math.round((1 - d.price / d.pharmacyPrice) * 100) }));
    const postbox = { doneToday: postboxDay === today, xp: 5, yen: 50 };
    const drinkText = drinks.map((d) => `${d.nameJa}(${d.nameKo}) ¥${d.price.toLocaleString()}`
      + ` HP +${d.healHp}·SP +${d.healSp}`
      + (d.atkPct ? ` · 공격 +${d.atkPct}%${d.dropPct ? `·드롭 +${d.dropPct}%` : ''} ${Math.round(d.durationSec / 60)}분` : '')
    ).join(' / ');
    return {
      dateStr: today,
      vending: { buys, drinks },
      postbox,
      planter: { healHp: 5, cooldownSec: 60 },
      rows: [
        { head: '자판기 自動販売機 · 약국 정가의 40%',
          detail: `${drinkText} — 그 자리에서 마셔서 가방에 들어가지 않아요 · 버프는 능력치별 가장 강한 것만 유지돼요 · 마실 때마다 自動販売機와 음료 단어가 복습 덱에 등록돼요 · 자판기에서 쓰는 단어 8개도 눌러서 등록할 수 있어요` },
        { head: postbox.doneToday ? '우체통 郵便ポスト · 오늘 편지 확인 완료' : '우체통 郵便ポスト · 오늘 편지 확인 가능',
          detail: `하루 1회(KST 자정 초기화) 편지가 와요 · 아직 수집 안 한 단어 1개가 도감에 발견 상태로 표시되고 +${postbox.xp} XP · ¥${postbox.yen}를 받아요 · 우편 단어 6개를 하루에 하나씩 순서대로 배워요` },
        { head: '버스 정류장 バス停 · 명소 GPS',
          detail: '가장 가까운 미수집 명소 도장으로 GPS를 설정해요 · 시부야 명소를 다 모았으면 오늘 재방문 사진(+¥30)이 가능한 명소를 가리켜요 · 만질 때마다 버스 단어 8개를 순서대로 배워요' },
        { head: '화단 花 · HP +5',
          detail: '꽃 향기를 맡으면 HP +5 (60초 쿨다운, 체력이 가득하면 쿨다운을 쓰지 않아요) · 만질 때마다 꽃·화단 단어 6개를 순서대로 배워요' },
        { head: '자전거 自転車 · 벨 울리기',
          detail: '벨을 울리면 펫이 기뻐해요 · 만질 때마다 자전거 단어 6개를 순서대로 배워요' },
      ],
    };
  }

  // Cycle 144: special-mode guide. The dungeon final boss, subway purge
  // and scramble arena rules — boss HP/patterns/phase 2/parry
  // cadence, purge 120s/72% clear/partial payoff, arena one-bout
  // full rewards and resume — lived in game.js/data.js only, so
  // the phone quick actions could not say what a mode demands or
  // pays before entry. This read model mirrors those constants
  // (validate-content drift guard vs game.js/data.js) and reads
  // today's remaining full-reward slots without claiming any.
  function getSpecialModeGuide(opts) {
    const o = opts || {};
    const ngCycle = Math.max(0, Math.floor(Number(o.ngCycle) || 0));
    const slot = (kind, cap) => {
      const used = Math.min(cap, Math.max(0, rewardSlotCount(kind)));
      return { cap, used, left: cap - used, exhausted: used >= cap };
    };
    return {
      boss: {
        name: 'METRO OVERLORD',
        baseHp: 600,
        hp: Math.round(600 * (1 + 0.18 * ngCycle)),
        ngCycle,
        ngHpPctPerCycle: 18,
        startWeak: '雷 번개',
        weakRotatesAfterStagger: true,
        patterns: [
          { kind: 'radial', label: '방사 링', shots: [10, 14], speed: [9, 10.5], intervalSec: [2.6, 1.9] },
          { kind: 'aimed', label: '조준 부채꼴', shots: [5, 7], speed: [11, 11], intervalSec: [2.3, 1.7] },
          { kind: 'spiral', label: '나선 탄막', shots: [10, 14], speed: [8.6, 8.6], intervalSec: [3.0, 2.2] },
        ],
        phase2AtPct: 50,
        parryFirstSec: 6.5,
        parryIntervalSec: [11, 8.5],
        parryDamagePct: { perfect: 16, good: 10 },
        parryStaggerSec: { perfect: 6, good: 3.5 },
        fullReward: '+60 XP · 스탬프 4 · ¥6,000 · 정화 +20',
        decayedReward: '+24 XP · ¥2,400 · 정화 +8',
        today: slot('boss', BOSS_FULL_REWARD_PER_DAY),
      },
      purge: {
        timerSec: 120,
        totalVoxels: 96,
        clearPct: 72,
        clearVoxels: Math.ceil(96 * 0.72),
        coreScore: 250,
        normalScore: 120,
        slots: [
          { kanji: '衝', label: '충격', radius: 1.5 },
          { kanji: '破', label: '파쇄', radius: 2.0 },
          { kanji: '解', label: '해독', radius: 2.3 },
          { kanji: '爆', label: '폭발', radius: 2.9 },
          { kanji: '斬', label: '참격', radius: 1.8 },
        ],
        fullReward: '+35 XP · 스탬프 2 · ¥2,000 · 정화 +18 · 여행 단어 1개 등록',
        decayedReward: '+5 XP',
        partialNote: '시간이 끝나면 파괴 비율만큼 부분 보상 (전액 횟수도 함께 써요)',
        today: slot('purge', PURGE_FULL_REWARD_PER_DAY),
      },
      arena: {
        enemies: 4,
        enemyHp: [120, 120, 130, 130],
        fullPerKill: '+12 XP · ¥192 · 정화 +2',
        decayedPerKill: '+3 XP',
        resumeNote: '중간에 나가도 남은 모지바케와 정화 수가 유지돼요',
        blockNote: '시부야에서만 시작할 수 있고, 쓰러진 상태·타이틀·첫 안내 중에는 시작할 수 없어요',
        today: slot('arena', ARENA_FULL_REWARD_PER_DAY),
      },
    };
  }

  // Cycle 145: daily-quest + weekly-goal guide. The quest list
  // showed only today's three rows; the composition rule (EASY is
  // always study, MEDIUM always combat/exploration, HARD either),
  // date-seeded same-for-everyone picks, per-type shared progress,
  // claim-before-KST-midnight expiry, the hidden purification +3
  // per claim, and the weekly goal's three legs / Mon-Sun window /
  // one-claim rule all lived in engine code. This read model
  // aggregates today's quests and the weekly goal without claiming
  // or mutating counters; callers may pass the today plan's quests
  // and weekly legs to avoid recomputing them in the same render.
  function getDailyQuestGuide(opts) {
    const o = opts || {};
    const rawQuests = Array.isArray(o.quests) ? o.quests : getTodayQuests();
    const num = (v) => Math.max(0, Math.floor(Number(v) || 0));
    const quests = rawQuests.map((q) => {
      const requirement = Math.max(1, num(q && q.requirement));
      const current = Math.min(requirement, num(q && q.current));
      const claimed = !!(q && q.claimed);
      const done = claimed || current >= requirement;
      return {
        difficulty: String((q && q.difficulty) || ''),
        type: String((q && q.type) || ''),
        title: String((q && q.title) || ''),
        current, requirement, done, claimed,
        state: claimed ? 'claimed' : done ? 'claimable' : 'progress',
        xpReward: num(q && q.xpReward),
        rewardStamps: num(q && q.rewardStamps),
        yenReward: num(q && q.yenReward),
        purified: 3,
      };
    });
    const sum = (list, key) => list.reduce((a, q) => a + q[key], 0);
    const unclaimed = quests.filter((q) => !q.claimed);
    const weeklyRaw = o.weekly && typeof o.weekly === 'object' ? o.weekly : getWeeklyGoal();
    const leg = (value, target) => {
      const t = Math.max(1, num(target));
      const v = num(value);
      return { value: v, target: t, left: Math.max(0, t - v), done: v >= t };
    };
    const weekly = {
      weekStart: String(weeklyRaw.weekStart || ''),
      weekEnd: String(weeklyRaw.weekEnd || ''),
      daysLeft: num(weeklyRaw.daysLeft),
      active: leg(weeklyRaw.activeCount, weeklyRaw.activeTarget || WEEKLY_ACTIVE_TARGET),
      reviews: leg(weeklyRaw.reviews, weeklyRaw.reviewTarget || WEEKLY_REVIEW_TARGET),
      combat: leg(weeklyRaw.combat, weeklyRaw.combatTarget || WEEKLY_COMBAT_TARGET),
      complete: !!weeklyRaw.complete,
      claimed: !!weeklyRaw.claimed,
      claimable: !!weeklyRaw.claimable,
      reward: {
        stamps: num(weeklyRaw.reward && weeklyRaw.reward.stamps) || WEEKLY_REWARD.stamps,
        yen: num(weeklyRaw.reward && weeklyRaw.reward.yen) || WEEKLY_REWARD.yen,
      },
    };
    weekly.legsDone = [weekly.active, weekly.reviews, weekly.combat].filter((l) => l.done).length;
    return {
      quests,
      total: quests.length,
      doneCount: quests.filter((q) => q.done).length,
      claimedCount: quests.filter((q) => q.claimed).length,
      claimableCount: quests.filter((q) => q.state === 'claimable').length,
      totalReward: {
        xp: sum(quests, 'xpReward'), stamps: sum(quests, 'rewardStamps'),
        yen: sum(quests, 'yenReward'), purified: sum(quests, 'purified'),
      },
      remainingReward: {
        xp: sum(unclaimed, 'xpReward'), stamps: sum(unclaimed, 'rewardStamps'),
        yen: sum(unclaimed, 'yenReward'), purified: sum(unclaimed, 'purified'),
      },
      composition: { easy: '학습', medium: '전투·탐험', hard: '학습 또는 전투' },
      seedNote: '날짜 시드로 정해져 오늘은 모두 같은 3개예요',
      sharedProgressNote: '진행도는 종류별로 쌓여서, 퀘스트를 보기 전에 한 활동도 반영되고 같은 종류 퀘스트끼리 진행을 공유해요',
      claimNote: '완료해도 자동 수령이 아니에요. KST 자정이 지나면 오늘 퀘스트와 미수령 보상은 사라져요',
      weekly,
      weeklyNote: '월~일(KST) 한 주 목표예요. 활동일은 학습·전투 어느 쪽이든 하루 1일로 세고, 복습은 일정이 실제로 움직인 복습만 세요. 전투는 처치·채집·서로 다른 던전 층 진입 합계예요',
    };
  }

  // Cycle 146: review-schedule guide. Why only some waiting words
  // promote today, why a rating button is capped, and when cards
  // come back all lived in engine constants (session goal 10, new
  // cards 10/day tapered by the coming week's forecast, learning
  // steps 1/10 min, deck-scaled interval cap, calibrated rating
  // caps). This read model surfaces the live workload plus those
  // rules without promoting, submitting, or mutating the deck;
  // callers may pass a workload/suspended count to avoid rescans.
  function getReviewScheduleGuide(opts) {
    const o = opts || {};
    const w = o.workload && typeof o.workload === 'object'
      ? o.workload : getReviewWorkload(o.now);
    const num = (v) => Math.max(0, Math.floor(Number(v) || 0));
    const suspendedCount = o.suspendedCount != null
      ? num(o.suspendedCount)
      : Object.values(profile.fsrsDeck || {}).filter((c) => c && c.suspended).length;
    const forecast = Array.isArray(w.forecast)
      ? w.forecast.slice(0, 7).map(num) : [0, 0, 0, 0, 0, 0, 0];
    while (forecast.length < 7) forecast.push(0);
    const guideLimit = normalizeNewCardDailyLimit(w.newCardDailyLimit != null ? w.newCardDailyLimit : profile.newCardDailyLimit);
    const guideSession = getReviewSessionGoal();
    return {
      sessionGoal: getReviewSessionGoal(),
      newCardDailyLimit: guideLimit,
      dueToday: num(w.dueToday),
      waitingCount: num(w.waitingCount),
      promotedToday: num(w.promotedToday),
      promotionQuota: num(w.promotionQuota),
      activeReviewCards: num(w.activeReviewCards),
      suspendedCount,
      maxIntervalDays: num(w.maxIntervalDays) || FSRS_MAX_INTERVAL_DAYS,
      intervalCapFloorDays: FSRS_MAX_INTERVAL_DAYS,
      intervalCapCeilingDays: FSRS_MAX_INTERVAL_CEILING_DAYS,
      forecast,
      forecastTotal: forecast.reduce((a, b) => a + b, 0),
      futureAverage: Number(w.futureAverage) || 0,
      futurePeak: num(w.futurePeak),
      learningStepsMin: LEARNING_STEPS_MIN.slice(),
      relearningStepsMin: RELEARNING_STEPS_MIN.slice(),
      ratingCaps: {
        wrong: calibratedRating({ rating: 4, correct: false }),
        hint: calibratedRating({ rating: 4, correct: true, hintUsed: true }),
        slow: calibratedRating({ rating: 4, correct: true, elapsedMs: 20001 }),
        normal: calibratedRating({ rating: 4, correct: true, elapsedMs: 10000 }),
        fast: calibratedRating({ rating: 4, correct: true, mode: 'listening', elapsedMs: 6000 }),
        recognition: calibratedRating({ rating: 4, elapsedMs: 10000 }),
        recognitionSlow: calibratedRating({ rating: 4, elapsedMs: 20001 }),
      },
      promotionNote: `새 카드는 하루 최대 ${guideLimit}개까지, 오늘 예정량이 세션 목표 ${guideSession}개를 넘지 않는 선에서 승격돼요. 다음 주 예정 평균이 ${guideLimit * 0.6}개 이상이면 ${Math.round(guideLimit * 0.5)}개, ${guideLimit * 0.75}개 이상이면 ${Math.round(guideLimit * 0.2)}개, ${guideLimit * 0.9}개 이상(또는 하루 ${guideLimit * 1.6}개 이상)이면 오늘은 승격을 쉬어요`,
      intervalNote: '맞힐수록 간격이 길어지고, 예정일이 몰린 날은 가까운 날 중 가장 한가한 날로 살짝 옮겨요. 간격 상한은 복습 중인 카드 수에 따라 90~365일 사이에서 정해져요',
      stepNote: '새 카드와 틀린 카드는 바로 졸업하지 않아요. 학습 단계(1분→10분)를 통과해야 긴 간격으로 넘어가고, 복습 중 틀리면 재학습 10분 뒤에 다시 만나요',
      ratingNote: '평가는 답안 결과로 상한이 정해져요. 오답은 다시(1), 힌트 사용·20초 초과는 어려움(2)까지, 보통 정답은 알맞음(3)까지, 6초 안에 맞힌 객관식만 쉬움(4)이 열려요. 단어 보기(자기 평가)는 쉬움이 없어요',
    };
  }

  const LEVEL_TEST_DOMAIN_LABELS = { keigo: '경어', grammar: '문법', idiom: '관용구', vocab: '단어' };
  const LEVEL_TEST_DOMAIN_TIPS = {
    keigo: 'NPC 경어 회화로 실전 표현을 익혀보세요.',
    grammar: '헷갈리는 문법 카드로 차이점을 정리해보세요.',
    idiom: '관용구 카드를 읽고 예문으로 외워보세요.',
    vocab: '간판 퀴즈와 FSRS 복습으로 단어를 늘려보세요.'
  };
  // Cycle 668: score-scaled level-test reward plan (see grade).
  function levelTestRewardPlan(score, total) {
    const pct = total > 0 ? (score / total) * 100 : 0;
    if (pct < 40) return { tier: 'low', reward: { xp: 5 } };
    return {
      tier: 'full',
      reward: {
        xp: 25 + score * 3,
        stamps: pct >= 85 ? 3 : pct >= 65 ? 2 : 1,
        yen: Math.round(1200 * pct / 100),
        questType: 'QUIZ'
      }
    };
  }

  // detail: [{domain, band, correct}] per question (optional; without
  // it grading falls back to the plain correct rate).
  function gradeLevelTest(score, total, detail) {
    const pct = total > 0 ? Math.round((score / total) * 100) : 0;
    let weightedPct = pct;
    const breakdown = {};
    if (Array.isArray(detail) && detail.length) {
      let got = 0;
      let max = 0;
      for (const d of detail) {
        const w = LEVEL_TEST_BAND_WEIGHTS[d.band] || 1;
        max += w;
        if (d.correct) got += w;
        const dom = LEVEL_TEST_DOMAIN_LABELS[d.domain] ? d.domain : 'vocab';
        if (!breakdown[dom]) breakdown[dom] = { correct: 0, total: 0 };
        breakdown[dom].total += 1;
        if (d.correct) breakdown[dom].correct += 1;
      }
      weightedPct = max > 0 ? Math.round((got / max) * 100) : pct;
    }
    let weakest = null;
    for (const [dom, b] of Object.entries(breakdown)) {
      const rate = b.total ? b.correct / b.total : 1;
      if (!weakest || rate < weakest.rate) weakest = { domain: dom, rate };
    }
    const tip = weakest && weakest.rate < 1
      ? `가장 약한 영역은 ${LEVEL_TEST_DOMAIN_LABELS[weakest.domain]}예요. ${LEVEL_TEST_DOMAIN_TIPS[weakest.domain]}`
      : '';
    let jlpt = 'N5';
    let rank = '입문 시바견 (JLPT N5 추천)';
    let comment = '시부야 기초 간판 해독과 일상 회화부터 차근차근 정복해보세요!';
    if (weightedPct >= 85) {
      jlpt = 'N2';
      rank = '시부야 전설의 왕왕이 (JLPT N2~N1급)';
      comment = '실전 감각이 탁월합니다! 보스 경어 패링과 고급 문법에 도전하세요!';
    } else if (weightedPct >= 65) {
      jlpt = 'N3';
      rank = '날카로운 언령사 (JLPT N3급)';
      comment = '탄탄한 실력이에요! 헷갈리는 문법과 관용구로 한 단계 더 올라가세요.';
    } else if (weightedPct >= 40) {
      jlpt = 'N4';
      rank = '성장하는 시부야 탐험가 (JLPT N4급)';
      comment = '기초가 잡혀 있어요! 매일 FSRS 복습과 경어 회화로 실전력을 키워보세요.';
    }
    profile.jlptLevel = jlpt;
    const entry = { score, total, pct, weightedPct, jlpt, rank, takenAt: new Date().toISOString(), breakdown };
    profile.levelTestResult = entry;
    if (!Array.isArray(profile.levelTestHistory)) profile.levelTestHistory = [];
    profile.levelTestHistory.push(entry);
    if (profile.levelTestHistory.length > 30) {
      profile.levelTestHistory = profile.levelTestHistory.slice(-30);
    }
    // Cycle 668: the full reward used to pay stamps/yen/QUIZ
    // progress even at 0/10, so clicking through any answers farmed
    // it once a day. Below 40% only the capped decayed XP pays and
    // the full slot is preserved for a later retake; at/above 40%
    // stamps and yen scale with the score (10/10 keeps the old
    // 3 stamps / ¥1,200).
    const plan = levelTestRewardPlan(score, total);
    const fullReward = plan.tier === 'full'
      && claimRewardSlot('levelTest', LEVEL_TEST_FULL_REWARD_PER_DAY);
    const decay = fullReward ? null : claimDecayedReward('levelTest');
    const reward = fullReward
      ? awardReward(plan.reward)
      : awardReward({ xp: decay.reward.xp });
    const rewardNote = fullReward ? ''
      : decay.tier === 'none'
        ? '오늘 레벨 테스트 보상은 다 받았어요. 진단은 계속할 수 있고 보상은 내일 다시 돌아와요.'
        : plan.tier === 'low'
          ? '40% 미만이라 감쇠 보상만 받았어요. 전액 보상은 남아 있으니 공부하고 다시 도전해 보세요.'
          : '오늘 전액 보상은 이미 받았어요. 재응시 보상은 내일 다시 전액으로 돌아와요.';
    return { score, total, pct, weightedPct, jlpt, rank, comment, tip, breakdown, reward, rewardNote };
  }

  // Cycle 131: level-test history guide. Retakes used to overwrite
  // levelTestResult and the per-domain breakdown was computed then
  // thrown away, so the test tab showed only the latest rank/score —
  // no date, no trend, no weak domain — and the start button never
  // said today's full reward (once a day) was already claimed, when
  // a retake pays only the decayed +5 XP. Read model mirrors the cap
  // via rewardSlotCount without claiming a slot.
  function getLevelTestGuide() {
    const history = Array.isArray(profile.levelTestHistory)
      ? profile.levelTestHistory : [];
    const latest = history.length ? history[history.length - 1] : null;
    const prev = history.length > 1 ? history[history.length - 2] : null;
    const domains = {};
    for (const dom of Object.keys(LEVEL_TEST_DOMAIN_LABELS)) {
      domains[dom] = { label: LEVEL_TEST_DOMAIN_LABELS[dom], correct: 0, total: 0, rate: null };
    }
    for (const h of history) {
      for (const [dom, b] of Object.entries(h.breakdown || {})) {
        if (!domains[dom] || !b) continue;
        domains[dom].correct += Number(b.correct) || 0;
        domains[dom].total += Number(b.total) || 0;
      }
    }
    let weakest = null;
    for (const [dom, d] of Object.entries(domains)) {
      d.rate = d.total ? d.correct / d.total : null;
      if (d.rate !== null && (!weakest || d.rate < weakest.rate)) {
        weakest = { domain: dom, label: d.label, rate: d.rate, tip: LEVEL_TEST_DOMAIN_TIPS[dom] };
      }
    }
    const used = rewardSlotCount('levelTest');
    return {
      attempts: history.length,
      latest,
      prevWeightedPct: prev ? prev.weightedPct : null,
      delta: latest && prev ? latest.weightedPct - prev.weightedPct : null,
      bestWeightedPct: history.length
        ? Math.max(...history.map((h) => h.weightedPct || 0)) : null,
      domains,
      weakest: weakest && weakest.rate < 1 ? weakest : null,
      fullCap: LEVEL_TEST_FULL_REWARD_PER_DAY,
      fullUsed: used,
      fullLeft: Math.max(0, LEVEL_TEST_FULL_REWARD_PER_DAY - used),
      history: [...history].reverse(),
    };
  }

  // --- SHIBA WARDROBE & STREAK FREEZE SHOP ---
  // Cycle 110: costumes stack per slot (head/neck/ear/face/body).
  // equipped is the slot map; activeItemId only picks which single
  // mascot image the avatar preview shows (most recently equipped).
  function normalizeWardrobeEquipped() {
    const w = profile.wardrobe;
    if (!isPlainObject(w.equipped)) w.equipped = {};
    // Legacy saves may carry only activeItemId.
    if (!Object.keys(w.equipped).length && w.activeItemId) {
      const legacy = db.wardrobe.find((i) => i.id === w.activeItemId);
      if (legacy && w.owned.includes(legacy.id)) w.equipped[legacy.slot] = legacy.id;
    }
    for (const [slot, id] of Object.entries(w.equipped)) {
      const item = db.wardrobe.find((i) => i.id === id);
      if (!item || item.slot !== slot || !w.owned.includes(id)) delete w.equipped[slot];
    }
    if (!w.activeItemId || !Object.values(w.equipped).includes(w.activeItemId)) {
      w.activeItemId = Object.values(w.equipped).find(Boolean) || null;
    }
    return w.equipped;
  }
  function getEquippedCostumeIds() {
    return Object.values(normalizeWardrobeEquipped()).filter(Boolean);
  }
  // --- SHOP COMMERCE REGISTRY & SESSION GUARD ---
  // Purchases/sales/forging/crafting are only permitted while the matching
  // physical shop modal is open; equipping/using owned items works anywhere.
  const SHOP_CATEGORY_MAP = {
    shop_109: ['clothing'],
    shop_seibu: ['clothing'],
    hj_closet: ['clothing'],
    hj_ribbon: ['clothing'],
    ky_kimono_shop: ['clothing'],
    as_kimono: ['clothing'],
    os_fashion_shop: ['clothing'],
    ok_kariyushi_shop: ['clothing'],
    sp_winter_wear_shop: ['clothing'],
    shop_dojo: ['weapon'],
    shop_pharmacy: ['items'],
    hj_photo: ['items'],
    as_souvenir: ['items'],
    ky_craft: ['items'],
    os_market_shop: ['items'],
    ok_market_shop: ['items'],
    sp_snow_market_shop: ['items'],
    shop_ramen: ['ramen'],
    hj_crepe: ['ramen'],
    as_ningyoyaki: ['ramen'],
    ky_wagashi: ['ramen'],
    os_takoyaki_shop: ['ramen'],
    os_okonomiyaki_shop: ['ramen'],
    os_kushikatsu_shop: ['ramen'],
    ok_soba_shop: ['ramen'],
    ok_taco_rice_shop: ['ramen'],
    sp_miso_ramen_shop: ['ramen'],
    sp_jingisukan_shop: ['ramen'],
    street_vending: ['vending']
  };
  const SHOP_CATEGORY_INFO = {
    clothing: {
      id: 'clothing',
      label: '옷가게',
      shopIds: ['shop_109', 'shop_seibu', 'hj_closet', 'hj_ribbon', 'as_kimono', 'ky_kimono_shop', 'os_fashion_shop', 'ok_kariyushi_shop', 'sp_winter_wear_shop'],
      primaryShopId: 'shop_109',
      locationHint: '시부야 109 패션몰 · 세이부 백화점 · 하라주쿠 패션 상점 · 아사쿠사 기모노점 · 교토 기모노 대여점 · 오사카 아케이드 의상점 · 오키나와 카리유시 의상점 · 삿포로 방한 의상점',
      blockedMsg: '옷가게(시부야 109 패션몰·세이부 백화점·하라주쿠 패션 상점·아사쿠사 기모노점·교토 기모노 대여점·오사카 의상점·오키나와 카리유시 의상점·삿포로 방한 의상점)에 방문해야 구매할 수 있어요.'
    },
    weapon: {
      id: 'weapon',
      label: '무기 가게',
      shopIds: ['shop_dojo'],
      primaryShopId: 'shop_dojo',
      locationHint: '코토바 만화카페·도장 (대장간)',
      blockedMsg: '무기 가게(코토바 만화카페·도장)에 방문해야 제련·구매할 수 있어요.'
    },
    items: {
      id: 'items',
      label: '아이템 상점',
      shopIds: ['shop_pharmacy', 'hj_photo', 'as_souvenir', 'ky_craft', 'os_market_shop', 'ok_market_shop', 'sp_snow_market_shop'],
      primaryShopId: 'shop_pharmacy',
      locationHint: '시부야 약국 · 하라주쿠 캔디 포토 · 아사쿠사 에도 기념품점 · 교토 기온 공예점 · 오사카 쿠로몬풍 시장 상점 · 오키나와 마키시풍 시장 상점 · 삿포로 니조풍 시장 상점',
      blockedMsg: '아이템 상점(시부야 약국·하라주쿠 캔디 포토·아사쿠사 에도 기념품점·교토 기온 공예점·오사카 시장 상점·오키나와 마키시풍 시장 상점·삿포로 니조풍 시장 상점)에 방문해야 구매·판매·제작할 수 있어요.'
    },
    ramen: {
      id: 'ramen',
      label: '음식점',
      shopIds: ['shop_ramen', 'hj_crepe', 'as_ningyoyaki', 'ky_wagashi', 'os_takoyaki_shop', 'os_okonomiyaki_shop', 'os_kushikatsu_shop', 'ok_soba_shop', 'ok_taco_rice_shop', 'sp_miso_ramen_shop', 'sp_jingisukan_shop'],
      primaryShopId: 'shop_ramen',
      locationHint: '시부야 라멘집 (一蘭) · 하라주쿠 밀키 크레페 · 아사쿠사 인형야키 · 교토 가모가와 화과자점 · 오사카 타코야키·오코노미야키·쿠시카츠 가게 · 오키나와 소바·섬 식당 · 삿포로 미소라멘·징기스칸 가게',
      blockedMsg: '음식점(시부야 라멘집·하라주쿠 밀키 크레페·아사쿠사 인형야키·교토 가모가와 화과자점·오사카 타코야키/오코노미야키/쿠시카츠 가게·오키나와 소바/섬 식당·삿포로 미소라멘/징기스칸 가게)에 방문해야 주문할 수 있어요.'
    },
    vending: {
      id: 'vending',
      label: '자동판매기',
      shopIds: ['street_vending'],
      primaryShopId: null,
      locationHint: '시부야 거리 자동판매기',
      blockedMsg: '거리 자동판매기 앞에서만 구매할 수 있어요.'
    }
  };
  let activeShopSession = null;

  function getShopCategories(shopId) {
    const cats = SHOP_CATEGORY_MAP[shopId];
    return cats ? [...cats] : [];
  }
  function getShopCategoryInfo(category) {
    const info = SHOP_CATEGORY_INFO[category];
    return info ? { ...info, shopIds: [...info.shopIds] } : null;
  }
  function openShopSession(shopId) {
    const cats = SHOP_CATEGORY_MAP[shopId];
    if (!cats || !cats.length) {
      activeShopSession = null;
      return null;
    }
    activeShopSession = { shopId, categories: [...cats], openedAt: Date.now() };
    return { ...activeShopSession, categories: [...activeShopSession.categories] };
  }
  function closeShopSession(shopId) {
    if (!shopId || (activeShopSession && activeShopSession.shopId === shopId)) {
      activeShopSession = null;
    }
  }
  function getActiveShopSession() {
    return activeShopSession
      ? { ...activeShopSession, categories: [...activeShopSession.categories] }
      : null;
  }
  function isShopCategoryActive(category) {
    return !!(activeShopSession && activeShopSession.categories.includes(category));
  }
  function requireShopCategory(category) {
    if (isShopCategoryActive(category)) {
      return { ok: true, session: getActiveShopSession() };
    }
    const info = SHOP_CATEGORY_INFO[category];
    return {
      ok: false,
      reason: 'shop_required',
      category,
      msg: info ? info.blockedMsg : '해당 상점에 방문해야 이용할 수 있어요.'
    };
  }
  function getGearShopCategory(itemOrId) {
    let slot = null;
    if (itemOrId && typeof itemOrId === 'object' && itemOrId.slot) {
      slot = itemOrId.slot;
    } else if (typeof itemOrId === 'string' && window.KotobaAvatarGear && window.KotobaAvatarGear.byId) {
      const it = window.KotobaAvatarGear.byId(itemOrId);
      if (it) slot = it.slot;
    }
    return slot === 'weapon' ? 'weapon' : 'clothing';
  }

  // Cycle 426: a first-time avatar-gear / pet-costume purchase is a
  // collection milestone, not a routine consumable buy. Dispatch
  // only after ownership is saved; equip toggles stay quiet and
  // all fashion is yen-priced (cycle 575, no paid items).
  function dispatchGearAcquired(detail) {
    try {
      window.dispatchEvent(new CustomEvent('kotoba:gear-acquired', { detail }));
    } catch (e) { /* non-browser */ }
  }

  function buyWardrobeItem(itemId, currency) {
    const gate = requireShopCategory('clothing');
    if (!gate.ok) return gate;
    const item = db.wardrobe.find((i) => i.id === itemId);
    if (!item) return { ok: false, msg: '아이템을 찾을 수 없습니다.' };
    if (profile.wardrobe.owned.includes(itemId)) return { ok: false, msg: '이미 보유 중인 아이템입니다.' };
    if (profile.level < item.requiredLevel) {
      return { ok: false, msg: `LV.${item.requiredLevel} 이상부터 구매할 수 있습니다!` };
    }
    if (currency === 'yen') {
      if (profile.yen < item.yenCost) return { ok: false, msg: `¥${item.yenCost.toLocaleString()}이 필요합니다.` };
      profile.yen -= item.yenCost;
    } else {
      if (profile.stamps < item.stampCost) return { ok: false, msg: `스탬프 ${item.stampCost}개가 필요합니다.` };
      profile.stamps -= item.stampCost;
    }
    profile.wardrobe.owned.push(itemId);
    normalizeWardrobeEquipped();
    profile.wardrobe.equipped[item.slot] = itemId;
    profile.wardrobe.activeItemId = itemId;
    saveProfile();
    dispatchGearAcquired({
      kind: 'costume', itemId, name: item.name,
      rarity: item.isRare ? 'epic' : 'common',
      currency: currency === 'yen' ? 'yen' : 'stamp',
      cost: currency === 'yen' ? item.yenCost : item.stampCost
    });
    return { ok: true, msg: `${item.name} 구매 및 착용 완료!`, item };
  }

  function toggleEquipItem(itemId) {
    const item = db.wardrobe.find((i) => i.id === itemId);
    if (!item || !profile.wardrobe.owned.includes(itemId)) return false;
    normalizeWardrobeEquipped();
    if (profile.wardrobe.equipped[item.slot] === itemId) {
      delete profile.wardrobe.equipped[item.slot];
      if (profile.wardrobe.activeItemId === itemId) {
        profile.wardrobe.activeItemId =
          Object.values(profile.wardrobe.equipped).find(Boolean) || null;
      }
    } else {
      profile.wardrobe.equipped[item.slot] = itemId;
      profile.wardrobe.activeItemId = itemId;
    }
    saveProfile();
    return true;
  }

  // Cycle 190: protagonist avatar gear. Logic/data live in
  // avatar-gear.js; here we only persist + notify 3D/multiplayer.
  function notifyAvatarGear() {
    try {
      window.dispatchEvent(new CustomEvent('kotoba:avatar-gear', {
        detail: { equipped: { ...(profile.avatarGear && profile.avatarGear.equipped || {}) } }
      }));
    } catch (e) { /* non-browser */ }
  }
  function getAvatarGear() {
    if (window.KotobaAvatarGear) window.KotobaAvatarGear.ensureGear(profile);
    return profile.avatarGear;
  }
  function buyAvatarGear(itemId) {
    if (!window.KotobaAvatarGear) return { ok: false, msg: '장비 데이터를 불러오지 못했습니다.' };
    const it = window.KotobaAvatarGear.byId ? window.KotobaAvatarGear.byId(itemId) : null;
    const gate = requireShopCategory(getGearShopCategory(it || itemId));
    if (!gate.ok) return gate;
    const res = window.KotobaAvatarGear.buyGear(profile, itemId);
    if (res.ok) {
      saveProfile();
      notifyAvatarGear();
      const bought = res.item || it || {};
      const acquire = bought.acquire || {};
      dispatchGearAcquired({
        kind: 'avatar', itemId, name: bought.name || '',
        rarity: bought.rarity || 'common',
        currency: 'yen',
        cost: acquire.yen
      });
    }
    return res;
  }
  function toggleAvatarGear(itemId) {
    if (!window.KotobaAvatarGear) return false;
    const ok = window.KotobaAvatarGear.toggleEquipGear(profile, itemId);
    if (ok) { saveProfile(); notifyAvatarGear(); }
    return ok;
  }

  function buyStreakFreeze() {
    if (profile.stamps < STREAK_FREEZE_COST) return { ok: false, msg: `스트릭 보호권은 스탬프 ${STREAK_FREEZE_COST}개가 필요합니다.` };
    profile.stamps -= STREAK_FREEZE_COST;
    profile.streakFreezes += 1;
    saveProfile();
    // Cycle 484: meta-purchase celebration (queued by game.js while
    // the phone is open). Dispatch only after the purchase is saved.
    try {
      window.dispatchEvent(new CustomEvent('kotoba:meta-purchase', {
        detail: { kind: 'freeze', count: profile.streakFreezes }
      }));
    } catch (e) { /* non-browser */ }
    return { ok: true, msg: `스트릭 보호권 구매 완료! (보유: ${profile.streakFreezes}개)`, count: profile.streakFreezes };
  }

  // Cycle 38 repeatable endgame sink: costumes (253 stamps total)
  // and streak freezes were the only stamp/yen outlets, so both
  // currencies piled up dead after the shop was bought out. The
  // offering converts stamps/yen into purification points at a
  // lossy rate vs the tier reward (20 stamps or ¥20,000 -> +10
  // points; a tier pays back only 5 stamps / ¥3,000), with no
  // combat power attached.
  const OFFERING = { stamps: 20, yen: 20000, purified: 10 };
  function buyPurificationOffering(currency) {
    if (currency === 'yen') {
      if (profile.yen < OFFERING.yen) return { ok: false, msg: `공물에는 ¥${OFFERING.yen.toLocaleString()}이 필요합니다.` };
      profile.yen -= OFFERING.yen;
    } else {
      if (profile.stamps < OFFERING.stamps) return { ok: false, msg: `공물에는 스탬프 ${OFFERING.stamps}개가 필요합니다.` };
      profile.stamps -= OFFERING.stamps;
    }
    const res = awardReward({ purified: OFFERING.purified });
    const p = getPurification();
    // Cycle 484: offering celebration. This also fixes the tier-up
    // VFX being unreachable from the phone (handleStudyReward is not
    // called on this path); game.js queues it for phone close.
    try {
      window.dispatchEvent(new CustomEvent('kotoba:meta-purchase', {
        detail: {
          kind: 'offering', currency: currency === 'yen' ? 'yen' : 'stamp',
          tierUp: res.purificationTierUp || 0
        }
      }));
    } catch (e) { /* non-browser */ }
    return {
      ok: true,
      msg: res.purificationTierUp
        ? `언령 공물 봉헌! 정화 ${res.purificationTierUp}단계 달성 (스탬프 +${res.stamps}, ¥${res.yen.toLocaleString()})`
        : `언령 공물 봉헌! 정화 +${OFFERING.purified} (다음 단계까지 ${p.nextIn})`,
      purificationTierUp: res.purificationTierUp
    };
  }

  function setActiveCharacter(charId) {
    const found = CHARACTERS.find((c) => c.id === charId);
    if (!found) return false;
    profile.activeCharacter = found.id;
    saveProfile();
    return true;
  }

  function getActiveCharacter() {
    return CHARACTERS.find((c) => c.id === profile.activeCharacter) || CHARACTERS[0];
  }

  function getItemMascotSrc(itemId, charId) {
    const breed = CHARACTERS.some((c) => c.id === charId)
      ? charId
      : (profile.activeCharacter || 'shiba');
    if (!itemId) return `assets/mascot/${breed}-base.webp`;
    return `assets/mascot/${breed}-${itemId}.webp`;
  }

  function renderShibaAvatarHtml(sizePx, extraClass) {
    const sz = sizePx || 64;
    const activeId = profile.wardrobe.activeItemId || Object.values(profile.wardrobe.equipped || {}).find(Boolean) || null;
    const activeItem = activeId ? db.wardrobe.find((w) => w.id === activeId) : null;
    const src = getItemMascotSrc(activeItem ? activeItem.id : null, profile.activeCharacter);
    const charMeta = getActiveCharacter();

    return `
      <div class="shiba-avatar ${extraClass || ''}" style="width:${sz}px;height:${sz}px">
        <img src="${src}" alt="${escapeHtml(charMeta.name)}" class="shiba-base">
      </div>
    `;
  }

  // --- WRITING / DIARY SUBMISSION ---
  // Cycle 669: a valid review only needed 3 Japanese characters,
  // so あああ (or the same kana repeated to any length) paid the
  // full diary reward (stamps/yen/DIARY progress) three times a
  // day. Full tier now needs a substantive sentence: 8+ Japanese
  // characters, 5+ distinct, and enough variety that repetition
  // padding cannot pass. Short/repetitive entries still get
  // feedback and the capped decayed XP, and the full slot is
  // preserved for a real sentence.
  function writingRewardPlan(review) {
    const chars = Math.max(0, Number(review && review.jpCharCount) || 0);
    const distinct = Math.max(0, Number(review && review.distinctJpCharCount) || 0);
    const substantive = chars >= 8 && distinct >= 5 && distinct / chars >= 0.35;
    if (!substantive) return { tier: 'short', reward: { xp: 5 } };
    const bonus = (Number(review.overallScore) || 0) >= 85 ? 10 : 0;
    return {
      tier: 'full',
      reward: { xp: 15 + bonus, stamps: 2, yen: 720, purified: 4, questType: 'DIARY' }
    };
  }

  function saveWritingEntry(promptTitle, rawText, opts) {
    const review = reviewJapaneseText(promptTitle, rawText);
    if (!review.valid) return { review, reward: null };
    const cleanedText = filterJapaneseOnly(rawText).trim();
    // Cycle 612: resubmitting the exact same sentence back-to-back
    // paid again every tap (the textarea keeps its text). The
    // review is still returned, but nothing is stored or paid.
    // Writing-ougi entries (skipReward) neither trigger nor count
    // as the duplicate source, so casting with a diary sentence
    // still works.
    if (!(opts && opts.skipReward)) {
      const latest = Array.isArray(profile.writings) ? profile.writings[0] : null;
      if (latest && latest.prompt !== '文章奥義 작문'
        && latest.original === cleanedText
        && toDateStr(new Date(latest.createdAt)) === toDateStr(new Date())) {
        return {
          review,
          reward: { xp: 0, stamps: 0, yen: 0 },
          rewardNote: '같은 문장을 연속으로 제출했어요. 문장을 바꿔서 제출하면 보상을 받을 수 있어요.',
          duplicate: true
        };
      }
    }
    profile.completed.writings = (profile.completed.writings || 0) + 1;
    profile.writings.unshift({
      id: 'w-' + Date.now(),
      prompt: promptTitle,
      original: cleanedText,
      improved: review.improvedText,
      score: review.overallScore,
      createdAt: new Date().toISOString()
    });
    if (profile.writings.length > 20) profile.writings.length = 20;
    // Cycle 606: writing ougi records the entry but must not claim
    // a diary reward slot — unleashOugiAttack already pays the
    // chant-slot reward (guide: 작문 오의와 영창이 같은 횟수).
    if (opts && opts.skipReward) { saveProfile(); return { review, reward: null, rewardNote: '' }; }
    // Cycle 28: full diary reward DIARY_FULL_REWARD_PER_DAY times a
    // day. Cycle 612: the decayed reward is XP-only (like sign and
    // chant decay) and capped at DIARY_DECAY_REWARD_PER_DAY; it
    // used to pay yen + purification on every resubmit forever.
    // Cycle 669: short/repetitive entries never claim a full slot.
    const plan = writingRewardPlan(review);
    const fullReward = plan.tier === 'full'
      && claimRewardSlot('diary', DIARY_FULL_REWARD_PER_DAY);
    if (fullReward) {
      const reward = awardReward(plan.reward);
      return { review, reward, rewardNote: '' };
    }
    if (claimRewardSlot('diaryDecay', DIARY_DECAY_REWARD_PER_DAY)) {
      const reward = awardReward({ xp: 5 });
      return {
        review, reward,
        rewardNote: plan.tier === 'short'
          ? '짧은 작문이라 감쇠 보상만 받았어요. 일본어 8글자 이상으로 한 문장을 써보면 전액 보상을 받을 수 있어요.'
          : `오늘 작문 전액 보상(${DIARY_FULL_REWARD_PER_DAY}회)은 다 받았어요. 이후에는 감쇠 보상이 적용돼요.`
      };
    }
    saveProfile();
    return {
      review,
      reward: { xp: 0, stamps: 0, yen: 0 },
      rewardNote: plan.tier === 'short'
        ? '짧은 작문 감쇠 보상은 오늘 다 받았어요. 일본어 8글자 이상 문장으로 제출하면 전액 보상을 받을 수 있어요.'
        : '오늘 작문 보상은 모두 받았어요. 첨삭은 계속 받을 수 있어요.'
    };
  }

  // Cycle 130: writing history guide. Stored entries cap at 20 but the
  // write tab showed only the newest 6 improved lines — no prompt, no
  // original, no listen/delete, no stats — and the submit button kept
  // promising the full reward (+15 XP, stamps +2) after today's
  // DIARY_FULL_REWARD_PER_DAY full rewards were already claimed, when
  // saveWritingEntry actually pays the decayed reward. Read model
  // mirrors the cap via rewardSlotCount without claiming a slot.
  function getWritingGuide() {
    const entries = Array.isArray(profile.writings) ? profile.writings : [];
    const today = toDateStr(new Date());
    const used = rewardSlotCount('diary');
    const scores = entries.map((w) => Number(w.score) || 0);
    return {
      total: (profile.completed && profile.completed.writings) || 0,
      stored: entries.length,
      todayCount: entries.filter((w) => toDateStr(new Date(w.createdAt)) === today).length,
      avgScore: scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null,
      bestScore: scores.length ? Math.max(...scores) : null,
      fullCap: DIARY_FULL_REWARD_PER_DAY,
      fullUsed: used,
      fullLeft: Math.max(0, DIARY_FULL_REWARD_PER_DAY - used),
      decayCap: DIARY_DECAY_REWARD_PER_DAY,
      decayLeft: Math.max(0, DIARY_DECAY_REWARD_PER_DAY - rewardSlotCount('diaryDecay')),
      entries: entries.map((w) => ({
        id: w.id, prompt: w.prompt || '', original: w.original || '',
        improved: w.improved || '', score: Number(w.score) || 0,
        createdAt: w.createdAt, changed: !!w.original && !!w.improved && w.original !== w.improved,
      })),
    };
  }
  // Deleting a stored entry never touches completed.writings (the
  // lifetime count achievements read) or rewards already paid.
  function deleteWritingEntry(id) {
    if (!Array.isArray(profile.writings)) return false;
    const before = profile.writings.length;
    profile.writings = profile.writings.filter((w) => w.id !== id);
    if (profile.writings.length === before) return false;
    saveProfile();
    return true;
  }


  // Cycle 154: overall completion guide. The stats card showed
  // eight bare numbers, so there was no single place answering
  // "how complete is this game for me, and what is closest to
  // done?" — denominators were scattered across tabs (vocab 852,
  // keigo/diary 300 each, quotes 32, grammar/idioms 100 each,
  // mob dex 22, stamps 19, costumes 20, weapons 5, main quests 8,
  // side quests 6, elevators 5, achievement tiers 99). This read
  // model aggregates them: profile-side counts are read here
  // (vocab collected via the batch deck index), RPG-side counts
  // arrive as opts because that module lazy-loads (street-guide
  // pattern). Denominators prefer loaded db lengths and fall back
  // to the authored constants; nothing is mutated.
  function getCompletionGuide(opts) {
    const o = opts || {};
    const num = (v) => Math.max(0, Math.floor(Number(v) || 0));
    const completed = isPlainObject(profile.completed) ? profile.completed : {};
    const listLen = (v) => (Array.isArray(v) ? v.length : 0);
    const vocab = Array.isArray(db.vocab) ? db.vocab : [];
    const index = lazyDeckIndex();
    let vocabCollected = 0;
    for (const entry of vocab) {
      if (codexStateWithDeckIndex(entry, index) === 'collected') vocabCollected++;
    }
    const cat = (id, label, done, total) => {
      const t = Math.max(1, num(total));
      const d = Math.min(t, num(done));
      return {
        id, label, done: d, total: t, remaining: t - d,
        pct: Math.round((d / t) * 100), complete: d >= t,
      };
    };
    const categories = [
      cat('vocab', '단어 도감 수집', vocabCollected, vocab.length || 852),
      cat('keigo', '경어 레슨', listLen(completed.keigo), (db.keigo || []).length || 300),
      cat('diaries', '일기 레슨', listLen(completed.diaries), (db.diaries || []).length || 300),
      cat('quotes', '애니 명대사', listLen(completed.quotes), (db.animeQuotes || []).length || 32),
      cat('grammar', '문법 도감 퀴즈', listLen(completed.grammar), (db.grammar || []).length || 100),
      cat('idioms', '관용구 도감 퀴즈', listLen(completed.idioms), (db.idioms || []).length || 100),
      cat('mobdex', '몬스터 도감', o.mobdex, o.mobdexTotal || 22),
      cat('stamps', '명소 도장', o.stamps, o.stampsTotal || 19),
      cat('costumes', '코스튬', listLen(profile.wardrobe && profile.wardrobe.owned),
        (db.wardrobe || []).length || 20),
      cat('weapons', '무기', o.weapons, o.weaponsTotal || 5),
      cat('mainQuests', '메인 퀘스트', o.mainQuests, o.mainQuestsTotal || 8),
      cat('sideQuests', '서브 퀘스트', o.sideQuests, o.sideQuestsTotal || 18),
      cat('elevators', '미궁 엘리베이터', o.elevators, o.elevatorsTotal || 5),
      cat('achievements', '업적 티어', o.achievementTiers, o.achievementTiersTotal || 99),
    ];
    const done = categories.reduce((sum, c) => sum + c.done, 0);
    const total = categories.reduce((sum, c) => sum + c.total, 0);
    const incomplete = categories.filter((c) => !c.complete);
    const nearest = incomplete.length
      ? [...incomplete].sort((a, b) => (a.remaining - b.remaining) || (b.pct - a.pct))[0]
      : null;
    return {
      categories,
      done, total,
      overallPct: total ? Math.round((done / total) * 1000) / 10 : 0,
      completeCount: categories.filter((c) => c.complete).length,
      categoryCount: categories.length,
      nearest,
    };
  }

  // Cycle 155: costume bonus guide. Shop cards showed name, level,
  // slot and price only, while each costume's stat bonus lived in
  // rpg-data COSTUME_BONUSES and only the equipped sum surfaced in
  // the guild hub — so nothing could be compared before buying.
  // Bonuses arrive as opts (rpg-data lazy-loads); equipped state is
  // read without normalizeWardrobeEquipped so nothing mutates.
  function getCostumeGuide(opts) {
    const o = opts || {};
    const bonuses = isPlainObject(o.bonuses) ? o.bonuses : {};
    const wardrobe = Array.isArray(db.wardrobe) ? db.wardrobe : [];
    const w = isPlainObject(profile.wardrobe) ? profile.wardrobe : {};
    const owned = new Set(Array.isArray(w.owned) ? w.owned : []);
    const equippedMap = isPlainObject(w.equipped) ? w.equipped : {};
    const level = Math.max(1, Math.floor(Number(profile.level) || 1));
    const SLOT_LABELS = { head: '머리', neck: '목', ear: '귀', face: '얼굴', body: '몸통' };
    const stampsNow = Math.max(0, Math.floor(Number(profile.stamps) || 0));
    const yenNow = Math.max(0, Math.floor(Number(profile.yen) || 0));
    const items = wardrobe.map((it) => {
      const b = isPlainObject(bonuses[it.id]) ? bonuses[it.id] : null;
      const isOwned = owned.has(it.id);
      const isLocked = !isOwned && level < (it.requiredLevel || 1);
      // Cycle 166: per-currency affordability so the shop can
      // disable buy buttons honestly and filter to buyable items
      // (mirrors buyWardrobeItem: either currency pays).
      const canBuyStamp = !isOwned && !isLocked && stampsNow >= (it.stampCost || 0);
      const canBuyYen = !isOwned && !isLocked && yenNow >= (it.yenCost || 0);
      return {
        id: it.id, name: it.name, slot: it.slot,
        slotLabel: SLOT_LABELS[it.slot] || it.slot,
        requiredLevel: it.requiredLevel || 1,
        stampCost: it.stampCost || 0, yenCost: it.yenCost || 0,
        isRare: !!it.isRare,
        owned: isOwned,
        equipped: isOwned && equippedMap[it.slot] === it.id,
        locked: isLocked,
        canBuyStamp, canBuyYen, buyable: canBuyStamp || canBuyYen,
        bonusLabel: b && b.label ? String(b.label) : '',
        bonus: b ? {
          atkPct: b.atkPct || 0, dropPct: b.dropPct || 0, yenPct: b.yenPct || 0,
          critPct: b.critPct || 0, spRegenPct: b.spRegenPct || 0, maxHp: b.maxHp || 0,
        } : null,
      };
    });
    const equipped = items.filter((i) => i.equipped);
    const sum = { atkPct: 0, dropPct: 0, yenPct: 0, critPct: 0, spRegenPct: 0, maxHp: 0 };
    for (const i of equipped) {
      if (!i.bonus) continue;
      for (const k of Object.keys(sum)) sum[k] += i.bonus[k] || 0;
    }
    const parts = [];
    if (sum.atkPct) parts.push(`ATK +${sum.atkPct}%`);
    if (sum.maxHp) parts.push(`HP +${sum.maxHp}`);
    if (sum.yenPct) parts.push(`¥ 획득 +${sum.yenPct}%`);
    if (sum.dropPct) parts.push(`드롭률 +${sum.dropPct}%`);
    if (sum.critPct) parts.push(`치명타 +${sum.critPct}%`);
    if (sum.spRegenPct) parts.push(`SP회복 +${sum.spRegenPct}%`);
    const slots = Object.keys(SLOT_LABELS).map((slot) => {
      const inSlot = items.filter((i) => i.slot === slot);
      const eq = inSlot.find((i) => i.equipped) || null;
      return {
        slot, label: SLOT_LABELS[slot],
        owned: inSlot.filter((i) => i.owned).length, total: inSlot.length,
        equippedId: eq ? eq.id : null, equippedName: eq ? eq.name : '',
        equippedBonusLabel: eq ? eq.bonusLabel : '',
      };
    });
    // Cycle 166: cheapest means actually affordable now (either
    // currency), matching the summary wording; unlocked-but-broke
    // items no longer pose as buyable.
    const affordable = items.filter((i) => i.buyable);
    const cheapest = affordable.length
      ? [...affordable].sort((a, b) => (a.stampCost - b.stampCost) || (a.requiredLevel - b.requiredLevel))[0]
      : null;
    const lockedItems = items.filter((i) => i.locked);
    const nextUnlock = lockedItems.length
      ? [...lockedItems].sort((a, b) => (a.requiredLevel - b.requiredLevel) || (a.stampCost - b.stampCost))[0]
      : null;
    return {
      items, slots,
      owned: items.filter((i) => i.owned).length, total: items.length,
      equippedCount: equipped.length, slotCount: slots.length,
      equippedBonus: sum, equippedLabel: parts.join(' · '),
      cheapest, nextUnlock, level,
      stamps: stampsNow,
      yen: yenNow,
    };
  }

  // Cycle 106: grammar (100) and idioms (100) were the only study
  // content with no deterministic quiz or completion loop — grammar
  // quizzes existed in data but were reachable only as a random
  // sign-quiz roll (level-filtered down to 1-18 items), idioms had
  // no authored quiz at all, and neither kind had a completed list,
  // stats denominator, or achievement. The codex card now opens its
  // own quiz: authored grammar question, generated idiom meaning
  // question (same length-matched distractors as the sign quiz).
  // Card content is visible above the quiz, so the FSRS signal is
  // assisted, never clean. First completion pays (daily-capped);
  // repeats pay nothing, so the loop cannot be farmed.
  function grammarSrsWord(g) {
    const first = (g.comparisonPoints || [])[0];
    return {
      word: g.title, reading: g.level, meaning: g.summary,
      exampleJa: first ? first.exampleJa.replace(/\[([^|]+)\|[^\]]+\]/g, '$1') : '',
      exampleReading: first ? first.exampleJa.replace(/\[([^|]+)\|([^\]]+)\]/g, '$2') : '',
      exampleKo: first ? first.exampleKo : '',
      source: '헷갈리는 문법', cardType: 'grammar',
      categoryLabel: g.categoryLabel || ''
    };
  }
  function idiomSrsWord(i) {
    return {
      word: i.idiom, reading: i.reading, meaning: i.actualMeaning,
      exampleJa: i.exampleJa, exampleReading: i.exampleReading || '',
      exampleKo: i.exampleKo,
      source: `관용구 (${i.categoryLabel})`, cardType: 'idiom',
      categoryLabel: i.categoryLabel || ''
    };
  }
  function getCodexQuiz(kind, id) {
    if (!db.loaded) return null;
    if (kind === 'grammar') {
      const g = db.grammar.find((x) => x.id === id);
      if (!g || !g.quiz || !Array.isArray(g.quiz.options)) return null;
      const mixed = shuffledOptions(g.quiz.options, g.quiz.answerIndex);
      return { kind, id: g.id, title: g.title,
        questionHtml: annotateKanjiHtml(g.quiz.question, profile.pitchAccentOn),
        options: mixed.options, answerIndex: mixed.answerIndex,
        hint: g.tip ? String(g.tip).replace(/^💡\s*/, '') : g.summary,
        explanation: `${g.quiz.explanation || ''} ${quizExplanationExtras(vocabInTexts([g.quiz.question, g.quiz.options[g.quiz.answerIndex]]), [{ rule: g.title, explanation: g.coreDifference || g.summary }])}`.trim(),
        done: (profile.completed.grammar || []).includes(g.id),
        srsWord: grammarSrsWord(g) };
    }
    if (kind === 'idioms') {
      const i = db.idioms.find((x) => x.id === id);
      if (!i) return null;
      const distractors = pickIdiomDistractors(i, 3);
      if (distractors.length < 3) return null;
      const mixed = shuffledOptions(
        [i.actualMeaning, ...distractors.map((d) => d.actualMeaning)], 0);
      return { kind, id: i.id, title: i.idiom,
        questionHtml: `${buildRubyHtml(i.idiom, i.reading, profile.pitchAccentOn)}의 실제 의미는?`,
        options: mixed.options, answerIndex: mixed.answerIndex,
        hint: `직역 힌트: "${i.literalMeaning}"`,
        explanation: `「${i.idiom}(${i.reading})」 = ${i.actualMeaning} (직역: ${i.literalMeaning})${i.originOrTip ? ` — ${i.originOrTip}` : ''}${i.exampleJa ? ` 예문: ${i.exampleJa} (${i.exampleKo})` : ''}`,
        done: (profile.completed.idioms || []).includes(i.id),
        srsWord: idiomSrsWord(i) };
    }
    return null;
  }
  // Cycle 657: a wrong codex pick only disabled that option, so
  // clicking through the remaining options (elimination) still
  // paid the full first-completion reward (stamp + yen 300) and
  // burned a daily full-reward slot -- the residual surface after
  // cycle 656 decayed anime/diary retries. Full reward now needs
  // a first-try pass via the shared lessonFullRewardDecision; an
  // elimination pass still records completion with the small
  // capped-out XP and does not claim a full-reward slot.
  function answerCodexQuiz(kind, id, correct, wrongCount) {
    const quiz = getCodexQuiz(kind, id);
    if (!quiz) return null;
    recordQuizOutcome([quiz.srsWord], !!correct, 'codex', { exposure: 'assisted' });
    if (!correct) {
      noteLessonQuizFail(kind, id); // cycle 664: survives reload
      return { correct: false, first: false, reward: null,
        completedCount: (profile.completed[kind] || []).length };
    }
    const persistedFails = lessonQuizFailCount(kind, id); // cycle 664
    const first = markCompleted(kind, id);
    let reward = null;
    if (first) {
      reward = lessonFullRewardDecision(first,
        effectiveLessonWrongCount(persistedFails, wrongCount))
        && claimRewardSlot('codexQuiz', CODEX_QUIZ_FULL_REWARD_PER_DAY)
        ? awardReward({ xp: 10, stamps: 1, yen: 300, purified: 1, questType: 'QUIZ' })
        // Cycle 667: decayed tier is XP-only with no questType, like
        // sign/level-test/lesson decay -- elimination passes across
        // 200 codex entries must not farm daily QUIZ progress/streak.
        : awardReward({ xp: 5 });
    }
    return { correct: true, first, reward,
      completedCount: (profile.completed[kind] || []).length };
  }

  function markCompleted(kind, id) {
    if (!profile.completed[kind]) profile.completed[kind] = [];
    if (!profile.completed[kind].includes(id)) {
      profile.completed[kind].push(id);
      clearLessonQuizFails(kind, id); // cycle 664
      saveProfile();
      return true;
    }
    return false;
  }

  window.KotobaStudy = {
    init,
    ensureData,
    isDataLoaded,
    getFailedData,
    retryFailedData,
    parseSourceCategory,
    cardCategoryLabel,
    db,
    profile,
    saveProfile,
    flushSaveProfile,
    cancelPendingSave,
    getSaveSyncState: () => ({ baseRev, tabId }),
    LEVEL_THRESHOLDS,
    LEVEL_TITLES,
    CHARACTERS,
    setActiveCharacter,
    getActiveCharacter,
    getItemMascotSrc,
    calculateLevel,
    xpProgress,
    getLevelTitle: (lv) => LEVEL_TITLES[clamp(lv || 1, 1, MAX_LEVEL)] || LEVEL_TITLES[1],
    escapeHtml,
    iconHtml,
    parseMonoRubyHtml,
    buildRubyHtml,
    renderRubySegmentsHtml,
    annotateKanjiHtml,
    quizExplanationExtras,
    vocabInTexts,
    calculateFSRS,
    dueDayStartMs,
    cardDueMs,
    studyDayStartMs,
    studyDayStr,
    getFSRSPreviewIntervals,
    normalizeFsrsRetention,
    retentionIntervalFactor,
    setFsrsRetention,
    FSRS_RETENTION_STEPS,
    normalizeNewCardDailyLimit,
    newCardQuotaDecision,
    setNewCardDailyLimit,
    NEW_CARD_LIMIT_STEPS,
    normalizeReviewSessionSize,
    reviewSessionPlanDecision,
    getReviewSessionGoal,
    setReviewSessionSize,
    REVIEW_SESSION_SIZE_STEPS,
    normalizeEasyWeekdays,
    kstWeekdayOfMs,
    isEasyDueDay,
    setEasyWeekdays,
    formatNextReview,
    cardTypeOf,
    CARD_TYPE_LABELS,
    FSRS_MAX_INTERVAL_DAYS,
    FSRS_MAX_INTERVAL_CEILING_DAYS,
    fsrsMaxIntervalDays,
    loadBalancedIntervalDays,
    getReviewWorkload,
    queuePriorityForEntry,
    queuePriorityOf,
    registerWord,
    deckKeyForEntry,
    cardKeyOf,
    cardForEntry,
    deckCardsByWord,
    cardForEntryWithDeckIndex,
    toDateStr,
    anyCardForWord,
    resolveCardKey,
    normalizedReading,
    keigoVocabEntry,
    diaryVocabEntry,
    nestedGrammarEntry,
    refreshDeckContent,
    exampleQuality,
    getShopRegular,
    touchShopProp,
    claimMenuCompletion,
    claimVendingWordCompletion,
    getNpcAffinity,
    addNpcAffinity,
    getShopGuide,
    getAffinityGuide,
    AFFINITY_THRESHOLDS,
    AFFINITY_TITLES,
    markSeenWords,
    getSeenWordCount,
    isSeenWord,
    codexState,
    codexStateWithDeckIndex,
    matchesCodexSearch,
    BEGINNER_CATEGORY,
    BEGINNER_STARTER_COUNT,
    BEGINNER_BATCH_SIZE,
    getBeginnerTrack,
    addBeginnerWords,
    getWordCollectionGuide,
    addSeenWords,
    pickUncollectedWord,
    getDueReviews,
    getDueReviewCount,
    getAllDeckWords,
    getAnkiExport,
    ankiExportText,
    addCustomWord,
    addCustomWords,
    customWordListDecision,
    updateCustomWord,
    deleteCustomWord,
    customWordDecision,
    customCardDecision,
    getWaitingCount,
    getSuspendedCount,
    getLeechCount,
    leechDecision,
    leechCrossed,
    getReviewAheadCards,
    getReviewAheadCount,
    reviewAheadDecision,
    getPostponePreview,
    postponeReviews,
    postponeDecision,
    normalizePostponeDays,
    POSTPONE_DAY_STEPS,
    setCardSuspended,
    searchDeck,
    promoteQueuedWords,
    isDueWord,
    submitReview,
    undoLastReview,
    _reviewUndoDecision: reviewUndoDecision,
    submitCombatRecall,
    recordQuizOutcome,
    keigoQuizSrsWord,
    pickQuizSignalWord,
    QUIZ_SOURCE_LABELS,
    REVIEW_MODES,
    REVIEW_MODE_LABELS,
    chooseReviewMode,
    planReviewSession,
    getWeeklyGoal,
    claimWeeklyGoalReward,
    getReturnSummary,
    getStreakGuide,
    getLevelGuide,
    getStampGuide,
    getYenGuide,
    getXpGuide,
    WEEKLY_ACTIVE_TARGET,
    WEEKLY_REVIEW_TARGET,
    WEEKLY_COMBAT_TARGET,
    recordCombatProgress,
    buildReviewChoices,
    getReviewChoicePool,
    lengthMatchedOrder,
    glossSenses,
    glossesOverlap,
    checkTypedAnswer,
    speechPracticeDecision,
    romajiToKana,
    clozeExample,
    calibratedRating,
    activeClockShiftMs,
    getReviewWeakness,
    petBondLevel,
    getPetBond,
    getPetBondGuide,
    getPetSkillGuide,
    addPetBond,
    PET_BOND_THRESHOLDS,
    PET_BOND_TALK_DAILY_MAX,
    consumeStorageNotice,
    REVIEW_SESSION_GOAL,
    NEW_CARD_DAILY_LIMIT,
    isBookmarked,
    toggleBookmark,
    getTodayQuests,
    getTodayPlan,
    getImportantAlertCount,
    claimClaimableQuests,
    awardReward,
    claimQuestReward,
    claimRewardSlot,
    claimParryReward,
    claimLessonRepeatReward,
    claimDecayedReward,
    claimDialogueQuizReward,
    claimChantReward,
    claimPurgePartialReward,
    claimPetLuckyYen,
    PET_LUCKY_YEN_HITS_PER_DAY,
    LESSON_DECAY_REWARD_PER_DAY,
    SIGN_DECAY_REWARD_PER_DAY,
    CHANT_DECAY_REWARD_PER_DAY,
    PURGE_DECAY_REWARD_PER_DAY,
    LEVEL_TEST_DECAY_REWARD_PER_DAY,
    ARENA_DECAY_REWARD_PER_DAY,
    BOSS_DECAY_REWARD_PER_DAY,
    rewardSlotCount,
    getDailyRewardGuide,
    getWeatherGuide,
    getRareEventGuide,
    getStreetGuide,
    getSpecialModeGuide,
    getDailyQuestGuide,
    getReviewScheduleGuide,
    SIGN_FULL_REWARD_PER_DAY,
    PURGE_FULL_REWARD_PER_DAY,
    BOSS_FULL_REWARD_PER_DAY,
    CHANT_FULL_REWARD_PER_DAY,
    ARENA_FULL_REWARD_PER_DAY,
    PARRY_FULL_REWARD_PER_DAY,
    PARRY_DECAY_REWARD_PER_DAY,
    getWordOfTheDay,
    getGuidedRecommendation,
    getNextLesson,
    lessonProgress,
    getSignQuiz,
    shuffledOptions,
    pickDifferentQuizIndex,
    reshuffledOptions,
    lessonFullRewardDecision,
    lessonQuizFailCount,
    noteLessonQuizFail,
    notePendingQuizFail,
    pendingQuizFailCount,
    keigoQuizExplanation,
    getVenueKeigoLesson,
    getBossParryChallenge,
    generateLevelTest,
    gradeLevelTest,
    levelTestRewardPlan,
    getLevelTestGuide,
    filterRomajiInput,
    filterJapaneseOnly,
    reviewJapaneseText,
    writingRewardPlan,
    saveWritingEntry,
    getWritingGuide,
    getCompletionGuide,
    getCostumeGuide,
    deleteWritingEntry,
    buyWardrobeItem,
    toggleEquipItem,
    getAvatarGear,
    buyAvatarGear,
    toggleAvatarGear,
    getShopCategories,
    getShopCategoryInfo,
    openShopSession,
    closeShopSession,
    getActiveShopSession,
    isShopCategoryActive,
    requireShopCategory,
    getGearShopCategory,
    getEquippedCostumeIds,
    buyStreakFreeze,
    buyPurificationOffering,
    OFFERING,
    getPurification,
    getPurificationGuide,
    purificationTierOf,
    MAX_LEVEL,
    renderShibaAvatarHtml,
    markCompleted,
    getCodexQuiz,
    answerCodexQuiz,
    CODEX_QUIZ_FULL_REWARD_PER_DAY,
    isZoneUnlocked,
    unlockZone,
    getTownProgress,
    updateTownProgress,
    toDateStr,
    sanitizeProfile
  };
})();
