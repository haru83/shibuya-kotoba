#!/usr/bin/env node
/**
 * Regenerate keigo conversation voice MP3s with a FIXED voice per speaker identity.
 *
 * Why: the previous recordings changed voice from turn to turn regardless of
 * speaker (rabbit and bear were indistinguishable by pitch), so every turn is
 * re-synthesized with the voice pinned to the speaker, not to the turn.
 *
 * Voice assignment (deterministic, same for every lesson):
 *   - Speaker name contains 토끼 (rabbit)  -> Leda   (youthful female)
 *   - Speaker name contains 곰   (bear)    -> Charon (deep, mature male)
 *   - Role-name speakers (no animal): within a lesson, distinct speakers get
 *     distinct voices, fixed for the whole lesson:
 *       1st distinct speaker -> A voice Aoede (warm female service tone)
 *       2nd distinct speaker -> B voice Orus  (firm male)
 *       3rd distinct speaker -> C voice Kore  (firm female)
 *     Gender cues in the role name override the A/B/C slot:
 *       female cue (신부, 여주인, 오카미, 나카이, 어머니, ...) -> first free of
 *         [Aoede, Kore, Sulafat, Gacrux]
 *       male cue   (신랑, 부친, 신사, 아버지, ...)             -> first free of
 *         [Orus, Alnilam, Fenrir, Puck]
 *     A voice already used by another speaker in the same lesson is never
 *     reused, so the two sides of a dialogue always sound different. This
 *     also covers mixed lessons (토끼 사원 vs 거래처 부장 -> Leda vs Orus,
 *     생산 관리 이사 vs 곰 부장님 -> Aoede vs Charon).
 *
 * Priority order (so a partial run still covers the most visible lessons):
 *   tier 0: level-1 lessons (30)
 *   tier 1: lessons with a rabbit/bear speaker (131 lessons, 623 turns)
 *   tier 2: everything else
 *
 * Resume: scripts/keigo_voices_manifest.json records turn -> voice/status.
 * A turn is skipped only when the manifest says ok, the file exists, and the
 * recorded voice still matches the current assignment. Failures are recorded
 * in the manifest with their error. Writes are atomic (tmp file + rename).
 *
 * Same pipeline as generate_item_voices.mjs: Gemini TTS
 * (gemini-2.5-flash-preview-tts), key from env / .env / ~/.hermes/.env
 * (never logged), ffmpeg loudnorm to 96k MP3.
 *
 *   node scripts/generate_keigo_voices.mjs [--dry-run] [--force]
 *        [--limit N] [--tier 0|1|2] [--concurrency N] [--missing-audio]
 *
 * --missing-audio (cycle 293): only turns whose keigo.json
 * audioFiles entry is null (e.g. cycle 292 rewrote 22 duplicate
 * lines and nulled their audio so stale recordings would not play
 * the old sentence). Those turns are force-regenerated with the
 * lesson's fixed speaker voice and audioFiles is relinked on
 * success. Without this flag the manifest still says ok for the
 * old recording, so a plain run skips them forever.
 */
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const DATA = path.join(ROOT, "game", "data", "keigo.json");
const OUT = path.join(ROOT, "game", "assets", "audio", "keigo");
const MANIFEST = path.join(ROOT, "scripts", "keigo_voices_manifest.json");
const FFMPEG = process.env.FFMPEG || "ffmpeg";

const args = process.argv.slice(2);
const argVal = (name, dflt) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] !== undefined ? args[i + 1] : dflt;
};
const DRY_RUN = args.includes("--dry-run");
const FORCE = args.includes("--force");
const MISSING_AUDIO = args.includes("--missing-audio");
const LIMIT = Number(argVal("--limit", "0")) || 0;
const TIER_ONLY = argVal("--tier", null);
const CONCURRENCY = Math.max(1, Number(argVal("--concurrency", "4")) || 4);

// ---------------------------------------------------------------- voices ---
const VOICE = {
  rabbit: "Leda",   // youthful female
  bear: "Charon",   // deep mature male
  roleA: "Aoede",   // warm female (first role speaker)
  roleB: "Orus",    // firm male (second role speaker)
  roleC: "Kore",    // firm female (third role speaker)
};
const FEMALE_POOL = ["Aoede", "Kore", "Sulafat", "Gacrux"];
const MALE_POOL = ["Orus", "Alnilam", "Fenrir", "Puck"];
const FEMALE_CUE = /신부|여주인|오카미|나카이|어머니|할머니|부인|아내|아가씨|누나|언니|여동생|여(사장|대표|직원|선생|교수|의사|회장|이사|승무원|점원|고객)/;
const MALE_CUE = /신랑|부친|아버지|할아버지|신사|청년|아저씨|남성|형님|오빠|아들|남(직원|선생|교수|의사|점원)/;

