#!/usr/bin/env node
/**
 * Generate Gemini TTS MP3s for every static text that used to fall back to
 * browser speechSynthesis (user feedback 2026-12-21: quest lines, word
 * pronunciations and study sentences sounded like basic TTS).
 *
 * Covered sets (deduped by exact runtime text):
 *   - quest jpPrompt + story intro/choice/outro/ending lines (speaker voices)
 *   - vocab + idiom readings, keigo/anime vocab readings, shop menu/board
 *     words, item/monster readings, landmark names (Kore)
 *   - vocab/idiom/grammar example sentences (Aoede)
 *   - grammar sign-quiz questions, ougi sentences, boss parry lines,
 *     time-word examples, onboarding word
 *   - cycle 342: road-zone lesson dialogue + pedestrian lines
 *     (roads-system.js ROAD_LIFE; runtime hashes line.text, so the
 *     manifest MP3 wins over browser TTS once generated)
 * Not covered: diary bodies/vocab (volume), dynamic composition text
 * (browser TTS fallback stays for those and for legacy deck cards).
 *
 * Runtime lookup: game/js/audio.js hashes the exact text with FNV-1a and
 * checks window.KOTOBA_VOICE_FILES (game/js/voice-manifest.js, generated
 * here) for assets/audio/voice/<key>.mp3 before using speechSynthesis.
 *
 * Same pipeline as generate_keigo_voices.mjs: Gemini TTS
 * (gemini-2.5-flash-preview-tts), key from env / .env / ~/.hermes/.env
 * (never logged, header auth), ffmpeg loudnorm to 64k MP3.
 *
 *   node scripts/generate_voice_manifest.mjs [--dry-run] [--limit N]
 *        [--concurrency N] [--only quest|word|example|misc|road]
 */
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import vm from "node:vm";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const OUT = path.join(ROOT, "game", "assets", "audio", "voice");
const MANIFEST_JS = path.join(ROOT, "game", "js", "voice-manifest.js");
const STATE = path.join(ROOT, "scripts", "voice_manifest_state.json");
const FFMPEG = process.env.FFMPEG || "ffmpeg";

const args = process.argv.slice(2);
const argVal = (name, dflt) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] !== undefined ? args[i + 1] : dflt;
};
const DRY_RUN = args.includes("--dry-run");
const LIMIT = Number(argVal("--limit", "0")) || 0;
const ONLY = argVal("--only", null);
const CONCURRENCY = Math.max(1, Number(argVal("--concurrency", "6")) || 6);

// FNV-1a 32-bit over UTF-16 code units + length. Must match audio.js.
export function voiceKey(text) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return `v${h.toString(36)}_${text.length}`;
}

const PERSONA = {
  Leda: "a cheerful young Japanese woman in her twenties, bright and polite",
  Charon: "a calm, deep-voiced Japanese man in his fifties, with quiet authority",
  Aoede: "a warm, professional Japanese woman in her thirties, polished hospitality tone",
  Orus: "a firm, composed Japanese man in his forties, formal and courteous",
  Kore: "a poised, professional Japanese woman in her forties, formal and courteous",
  Sulafat: "a warm, mature Japanese woman, gentle and courteous",
  Fenrir: "an energetic, gruff Japanese man in his thirties",
  Puck: "an upbeat Japanese man in his thirties",
};

// Quest speaker -> fixed voice (same character always sounds the same).
const SPEAKER_VOICE = [
  [/라멘|대장/, "Fenrir"], [/사범/, "Orus"], [/바리스타/, "Aoede"],
  [/역무원/, "Kore"], [/호텔|프런트/, "Sulafat"], [/약사|약국/, "Aoede"],
  [/여주인|오카미/, "Sulafat"], [/부장/, "Charon"], [/의사|선생/, "Kore"],
  [/토끼/, "Leda"], [/곰/, "Charon"],
];
const speakerVoice = (name) => {
  for (const [re, v] of SPEAKER_VOICE) if (re.test(name || "")) return v;
  return "Aoede";
};

// ------------------------------------------------------------- extraction --
const entries = new Map(); // exact runtime text -> {text, synth, voice, kind}
function add(text, voice, kind, synth) {
  const t = (text || "").trim();
  if (!t || entries.has(t)) return;
  entries.set(t, { text: t, synth: (synth || t).trim(), voice, kind, key: voiceKey(t) });
}
const cleanRuby = (s) => (s || "").replace(/\[([^|\]]+)\|[^\]]+\]/g, "$1");
const cleanFuriganaParens = (s) => (s || "").replace(/\(([ぁ-んァ-ヶー]+)\)/g, "");
const J = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, "game", "data", f), "utf8"));

