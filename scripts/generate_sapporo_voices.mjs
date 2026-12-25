#!/usr/bin/env node
/**
 * Generate Sapporo Odori Snow Festival & Susukino winter village voice MP3s
 * (18 pedestrian lines + 4 bump lines + 11 custom lessons x 3 turns +
 * 1 Airport Counter winter flight ticket unlock quest lesson x 4 turns = 59 lines)
 * via Gemini TTS.
 *
 * Lines are parsed dynamically from game/js/sapporo-system.js (no hardcoded
 * line tables); parse failure exits with a non-zero error.
 * Note: The 4 Grade-B keigo NPCs (sp_onsen_reception, sp_ski_reception,
 * sp_winter_tourist, sp_winter_elder) reuse existing already-voiced keigo.json
 * lessons (spa-reservation, sports-venue, tour-guide, winter-greeting) and are
 * intentionally NOT duplicated here.
 *
 * Output:
 *   game/assets/audio/sapporo/<id>.mp3
 *   (lesson turns use <lessonId>_t1.mp3 .. <lessonId>_tN.mp3)
 *
 * Voice assignment (deterministic):
 *   - Lessons (custom + Airport winter flight quest): keigo rules (토끼=Leda,
 *     곰=Charon, role slots Aoede/Orus/Kore with Sapporo speaker gender cues;
 *     female-context speakers draw from [Aoede, Kore, Leda, Sulafat, Gacrux]
 *     and male-context speakers draw from [Orus, Alnilam, Fenrir, Puck]
 *     without repeating a voice within the same lesson).
 *   - Pedestrian / bump lines: alternate Leda / Aoede.
 *
 * Resume: scripts/sapporo_voices_manifest.json records id -> voice/status.
 * A line is skipped only when the manifest says ok, the voice & text match,
 * and the MP3 exists on disk (> 2500 bytes). Failures are recorded in the
 * manifest. Both MP3 and manifest writes are atomic (tmp + rename).
 *
 * Pipeline matches generate_okinawa_voices.mjs / generate_osaka_voices.mjs /
 * generate_kyoto_voices.mjs / generate_asakusa_voices.mjs / generate_keigo_voices.mjs:
 * Gemini TTS (gemini-2.5-flash-preview-tts), API key loaded from env /
 * .env.local / .env / ~/.hermes/.env (never logged), ffmpeg loudnorm to 96k MP3.
 *
 *   node scripts/generate_sapporo_voices.mjs [--dry-run] [--force]
 *        [--limit N] [--concurrency N]
 */
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(SCRIPT_DIR, "..");
const SOURCE = path.join(ROOT, "game", "js", "sapporo-system.js");
const OUT = path.join(ROOT, "game", "assets", "audio", "sapporo");
const MANIFEST = path.join(SCRIPT_DIR, "sapporo_voices_manifest.json");
const FFMPEG = process.env.FFMPEG || "ffmpeg";

const args = process.argv.slice(2);
const argVal = (name, dflt) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] !== undefined ? args[i + 1] : dflt;
};
const DRY_RUN = args.includes("--dry-run");
const FORCE = args.includes("--force");
const LIMIT = Number(argVal("--limit", "0")) || 0;
const CONCURRENCY = Math.max(1, Number(argVal("--concurrency", "4")) || 4);

// ---------------------------------------------------------------- voices ---
const VOICE = {
  rabbit: "Leda",   // youthful female
  bear: "Charon",   // deep mature male
  roleA: "Aoede",   // warm female (first role speaker)
  roleB: "Orus",    // firm male (second role speaker)
  roleC: "Kore",    // firm female (third role speaker)
};
const FEMALE_POOL = ["Aoede", "Kore", "Leda", "Sulafat", "Gacrux"];
const MALE_POOL = ["Orus", "Alnilam", "Fenrir", "Puck"];
const PED_VOICES = ["Leda", "Aoede"];