const PERSONA = {
  Leda: "a cheerful young Japanese woman in her twenties, bright and polite, speaking clear standard Japanese",
  Charon: "a calm, deep-voiced Japanese man in his fifties, a seasoned manager, speaking clear standard Japanese with quiet authority",
  Aoede: "a warm, professional Japanese woman in her thirties, polished hospitality tone, speaking clear standard Japanese",
  Orus: "a firm, composed Japanese man in his forties, formal and courteous, speaking clear standard Japanese",
  Kore: "a poised, professional Japanese woman in her forties, formal and courteous, speaking clear standard Japanese",
  Sulafat: "a warm, mature Japanese woman, gentle and courteous, speaking clear standard Japanese",
  Gacrux: "a mature, dignified Japanese woman, formal and courteous, speaking clear standard Japanese",
  Alnilam: "a firm, dignified Japanese man in his fifties, formal and courteous, speaking clear standard Japanese",
  Fenrir: "an energetic Japanese man in his thirties, polite and clear, speaking standard Japanese",
  Puck: "an upbeat Japanese man in his thirties, polite and clear, speaking standard Japanese",
};

/** Assign one fixed voice per distinct speaker in a lesson. */
function assignVoices(lesson) {
  const speakers = [...new Set(lesson.dialogue.map((t) => t.speaker))];
  const used = new Set();
  const map = new Map();
  const take = (pool) => pool.find((v) => !used.has(v)) || pool[0];
  speakers.forEach((speaker, idx) => {
    let voice;
    if (speaker.includes("토끼")) voice = VOICE.rabbit;
    else if (speaker.includes("곰")) voice = VOICE.bear;
    else if (FEMALE_CUE.test(speaker)) voice = take(FEMALE_POOL);
    else if (MALE_CUE.test(speaker)) voice = take(MALE_POOL);
    else if (idx === 0) voice = take([VOICE.roleA, ...FEMALE_POOL]);
    else if (idx === 1) voice = take([VOICE.roleB, ...MALE_POOL]);
    else voice = take([VOICE.roleC, ...FEMALE_POOL, ...MALE_POOL]);
    map.set(speaker, voice);
    used.add(voice);
  });
  return map;
}

function tierOf(lesson) {
  if (lesson.level === 1) return 0;
  if (lesson.dialogue.some((t) => t.speaker.includes("토끼") || t.speaker.includes("곰"))) return 1;
  return 2;
}

function buildTasks(lessons) {
  const tasks = [];
  lessons.forEach((lesson, lessonIdx) => {
    const voices = assignVoices(lesson);
    const tier = tierOf(lesson);
    lesson.dialogue.forEach((turn, i) => {
      const file = `${lesson.id}_${i}.mp3`;
      tasks.push({
        file,
        lessonId: lesson.id,
        lessonIdx,
        turn: i,
        speaker: turn.speaker,
        voice: voices.get(turn.speaker),
        tier,
        text: turn.text,
        audioMissing: !(lesson.audioFiles && lesson.audioFiles[i]),
        outPath: path.join(OUT, file),
      });
    });
  });
  tasks.sort((a, b) => a.tier - b.tier || a.lessonIdx - b.lessonIdx || a.turn - b.turn);
  return tasks;
}

