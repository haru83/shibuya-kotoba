#!/usr/bin/env node
/**
 * Generate Meiji Jingu Omikuji classical waka voice MP3s (30 waka) via Gemini TTS.
 *
 * Waka entries are parsed dynamically from game/js/harajuku-system.js (WAKA_TABLE);
 * parse failure or count != 30 exits with a non-zero error.
 *
 * Output:
 *   game/assets/audio/waka/<id>.mp3
 *
 * Voice assignment (deterministic):
 *   - Single fixed voice for all 30 classical waka: Aoede.
 *
 * Resume: scripts/waka_voices_manifest.json records file -> voice/status.
 * A line is skipped only when the manifest says ok, the voice & text match,
 * and the MP3 exists on disk (> 2500 bytes). Failures are recorded in the
 * manifest. Both MP3 and manifest writes are atomic (tmp + rename).
 *
 * Pipeline matches generate_okinawa_voices.mjs / generate_osaka_voices.mjs /
 * generate_kyoto_voices.mjs / generate_asakusa_voices.mjs / generate_keigo_voices.mjs:
 * Gemini TTS (gemini-2.5-flash-preview-tts), API key loaded from env /
 * .env.local / .env / ~/.hermes/.env (never logged), ffmpeg loudnorm to 96k MP3.
 *
 *   node scripts/generate_waka_voices.mjs [--dry-run] [--force]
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
const SOURCE = path.join(ROOT, "game", "js", "harajuku-system.js");
const OUT = path.join(ROOT, "game", "assets", "audio", "waka");
const MANIFEST = path.join(SCRIPT_DIR, "waka_voices_manifest.json");
const FFMPEG = process.env.FFMPEG || "ffmpeg";

const EXPECTED_WAKA_COUNT = 30;
const WAKA_VOICE = "Aoede";
const WAKA_PERSONA =
  "a calm, gentle Japanese woman reciting classical waka poetry slowly and reverently at a shrine, " +
  "with clear standard Japanese pronunciation for learners and a slow pace with pauses between the five phrases";

const args = process.argv.slice(2);
const argVal = (name, dflt) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] !== undefined ? args[i + 1] : dflt;
};
const DRY_RUN = args.includes("--dry-run");
const FORCE = args.includes("--force");
const LIMIT = Number(argVal("--limit", "0")) || 0;
const CONCURRENCY = Math.max(1, Number(argVal("--concurrency", "4")) || 4);

// ------------------------------------------------------ parse waka data ----
function parseWakaSource() {
  if (!fs.existsSync(SOURCE)) {
    throw new Error(`Harajuku source file not found: ${SOURCE}`);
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
  const mod = sandbox.window?.ShibuyaHarajuku;
  if (!mod || typeof mod.getMetadata !== "function") {
    throw new Error("ShibuyaHarajuku.getMetadata() not found after evaluating harajuku-system.js");
  }
  const meta = mod.getMetadata();
  const wakaTable = meta?.wakaTable;
  if (!Array.isArray(wakaTable)) {
    throw new Error("Failed to extract WAKA_TABLE from harajuku-system.js");
  }
  if (wakaTable.length !== EXPECTED_WAKA_COUNT) {
    throw new Error(`Expected exactly ${EXPECTED_WAKA_COUNT} waka entries in WAKA_TABLE, got ${wakaTable.length}`);
  }
  return wakaTable;
}

function buildTasks(wakaTable) {
  const tasks = [];
  const seenIds = new Set();

  for (const waka of wakaTable) {
    const id = typeof waka?.id === "string" ? waka.id.trim() : "";
    const readingRaw = typeof waka?.reading === "string" ? waka.reading : "";
    if (!id || !readingRaw.trim()) {
      throw new Error(`Invalid waka entry extracted: ${JSON.stringify({ id: waka?.id })}`);
    }
    if (seenIds.has(id)) {
      throw new Error(`Duplicate waka id: ${id}`);
    }
    seenIds.add(id);

    const lines = readingRaw.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    if (lines.length !== 5) {
      throw new Error(`Waka "${id}" reading must have 5 phrases, got ${lines.length}`);
    }

    // Separate the 5 phrases with Japanese pause punctuation + newline for calm recitation pauses.
    const text = lines.join("、\n");
    const file = `${id}.mp3`;
    tasks.push({
      id,
      file,
      kind: "waka",
      speaker: "메이지신궁 와카 낭독",
      voice: WAKA_VOICE,
      text,
      outPath: path.join(OUT, file),
    });
  }

  if (tasks.length !== EXPECTED_WAKA_COUNT) {
    throw new Error(`Expected exactly ${EXPECTED_WAKA_COUNT} waka voice tasks, got ${tasks.length}`);
  }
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
  return { version: 1, model: GEMINI_TTS_MODEL, voice: WAKA_VOICE, items: {} };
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
  const tmpPcm = path.join(os.tmpdir(), `kotoba_waka_tts_${Date.now()}_${Math.random().toString(36).slice(2)}.pcm`);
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
  if (attempt <= 2) {
    return `Act as ${WAKA_PERSONA}. ` +
      `Recite ONLY the following classical Japanese waka slowly and reverently, ` +
      `with clear standard pronunciation for learners and a gentle pause between each of the five phrases:\n\n${task.text}`;
  }
  if (attempt <= 4) {
    return `Read aloud slowly and reverently in clear standard Japanese with pauses between the five phrases, ` +
      `in the voice of ${WAKA_PERSONA}, exactly this waka reading and nothing else:\n\n${task.text}`;
  }
  return `Recite slowly and gently in clear standard Japanese, pausing between each phrase: ${task.text}`;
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
  const wakaTable = parseWakaSource();
  const tasks = buildTasks(wakaTable);

  console.log(`=== Waka voices: ${tasks.length} poems voice=${WAKA_VOICE} model=${GEMINI_TTS_MODEL} ===`);

  if (DRY_RUN) {
    tasks.forEach((t, i) => {
      const num = String(i + 1).padStart(2, " ");
      const file = t.file.padEnd(24, " ");
      const preview = t.text.replace(/\n/g, " ");
      console.log(`  [${num}/${tasks.length}] ${file} voice=${t.voice} ${preview}`);
    });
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
        console.error(`  FAIL ${task.file} (${task.voice}): ${err.message}`);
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
    `Finished Waka voices: generated=${generated}, skipped=${skipped}, failed=${failed}, ` +
    `pending=${remaining}${circuitOpen ? " (stopped: repeated HTTP 429, quota likely exhausted)" : ""}`
  );
  if (failed > 0 || circuitOpen) process.exitCode = 1;
}

main().catch((err) => { console.error(err); process.exit(1); });