const FEMALE_CUE = /신부|여주인|어머니|할머니|부인|아내|아가씨|누나|언니|여동생|온천\s*안내원|북쪽\s*시장\s*상인|방한\s*의상점\s*점원|시장\s*상인|손님|승객|여행객|수강생|참가자|관객|여(사장|대표|직원|선생|교수|의사|회장|이사|승무원|점원|고객)/;
const MALE_CUE = /신랑|부친|아버지|할아버지|신사|청년|아저씨|남성|형님|오빠|아들|눈\s*조각가|라멘\s*장인|징기스칸\s*가게\s*주인|스키\s*강사|눈\s*축제\s*안내원|공항\s*카운터\s*직원|조각가|요리사|연주자|강사|장인|역무원|남(직원|선생|교수|의사|점원)/;

const SAPPORO_PERSONA = {
  Leda: "a bright, cheerful young Japanese woman in her twenties bundled up for winter in Sapporo, enjoying the Odori Park Snow Festival, Susukino neon streets, and steaming miso ramen, speaking clear, natural standard Japanese for learners while pronouncing Hokkaido dialect expressions (such as なまら, しばれる, したっけ, なげる, めんこい, そだねー) warmly and naturally",
  Charon: "a warm, deep-voiced Sapporo local man in his fifties with hearty northern hospitality in snowy Hokkaido, speaking clear standard Japanese for learners while pronouncing Hokkaido dialect expressions warmly and naturally",
  Aoede: "a warm, welcoming Japanese woman in snowy Sapporo along Odori Park, Susukino, the snow-view hot spring, Nijo-style market, and winter apparel shops, speaking clear, natural standard Japanese for learners while pronouncing Hokkaido dialect expressions (such as なまら, しばれる, したっけ, なげる, めんこい, そだねー) warmly and naturally",
  Orus: "a friendly, dependable Japanese man in winter Sapporo—such as a snow sculptor, miso ramen master, Jingisukan grill owner, ski instructor, or snow festival guide—speaking clear, natural standard Japanese for learners while pronouncing Hokkaido dialect expressions (such as なまら, しばれる, したっけ, めんこい) warmly and naturally",
  Kore: "a clear, upbeat Japanese woman visiting the Odori Park Snow Festival, Susukino, Nijo-style market, and winter shops in Sapporo, curious and friendly, speaking clear standard Japanese at a natural learning pace",
  Sulafat: "a warm, cheerful Sapporo woman with gentle northern hospitality, speaking clear standard Japanese for learners with natural Hokkaido dialect pronunciation",
  Gacrux: "a kind, warm-hearted mature Sapporo woman full of northern winter warmth, speaking clear standard Japanese for learners with natural Hokkaido dialect pronunciation",
  Alnilam: "a steady, friendly Sapporo local man, welcoming and clear, speaking clear standard Japanese for learners with natural Hokkaido dialect pronunciation",
  Fenrir: "an energetic young Japanese man in snowy Sapporo, bright and encouraging, speaking clear standard Japanese for learners with natural Hokkaido dialect pronunciation",
  Puck: "a cheerful, upbeat young Japanese man enjoying winter life in Sapporo, speaking clear standard Japanese for learners with natural Hokkaido dialect pronunciation",
};

const QUEST_PERSONA = {
  Leda: "a polite, clear-voiced young Japanese woman at an airport check-in counter, speaking clear, courteous standard Japanese",
  Charon: "a calm, courteous Japanese man in his fifties at an airport check-in counter, speaking clear, polite standard Japanese",
  Aoede: "a polite, warm Japanese traveler checking in at an airport counter for a winter flight to New Chitose Airport in Sapporo, speaking clear, courteous standard Japanese",
  Orus: "a courteous, attentive airline check-in counter attendant handling winter flights to New Chitose Airport in Sapporo, steady and helpful, speaking clear, polite standard Japanese",
  Kore: "a poised, polite Japanese woman at an airport check-in counter, speaking clear, courteous standard Japanese",
  Sulafat: "a warm, polite Japanese woman at an airport counter, speaking clear, courteous standard Japanese",
  Gacrux: "a dignified, polite Japanese woman, speaking clear, courteous standard Japanese",
  Alnilam: "a composed, polite Japanese airport counter attendant, speaking clear, courteous standard Japanese",
  Fenrir: "a helpful, polite Japanese man, speaking clear, courteous standard Japanese",
  Puck: "an upbeat, polite young Japanese man, speaking clear, courteous standard Japanese",
};