// ------------------------------------------------------------------ env ----
for (const envPath of [
  path.join(ROOT, ".env.local"),
  path.join(ROOT, ".env"),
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

// -------------------------------------------------------------- manifest ---
function loadManifest() {
  try {
    const m = JSON.parse(fs.readFileSync(MANIFEST, "utf8"));
    if (m && typeof m === "object" && m.turns) return m;
  } catch { /* fresh manifest */ }
  return { version: 1, model: GEMINI_TTS_MODEL, voices: VOICE, turns: {} };
}
let manifest = loadManifest();
let manifestDirty = false;
function saveManifest() {
  if (!manifestDirty) return;
  manifest.updatedAt = new Date().toISOString();
  const tmp = `${MANIFEST}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(manifest, null, 1));
  fs.renameSync(tmp, MANIFEST);
  manifestDirty = false;
}
function record(task, status, extra = {}) {
  manifest.turns[task.file] = {
    lesson: task.lessonId, turn: task.turn, speaker: task.speaker,
    voice: task.voice, tier: task.tier, status, ...extra,
    updatedAt: new Date().toISOString(),
  };
  manifestDirty = true;
  saveManifest();
}

// ------------------------------------------------------------------ tts ----
async function pcmToMp3(pcmBuffer, outPath, sampleRate = 24000) {
  const tmpPcm = path.join(os.tmpdir(), `kotoba_keigo_tts_${Date.now()}_${Math.random().toString(36).slice(2)}.pcm`);
  fs.writeFileSync(tmpPcm, pcmBuffer);
  try {
    await execFileAsync(FFMPEG, [
      "-y", "-v", "error", "-f", "s16le", "-ar", String(sampleRate), "-ac", "1", "-i", tmpPcm,
      "-af", "loudnorm=I=-16:TP=-1.5:LRA=11",
      "-codec:a", "libmp3lame", "-b:a", "96k", outPath,
    ]);
  } finally {
    if (fs.existsSync(tmpPcm)) fs.unlinkSync(tmpPcm);
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let consecutive429 = 0;
let circuitOpen = false;

async function synth(task, attempt = 1) {
  // Some lines deterministically trip the TTS model's "tried to generate
  // text" rejection with the full persona prompt; later attempts fall back
  // to plainer phrasings (voice identity still comes from voiceName).
  const prompt = attempt <= 2
    ? `Act as ${PERSONA[task.voice]}, one fixed character in a Japanese keigo ` +
      `(honorific speech) conversation lesson. Say ONLY the following Japanese ` +
      `line naturally and politely, at a clear learning pace:\n\n${task.text}`
    : attempt <= 4
      ? `Read aloud in Japanese, in the voice of ${PERSONA[task.voice]}, ` +
        `exactly this transcript and nothing else:\n\n${task.text}`
      : `Say in Japanese, politely and clearly: ${task.text}`;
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
      if (consecutive429 >= 24) circuitOpen = true; // quota likely exhausted; stop hammering
    }
    if (attempt <= 6 && !circuitOpen) {
      const m = body.match(/"retryDelay":\s*"([\d.]+)s"/);
      const waitMs = m ? Math.min(120000, Number(m[1]) * 1000 + 1000)
                       : Math.min(60000, 4000 * 2 ** (attempt - 1)) + Math.random() * 2000;
      console.log(`  retry HTTP ${res.status} ${task.file} in ${(waitMs / 1000).toFixed(1)}s (attempt ${attempt})`);
      await sleep(waitMs);
      return synth(task, attempt + 1);
    }
    throw new Error(`Gemini TTS HTTP ${res.status}: ${body.slice(0, 200)}`);
  }
  if (!res.ok) {
    const txt = await res.text().catch(() => "");
    // Flaky TTS rejection ("Model tried to generate text..."): retrying the
    // same prompt usually succeeds.
    if (res.status === 400 && /only be used for TTS|generate text/i.test(txt) && attempt <= 6) {
      await sleep(2500 * attempt);
      return synth(task, attempt + 1);
    }
    throw new Error(`Gemini TTS HTTP ${res.status}: ${txt.slice(0, 280)}`);
  }
  const data = await res.json();
  const part = data?.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data);
  if (!part) {
    if (attempt <= 4) { await sleep(2000 * attempt); return synth(task, attempt + 1); }
    throw new Error("No audio returned");
  }
  consecutive429 = 0;
  const mime = part.inlineData.mimeType || "audio/L16;codec=pcm;rate=24000";
  const rawBuf = Buffer.from(part.inlineData.data, "base64");
  const tmpOut = `${task.outPath}.tmp-${process.pid}-${task.turn}.mp3`;
  try {
    if (/audio\/mpeg|audio\/mp3/i.test(mime)) fs.writeFileSync(tmpOut, rawBuf);
    else {
      const rateMatch = mime.match(/rate=(\d+)/i);
      await pcmToMp3(rawBuf, tmpOut, rateMatch ? Number(rateMatch[1]) : 24000);
    }
    const size = fs.statSync(tmpOut).size;
    if (size < 2500) throw new Error(`suspiciously small mp3 (${size} bytes)`);
    fs.renameSync(tmpOut, task.outPath);
    return size;
  } finally {
    if (fs.existsSync(tmpOut)) fs.unlinkSync(tmpOut);
  }
}

// ----------------------------------------------------------------- main ----
async function main() {
  const lessons = JSON.parse(fs.readFileSync(DATA, "utf8"));
  let tasks = buildTasks(lessons);
  const byTier = [0, 1, 2].map((t) => tasks.filter((x) => x.tier === t).length);
  const byVoice = {};
  for (const t of tasks) byVoice[t.voice] = (byVoice[t.voice] || 0) + 1;
  console.log(`=== Keigo voices: ${lessons.length} lessons, ${tasks.length} turns ` +
    `(tier0=${byTier[0]}, tier1=${byTier[1]}, tier2=${byTier[2]}) model=${GEMINI_TTS_MODEL} ===`);
  console.log(`voice turns: ${Object.entries(byVoice).map(([v, n]) => `${v}=${n}`).join(", ")}`);
  if (DRY_RUN) {
    const missing = tasks.filter((t) => t.audioMissing);
    console.log(`missing-audio turns: ${missing.length}`);
    for (const t of missing) console.log(`  ${t.file} ${t.speaker}->${t.voice} ${t.text}`);
    for (const lesson of lessons.slice(0, 3)) {
      console.log(lesson.id, [...assignVoices(lesson).entries()].map(([s, v]) => `${s}->${v}`).join(", "));
    }
    console.log("dry-run: no API calls");
    return;
  }
  if (!GEMINI_API_KEY) {
    console.error("Missing GEMINI_API_KEY / GOOGLE_API_KEY in env, .env, or ~/.hermes/.env");
    process.exit(1);
  }
  if (TIER_ONLY !== null) tasks = tasks.filter((t) => t.tier === Number(TIER_ONLY));
  if (MISSING_AUDIO) tasks = tasks.filter((t) => t.audioMissing);
  fs.mkdirSync(OUT, { recursive: true });

  const queue = [];
  let skipped = 0;
  for (const task of tasks) {
    const prev = manifest.turns[task.file];
    // --missing-audio turns hold a stale recording of the old line:
    // never treat them as done, always re-synthesize the new text.
    const done = !FORCE && !MISSING_AUDIO && prev?.status === "ok" && prev.voice === task.voice &&
      fs.existsSync(task.outPath) && fs.statSync(task.outPath).size > 2500;
    if (done) skipped++;
    else queue.push(task);
  }
  const todo = LIMIT > 0 ? queue.slice(0, LIMIT) : queue;
  console.log(`skipped(done)=${skipped}, to generate=${todo.length}` +
    (LIMIT > 0 ? ` (limit ${LIMIT} of ${queue.length} pending)` : "") +
    `, concurrency=${CONCURRENCY}`);

  let generated = 0, failed = 0, processed = 0;
  const started = Date.now();
  const work = todo.slice();
  async function worker() {
    while (work.length > 0) {
      if (circuitOpen) return;
      const task = work.shift();
      try {
        const bytes = await synth(task);
        generated++;
        record(task, "ok", { bytes });
        if (MISSING_AUDIO) {
          const lesson = lessons[task.lessonIdx];
          if (!Array.isArray(lesson.audioFiles)) lesson.audioFiles = [];
          lesson.audioFiles[task.turn] = `assets/audio/keigo/${task.file}`;
          const tmpData = `${DATA}.tmp`;
          // keigo.json ships compact (one line); keep that format.
          fs.writeFileSync(tmpData, JSON.stringify(lessons));
          fs.renameSync(tmpData, DATA);
        }
      } catch (err) {
        failed++;
        record(task, "failed", { error: String(err.message).slice(0, 300) });
        console.error(`  FAIL ${task.file} (${task.speaker}->${task.voice}): ${err.message}`);
      }
      processed++;
      if (processed % 25 === 0 || processed === todo.length) {
        const mins = ((Date.now() - started) / 60000).toFixed(1);
        console.log(`  progress ${processed}/${todo.length} ok=${generated} fail=${failed} elapsed=${mins}m`);
      }
      await sleep(200);
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));
  saveManifest();
  const remaining = queue.length - generated;
  console.log(`Finished keigo voices: generated=${generated}, skipped=${skipped}, failed=${failed}, ` +
    `pending=${remaining}${circuitOpen ? " (stopped: repeated HTTP 429, quota likely exhausted)" : ""}`);
  if (failed > 0 || circuitOpen) process.exitCode = 1;
}

main().catch((err) => { console.error(err); process.exit(1); });