function loadBrowserData(file) {
  const sandbox = { window: {}, console };
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(path.join(ROOT, "game", "js", file), "utf8"), sandbox);
  return sandbox.window;
}

function collect() {
  const vocab = J("vocab.json").words;
  const idioms = J("idioms.json").items;
  const grammar = J("grammar.json").items;
  const keigo = J("keigo.json");
  const anime = J("anime_quotes.json").items;

  // Quest lines first so speaker voices win dedupe over generic sets.
  const rpg = loadBrowserData("rpg-data.js").KotobaRpgData;
  for (const q of rpg.QUESTS || []) {
    add(q.jpPrompt, speakerVoice(q.giverName), "quest", cleanFuriganaParens(q.jpPrompt));
    const st = q.story;
    if (!st) continue;
    const lines = [...(st.intro || [])];
    for (const group of [st.outro, st.ending]) {
      if (group) for (const k of Object.keys(group)) lines.push(...group[k]);
    }
    for (const line of lines) add(line.jp, speakerVoice(line.speaker), "quest");
    for (const opt of (st.choice && st.choice.options) || []) {
      add(opt.jp, "Leda", "quest"); // player voice
      if (opt.word) {
        add(opt.word.reading, "Kore", "word");
        add(opt.word.exampleJa, "Aoede", "example");
      }
    }
  }
  for (const item of Object.values(rpg.ITEMS || {})) add(item.reading, "Kore", "word");
  for (const m of Object.values(rpg.MONSTERS || {})) add(m.reading || m.nameJa, "Kore", "word");
  for (const spot of rpg.STAMP_SPOTS || []) add(spot.nameJa, "Kore", "misc");

  const data = loadBrowserData("data.js").KotobaData;
  for (const s of data.ougiSentences || []) add(s.tts, "Leda", "misc");
  for (const b of data.bossParries || []) {
    add(b.tts, "Charon", "misc");
    for (const c of b.choices || []) add(c.jp, "Leda", "misc");
  }

  for (const w of vocab) { add(w.reading, "Kore", "word"); add(w.exampleJa, "Aoede", "example"); }
  for (const i of idioms) { add(i.reading, "Kore", "word"); add(i.exampleJa, "Aoede", "example"); }
  for (const g of grammar) {
    if (g.comparisonPoints && g.comparisonPoints[0]) {
      add(cleanRuby(g.comparisonPoints[0].exampleJa), "Aoede", "example");
    }
    if (g.quiz && g.quiz.question) add(g.quiz.question, "Kore", "misc");
  }
  for (const lesson of keigo) for (const v of lesson.vocab || []) add(v.reading, "Kore", "word");
  for (const q of anime) for (const v of q.vocab || []) add(v.reading, "Kore", "word");

  // Shop menu + board words live in interior-system.js / study-ui layout;
  // extract reading strings from SHOP_MENUS tuples and board word entries.
  const interior = fs.readFileSync(path.join(ROOT, "game", "js", "interior-system.js"), "utf8");
  const menuBlock = interior.slice(interior.indexOf("const SHOP_MENUS"), interior.indexOf("};", interior.indexOf("const SHOP_MENUS")));
  for (const m of menuBlock.matchAll(/\['[^']+',\s*'([^']+)',/g)) add(m[1], "Kore", "word");
  const studyUi = fs.readFileSync(path.join(ROOT, "game", "js", "study-ui.js"), "utf8");
  for (const m of studyUi.matchAll(/word:\s*\{\s*word:\s*'[^']+',\s*reading:\s*'([^']+)'/g)) add(m[1], "Kore", "word");

  // Cycle 342: road-zone content (roads-system.js ROAD_LIFE). Lesson
  // dialogue plays through playSequence -> recordedVoiceUrl(line.text),
  // ped bubbles speak line.jp; both hash the exact Japanese text.
  // Extract turn(speaker, text, ...) + pedLines jp from source, like
  // the SHOP_MENUS extraction above (the IIFE needs THREE to load).
  const ROAD_VOICE = {
    "여행객": "Leda", "사진작가": "Leda", "낚시꾼": "Puck", "캇파": "Puck",
    "찻집 주인": "Sulafat", "순례자": "Aoede", "다누키": "Puck",
    "어부": "Fenrir", "등대지기": "Aoede", "야도카리": "Puck",
    "눈조각가": "Leda", "온천 안내원": "Aoede", "유키다루마": "Puck",
  };
  const roads = fs.readFileSync(path.join(ROOT, "game", "js", "roads-system.js"), "utf8");
  const lifeBlock = roads.slice(roads.indexOf("const ROAD_LIFE"), roads.indexOf("let lifeChars"));
  for (const m of lifeBlock.matchAll(/turn\('([^']+)',\s*'([^']+)',/g)) {
    add(m[2], ROAD_VOICE[m[1]] || "Aoede", "road");
  }
  for (const m of lifeBlock.matchAll(/\{ jp: '([^']+)', ko:/g)) {
    add(m[1], "Aoede", "road");
  }

  // Time-word examples + onboarding + display-slot sentence (game.js/study-ui).
  for (const t of [
    "朝になりました。", "夕方の空がきれいです。", "夜の渋谷は明るいです。",
    "雨が降っています。傘を持ちましたか。", "雪が降っています。寒いですね。",
    "メリークリスマス！渋谷で雪が降っています。",
    "あさ", "ゆうがた", "よる", "あめ", "ゆき", "くりすます",
    "こうさてん", "夜のおすすめです。",
  ]) add(t, "Aoede", "misc");

  return [...entries.values()];
}

// ------------------------------------------------------------------ env ----
for (const envPath of [
  path.join(ROOT, ".env.local"), path.join(ROOT, ".env"),
  path.join(os.homedir(), ".hermes", ".env"),
]) {
  if (!fs.existsSync(envPath)) continue;
  for (const rawLine of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq <= 0) continue;
    const k = line.slice(0, eq).trim();
    const v = line.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
    if (!process.env[k]) process.env[k] = v;
  }
}
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
const GEMINI_TTS_MODEL = process.env.GEMINI_TTS_MODEL || "gemini-2.5-flash-preview-tts";

// ------------------------------------------------------------------ tts ----
async function pcmToMp3(pcmBuffer, outPath, sampleRate = 24000) {
  const tmpPcm = path.join(os.tmpdir(), `kotoba_voice_tts_${Date.now()}_${Math.random().toString(36).slice(2)}.pcm`);
  fs.writeFileSync(tmpPcm, pcmBuffer);
  try {
    await execFileAsync(FFMPEG, [
      "-y", "-v", "error", "-f", "s16le", "-ar", String(sampleRate), "-ac", "1", "-i", tmpPcm,
      "-af", "loudnorm=I=-16:TP=-1.5:LRA=11",
      "-codec:a", "libmp3lame", "-b:a", "64k", outPath,
    ]);
  } finally {
    if (fs.existsSync(tmpPcm)) fs.unlinkSync(tmpPcm);
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let consecutive429 = 0;
let circuitOpen = false;

async function synth(task, attempt = 1) {
  const style = task.kind === "word"
    ? "Say ONLY the following Japanese word, clearly, as a dictionary pronunciation"
    : "Say ONLY the following line naturally, at a clear learning pace";
  const prompt = attempt <= 2
    ? `Act as ${PERSONA[task.voice] || PERSONA.Kore}, speaking clear standard Japanese. ${style}:\n\n${task.synth}`
    : attempt <= 4
      ? `Read aloud in Japanese, in the voice of ${PERSONA[task.voice] || PERSONA.Kore}, exactly this transcript and nothing else:\n\n${task.synth}`
      : `Say in Japanese, politely and clearly: ${task.synth}`;
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(GEMINI_TTS_MODEL)}:generateContent`;
  let res;
  try {
    res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": GEMINI_API_KEY },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          responseModalities: ["AUDIO"],
          speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: task.voice } } },
        },
      }),
    });
  } catch (err) {
    if (attempt <= 5) { await sleep(3000 * attempt); return synth(task, attempt + 1); }
    throw new Error(`network: ${err.message}`);
  }
  if (res.status === 429 || res.status >= 500) {
    const body = await res.text().catch(() => "");
    if (res.status === 429) {
      consecutive429++;
      if (consecutive429 >= 24) circuitOpen = true;
    }
    if (attempt <= 6 && !circuitOpen) {
      const m = body.match(/"retryDelay":\s*"([\d.]+)s"/);
      const waitMs = m ? Math.min(120000, Number(m[1]) * 1000 + 1000)
                       : Math.min(60000, 4000 * 2 ** (attempt - 1)) + Math.random() * 2000;
      console.log(`  retry HTTP ${res.status} ${task.key} in ${(waitMs / 1000).toFixed(1)}s (attempt ${attempt})`);
      await sleep(waitMs);
      return synth(task, attempt + 1);
    }
    throw new Error(`Gemini TTS HTTP ${res.status}: ${body.slice(0, 200)}`);
  }
  if (!res.ok) {
    const txt = await res.text().catch(() => "");
    if (attempt <= 5) { await sleep(2000 * attempt); return synth(task, attempt + 1); }
    throw new Error(`Gemini TTS HTTP ${res.status}: ${txt.slice(0, 200)}`);
  }
  consecutive429 = 0;
  const json = await res.json();
  const part = json.candidates && json.candidates[0] && json.candidates[0].content &&
    json.candidates[0].content.parts && json.candidates[0].content.parts.find((p) => p.inlineData);
  if (!part) {
    if (attempt <= 5) { await sleep(2000 * attempt); return synth(task, attempt + 1); }
    throw new Error("no audio part in response");
  }
  const mime = part.inlineData.mimeType || "";
  const rateMatch = mime.match(/rate=(\d+)/);
  const sampleRate = rateMatch ? Number(rateMatch[1]) : 24000;
  return { pcm: Buffer.from(part.inlineData.data, "base64"), sampleRate };
}

// ----------------------------------------------------------------- main ----
async function main() {
  let tasks = collect();
  const byKind = {};
  for (const t of tasks) byKind[t.kind] = (byKind[t.kind] || 0) + 1;
  console.log(`collected ${tasks.length} unique texts`, byKind);
  const keys = new Set(tasks.map((t) => t.key));
  if (keys.size !== tasks.length) throw new Error(`voice key collision: ${tasks.length - keys.size}`);
  if (ONLY) tasks = tasks.filter((t) => t.kind === ONLY);
  // Quest lines first (user-visible), then words, examples, misc.
  const order = { quest: 0, road: 1, word: 2, example: 3, misc: 4 };
  tasks.sort((a, b) => order[a.kind] - order[b.kind]);
  if (LIMIT) tasks = tasks.slice(0, LIMIT);
  if (DRY_RUN) {
    for (const t of tasks.slice(0, 15)) console.log(t.kind, t.voice, t.key, t.text.slice(0, 60));
    console.log(`dry-run: ${tasks.length} tasks`);
    return;
  }
  if (!GEMINI_API_KEY) throw new Error("GEMINI_API_KEY not found in env/.env/~/.hermes/.env");
  fs.mkdirSync(OUT, { recursive: true });

  let state = {};
  try { state = JSON.parse(fs.readFileSync(STATE, "utf8")); } catch { /* fresh */ }
  let done = 0, skipped = 0, failed = 0;
  const queue = tasks.filter((t) => {
    const p = path.join(OUT, `${t.key}.mp3`);
    if (fs.existsSync(p) && fs.statSync(p).size > 2500 && state[t.key] === t.voice) { skipped++; return false; }
    return true;
  });
  console.log(`to generate ${queue.length}, skipped ${skipped}`);
  let idx = 0;
  async function worker() {
    while (idx < queue.length && !circuitOpen) {
      const task = queue[idx++];
      const outPath = path.join(OUT, `${task.key}.mp3`);
      const tmpPath = `${outPath}.tmp.mp3`;
      try {
        const { pcm, sampleRate } = await synth(task);
        await pcmToMp3(pcm, tmpPath, sampleRate);
        fs.renameSync(tmpPath, outPath);
        state[task.key] = task.voice;
        done++;
        if (done % 50 === 0) {
          fs.writeFileSync(STATE, JSON.stringify(state));
          console.log(`progress ${done}/${queue.length} failed=${failed}`);
        }
      } catch (err) {
        failed++;
        console.log(`FAIL ${task.kind} ${task.key} ${task.text.slice(0, 40)}: ${err.message}`);
        try { if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath); } catch { /* ignore */ }
      }
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  fs.writeFileSync(STATE, JSON.stringify(state));

  // Manifest lists every collected text whose MP3 actually exists, so a
  // partial run still ships and missing lines keep the TTS fallback.
  const all = collect();
  const present = all.filter((t) => {
    const p = path.join(OUT, `${t.key}.mp3`);
    return fs.existsSync(p) && fs.statSync(p).size > 2500;
  });
  const body = `// Generated by scripts/generate_voice_manifest.mjs — do not edit.\n` +
    `// ${present.length}/${all.length} static lines have Gemini TTS MP3s in\n` +
    `// assets/audio/voice/<key>.mp3; audio.js hashes exact text (FNV-1a)\n` +
    `// and falls back to browser speechSynthesis for anything missing.\n` +
    `window.KOTOBA_VOICE_FILES = ${JSON.stringify(present.map((t) => t.key))};\n`;
  fs.writeFileSync(MANIFEST_JS, body);
  console.log(`done generated=${done} skipped=${skipped} failed=${failed} manifest=${present.length}/${all.length} circuitOpen=${circuitOpen}`);
}

main().catch((err) => { console.error(err.message); process.exit(1); });