const LESSON_SCENE = {
  sp_lesson_sculptor_namara: "a lively winter snow-sculpture conversation beside the giant Snow Castle at the Odori Park Snow Festival in Sapporo",
  sp_lesson_miso_ramen: "a warm, bustling Sapporo miso ramen shop conversation ordering noodle firmness and butter-corn toppings in Ramen Alley off Susukino",
  sp_lesson_jingisukan: "a hearty, welcoming Jingisukan lamb-grill diner conversation in Susukino, Sapporo",
  sp_lesson_ski_shibareru: "an upbeat, reassuring winter ski lesson and sub-zero weather briefing at the snow trail entrance in Sapporo",
  sp_lesson_onsen_nageru: "a relaxing, hospitable snow-view open-air hot spring reception conversation in Sapporo",
  sp_lesson_festival_menkoi: "a friendly snow-festival guide conversation admiring illuminated snow sculptures and giving directions to the Clock Tower at Odori Park in Sapporo",
  sp_lesson_market_sodane: "a warm, lively Hokkaido crab and sweet-corn shopping and chilled-delivery conversation at a Nijo-style public market in Sapporo",
  sp_lesson_winter_wear: "a helpful, polite winter down-jacket and non-slip waterproof snow-boot shopping conversation in Susukino, Sapporo",
  sp_quest_flight_ticket: "a polite airport check-in counter conversation about winter flight delays or cancellations, snow clearing, carry-on winter coats, and boarding gates for a flight to New Chitose Airport in Sapporo",
};

/** Assign one fixed voice per distinct speaker in a lesson (keigo rule). */
function assignLessonVoices(lesson) {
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

// ---------------------------------------------------- parse sapporo data ---
function parseSapporoSource() {
  if (!fs.existsSync(SOURCE)) {
    throw new Error(`Sapporo source file not found: ${SOURCE}`);
  }
  const src = fs.readFileSync(SOURCE, "utf8");
  const sandbox = {
    window: {
      THREE: {},
      KotobaToon: {},
    },
  };
  try {
    vm.runInNewContext(src, sandbox, { filename: SOURCE });
  } catch (err) {
    throw new Error(`Failed to evaluate ${SOURCE}: ${err.message}`);
  }
  const mod = sandbox.window?.ShibuyaSapporo;
  if (!mod || typeof mod.getMetadata !== "function") {
    throw new Error("ShibuyaSapporo.getMetadata() not found after evaluating sapporo-system.js");
  }
  const meta = mod.getMetadata();
  if (!meta || !Array.isArray(meta.pedLines) || !meta.pedLines.length) {
    throw new Error("Failed to extract SAPPORO_PED_LINES from sapporo-system.js");
  }
  if (!Array.isArray(meta.bumpLines) || !meta.bumpLines.length) {
    throw new Error("Failed to extract SAPPORO_BUMP_LINES from sapporo-system.js");
  }
  if (!Array.isArray(meta.npcs) || !meta.npcs.length) {
    throw new Error("Failed to extract SAPPORO_NPCS from sapporo-system.js");
  }

  const lessons = [];
  const seenLessonIds = new Set();
  for (const npc of meta.npcs) {
    const lesson = npc?.customLesson;
    if (!lesson) continue;
    if (!lesson.id || !Array.isArray(lesson.dialogue) || !lesson.dialogue.length) {
      throw new Error(`Malformed customLesson on NPC ${npc?.id || "unknown"}`);
    }
    if (!seenLessonIds.has(lesson.id)) {
      seenLessonIds.add(lesson.id);
      lessons.push(lesson);
    }
  }
  if (!lessons.length) {
    throw new Error("Failed to extract CUSTOM_LESSONS from sapporo-system.js");
  }

  const flightQuestLesson = meta.flightQuestLesson;
  if (!flightQuestLesson || !flightQuestLesson.id || !Array.isArray(flightQuestLesson.dialogue) || !flightQuestLesson.dialogue.length) {
    throw new Error("Failed to extract FLIGHT_TICKET_LESSON from sapporo-system.js");
  }

  return {
    pedLines: meta.pedLines,
    bumpLines: meta.bumpLines,
    lessons,
    flightQuestLesson,
  };
}

function buildTasks({ pedLines, bumpLines, lessons, flightQuestLesson }) {
  const tasks = [];
  const seenIds = new Set();
  const pushTask = (task) => {
    if (!task.id || !task.text) {
      throw new Error(`Invalid task extracted: ${JSON.stringify({ id: task.id, kind: task.kind })}`);
    }
    if (seenIds.has(task.id)) {
      throw new Error(`Duplicate Sapporo voice id: ${task.id}`);
    }
    seenIds.add(task.id);
    tasks.push(task);
  };

  pedLines.forEach((line, idx) => {
    const id = line?.id;
    const file = `${id}.mp3`;
    pushTask({
      id,
      file,
      kind: "ped",
      speaker: "삿포로 행인",
      voice: PED_VOICES[idx % PED_VOICES.length],
      text: line?.jp,
      outPath: path.join(OUT, file),
    });
  });

  bumpLines.forEach((line, idx) => {
    const id = line?.id;
    const file = `${id}.mp3`;
    pushTask({
      id,
      file,
      kind: "bump",
      speaker: "삿포로 행인(충돌)",
      voice: PED_VOICES[idx % PED_VOICES.length],
      text: line?.jp,
      outPath: path.join(OUT, file),
    });
  });

  const addLessonTasks = (lesson, kind) => {
    const voices = assignLessonVoices(lesson);
    lesson.dialogue.forEach((turn, idx) => {
      const turnNum = idx + 1;
      const id = `${lesson.id}_t${turnNum}`;
      const file = `${id}.mp3`;
      if (!turn?.speaker || !turn?.text) {
        throw new Error(`Missing speaker/text on ${lesson.id} turn ${turnNum}`);
      }
      pushTask({
        id,
        file,
        kind,
        lessonId: lesson.id,
        turn: turnNum,
        speaker: turn.speaker,
        voice: voices.get(turn.speaker),
        text: turn.text,
        outPath: path.join(OUT, file),
      });
    });
  };

  lessons.forEach((lesson) => addLessonTasks(lesson, "lesson"));
  addLessonTasks(flightQuestLesson, "flight");

  return tasks;
}

// ------------------------------------------------------------------ env ----
function loadApiKey() {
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
  return process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || "";
}

const GEMINI_TTS_MODEL = process.env.GEMINI_TTS_MODEL || "gemini-2.5-flash-preview-tts";

// -------------------------------------------------------------- manifest ---
function loadManifest() {
  try {
    const m = JSON.parse(fs.readFileSync(MANIFEST, "utf8"));
    if (m && typeof m === "object" && m.items) return m;
  } catch { /* fresh manifest */ }
  return { version: 1, model: GEMINI_TTS_MODEL, voices: VOICE, items: {} };
}

let manifest = null;
let manifestDirty = false;
function saveManifest() {
  if (!manifest || !manifestDirty) return;
  manifest.updatedAt = new Date().toISOString();
  const tmp = `${MANIFEST}.tmp-${process.pid}`;
  fs.writeFileSync(tmp, JSON.stringify(manifest, null, 2));
  fs.renameSync(tmp, MANIFEST);
  manifestDirty = false;
}

function record(task, status, extra = {}) {
  manifest.items[task.file] = {
    id: task.id,
    kind: task.kind,
    ...(task.lessonId ? { lesson: task.lessonId, turn: task.turn } : {}),
    speaker: task.speaker,
    voice: task.voice,
    text: task.text,
    status,
    ...extra,
    updatedAt: new Date().toISOString(),
  };
  manifestDirty = true;
  saveManifest();
}

// ------------------------------------------------------------------ tts ----
async function pcmToMp3(pcmBuffer, outPath, sampleRate = 24000) {
  const tmpPcm = path.join(os.tmpdir(), `kotoba_sapporo_tts_${Date.now()}_${Math.random().toString(36).slice(2)}.pcm`);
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

function buildPrompt(task, attempt) {
  if (task.kind === "flight") {
    const questPersona = QUEST_PERSONA[task.voice] || QUEST_PERSONA.Aoede;
    const scene = LESSON_SCENE[task.lessonId] || "a polite airport check-in counter conversation for a winter flight to Sapporo";
    if (attempt <= 2) {
      return `Act as ${questPersona}, one fixed character in ${scene}. ` +
        `Say ONLY the following Japanese line naturally in a polite, clear standard Japanese tone at a learner-friendly pace:\n\n${task.text}`;
    }
    if (attempt <= 4) {
      return `Read aloud in polite, clear standard Japanese, in the voice of ${questPersona}, ` +
        `exactly this transcript and nothing else:\n\n${task.text}`;
    }
    return `Say in polite, clear standard Japanese, naturally: ${task.text}`;
  }

  const persona = SAPPORO_PERSONA[task.voice] || SAPPORO_PERSONA.Leda;
  if (attempt <= 2) {
    if (task.kind === "lesson") {
      const scene = LESSON_SCENE[task.lessonId] || "a warm winter Japanese travel conversation lesson set in Odori Park, Susukino, and Ramen Alley in Sapporo";
      return `Act as ${persona}, one fixed character in ${scene}. ` +
        `Bring out the crisp, cozy Sapporo winter atmosphere (Odori Snow Festival, Susukino neon streets, and steaming miso ramen). ` +
        `Pronounce Hokkaido dialect expressions (such as なまら, しばれる, したっけ, なげる, めんこい, そだねー) naturally and warmly, while keeping the rest of the sentence in clear, learner-friendly standard Japanese pronunciation at a clear learning pace. ` +
        `Say ONLY the following Japanese line:\n\n${task.text}`;
    }
    if (task.kind === "bump") {
      return `Act as ${persona}, a friendly passerby walking along snowy Odori Park or Susukino in Sapporo who just slipped or bumped into someone in the winter snow. ` +
        `Keep the overall pronunciation in clear standard Japanese for learners with warm northern friendliness. ` +
        `Say ONLY the following short Japanese reaction naturally:\n\n${task.text}`;
    }
    return `Act as ${persona}, a cheerful local or visitor strolling through the Odori Snow Festival, Susukino, and Ramen Alley in winter Sapporo. ` +
      `Pronounce any Hokkaido dialect expressions (such as なまら, しばれる, したっけ, めんこい, そだねー) naturally and warmly while keeping the overall sentence in clear standard Japanese pronunciation. ` +
      `Say ONLY the following natural Japanese street line:\n\n${task.text}`;
  }
  if (attempt <= 4) {
    return `Read aloud in clear standard Japanese with cozy Sapporo winter atmosphere (pronouncing any Hokkaido dialect expressions like なまら, しばれる, したっけ, なげる, めんこい, そだねー naturally), in the voice of ${persona}, ` +
      `exactly this transcript and nothing else:\n\n${task.text}`;
  }
  return `Say naturally in clear standard Japanese with warm Sapporo winter atmosphere: ${task.text}`;
}

async function synth(task, apiKey, attempt = 1) {
  const prompt = buildPrompt(task, attempt);
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(GEMINI_TTS_MODEL)}:generateContent`;
  let res;
  try {
    res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          responseModalities: ["AUDIO"],
          speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: task.voice } } },
        },
      }),
    });
  } catch (err) {
    if (attempt <= 5) { await sleep(3000 * attempt); return synth(task, apiKey, attempt + 1); }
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
      console.log(`  retry HTTP ${res.status} ${task.file} in ${(waitMs / 1000).toFixed(1)}s (attempt ${attempt})`);
      await sleep(waitMs);
      return synth(task, apiKey, attempt + 1);
    }
    throw new Error(`Gemini TTS HTTP ${res.status}: ${body.slice(0, 200)}`);
  }
  if (!res.ok) {
    const txt = await res.text().catch(() => "");
    if (res.status === 400 && /only be used for TTS|generate text/i.test(txt) && attempt <= 6) {
      await sleep(2500 * attempt);
      return synth(task, apiKey, attempt + 1);
    }
    throw new Error(`Gemini TTS HTTP ${res.status}: ${txt.slice(0, 280)}`);
  }
  const data = await res.json();
  const part = data?.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data);
  if (!part) {
    if (attempt <= 4) { await sleep(2000 * attempt); return synth(task, apiKey, attempt + 1); }
    throw new Error("No audio returned");
  }
  consecutive429 = 0;
  const mime = part.inlineData.mimeType || "audio/L16;codec=pcm;rate=24000";
  const rawBuf = Buffer.from(part.inlineData.data, "base64");
  const tmpOut = `${task.outPath}.tmp-${process.pid}-${task.id}.mp3`;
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
  const parsed = parseSapporoSource();
  const tasks = buildTasks(parsed);
  const lessonTurnCount = tasks.filter((t) => t.kind === "lesson").length;
  const flightTurnCount = tasks.filter((t) => t.kind === "flight").length;
  const byVoice = {};
  for (const t of tasks) byVoice[t.voice] = (byVoice[t.voice] || 0) + 1;

  console.log(
    `=== Sapporo voices: ${tasks.length} lines ` +
    `(ped=${parsed.pedLines.length}, bump=${parsed.bumpLines.length}, ` +
    `lessons=${parsed.lessons.length}/${lessonTurnCount} turns, ` +
    `flight=1/${flightTurnCount} turns) model=${GEMINI_TTS_MODEL} ===`
  );
  console.log(`voice counts: ${Object.entries(byVoice).map(([v, n]) => `${v}=${n}`).join(", ")}`);

  if (DRY_RUN) {
    tasks.forEach((t, i) => {
      const num = String(i + 1).padStart(2, " ");
      const kind = t.kind.padEnd(10, " ");
      const file = t.file.padEnd(40, " ");
      const voice = t.voice.padEnd(6, " ");
      console.log(`  [${num}/${tasks.length}] ${kind} ${file} voice=${voice} (${t.speaker}) ${t.text}`);
    });
    console.log("lesson speaker map:");
    for (const lesson of [...parsed.lessons, parsed.flightQuestLesson]) {
      const m = assignLessonVoices(lesson);
      console.log(`  ${lesson.id}: ${[...m.entries()].map(([s, v]) => `${s}->${v}`).join(", ")}`);
    }
    console.log("dry-run: no API calls");
    return;
  }

  const apiKey = loadApiKey();
  if (!apiKey) {
    console.error("Missing GEMINI_API_KEY / GOOGLE_API_KEY in env, .env, or ~/.hermes/.env");
    process.exit(1);
  }
  fs.mkdirSync(OUT, { recursive: true });
  manifest = loadManifest();

  const queue = [];
  let skipped = 0;
  for (const task of tasks) {
    const prev = manifest.items[task.file];
    const done = !FORCE && prev?.status === "ok" && prev.voice === task.voice && prev.text === task.text &&
      fs.existsSync(task.outPath) && fs.statSync(task.outPath).size > 2500;
    if (done) skipped++;
    else queue.push(task);
  }
  const todo = LIMIT > 0 ? queue.slice(0, LIMIT) : queue;
  console.log(
    `skipped(done)=${skipped}, to generate=${todo.length}` +
    (LIMIT > 0 ? ` (limit ${LIMIT} of ${queue.length} pending)` : "") +
    `, concurrency=${CONCURRENCY}`
  );

  let generated = 0, failed = 0, processed = 0;
  const started = Date.now();
  const work = todo.slice();
  async function worker() {
    while (work.length > 0) {
      if (circuitOpen) return;
      const task = work.shift();
      try {
        const bytes = await synth(task, apiKey);
        generated++;
        record(task, "ok", { bytes });
      } catch (err) {
        failed++;
        record(task, "failed", { error: String(err.message).slice(0, 300) });
        console.error(`  FAIL ${task.file} (${task.speaker}->${task.voice}): ${err.message}`);
      }
      processed++;
      if (processed % 10 === 0 || processed === todo.length) {
        const mins = ((Date.now() - started) / 60000).toFixed(1);
        console.log(`  progress ${processed}/${todo.length} ok=${generated} fail=${failed} elapsed=${mins}m`);
      }
      await sleep(200);
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));
  saveManifest();
  const remaining = queue.length - generated;
  console.log(
    `Finished Sapporo voices: generated=${generated}, skipped=${skipped}, failed=${failed}, ` +
    `pending=${remaining}${circuitOpen ? " (stopped: repeated HTTP 429, quota likely exhausted)" : ""}`
  );
  if (failed > 0 || circuitOpen) process.exitCode = 1;
}

main().catch((err) => { console.error(err); process.exit(1); });
