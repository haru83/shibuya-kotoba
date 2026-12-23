#!/usr/bin/env node
/**
 * Generate Shibuya pedestrian voice MP3s (unrecorded lines in
 * game/js/shibuya-props.js, e.g. cycle 180 context lines chat_37..chat_52)
 * via Gemini TTS.
 *
 * Lines are parsed dynamically from game/js/shibuya-props.js (no hardcoded
 * line tables); parse failure exits with a non-zero error.
 *
 * Selection:
 *   - By default targets pedestrian lines (PED_BUMP_LINES + PED_CHAT_LINES)
 *     that have no audio field, have no valid MP3 on disk (> 2500 bytes), or
 *     are already tracked in scripts/ped_voices_manifest.json (so resume and
 *     --force apply to the managed batch without touching the 44 pre-existing
 *     bump_01..08 / chat_01..36 recordings).
 *   - Pass --all to include pre-recorded lines as well.
 *
 * Output:
 *   game/assets/audio/ped/<id>.mp3
 *
 * Voice assignment (deterministic):
 *   - Alternates Leda / Aoede by deterministic index within each pool so
 *     voices match existing pedestrian recordings and never drift on resume.
 *
 * Resume: scripts/ped_voices_manifest.json records file -> voice/status.
 * A line is skipped only when the manifest says ok, the voice & text match,
 * and the MP3 exists on disk (> 2500 bytes). Failures are recorded in the
 * manifest. Both MP3 and manifest writes are atomic (tmp + rename).
 *
 * Pipeline matches generate_harajuku_voices.mjs / generate_keigo_voices.mjs:
 * Gemini TTS (gemini-2.5-flash-preview-tts), API key loaded from env /
 * .env.local / .env / ~/.hermes/.env (never logged, header auth), ffmpeg
 * loudnorm to 96k MP3.
 *
 *   node scripts/generate_ped_voices.mjs [--dry-run] [--force] [--all]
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
const SOURCE = path.join(ROOT, "game", "js", "shibuya-props.js");
const OUT = path.join(ROOT, "game", "assets", "audio", "ped");
const MANIFEST = path.join(SCRIPT_DIR, "ped_voices_manifest.json");
const FFMPEG = process.env.FFMPEG || "ffmpeg";
const MIN_MP3_BYTES = 2500;

const args = process.argv.slice(2);
const argVal = (name, dflt) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] !== undefined ? args[i + 1] : dflt;
};
const DRY_RUN = args.includes("--dry-run");
const FORCE = args.includes("--force");
const INCLUDE_ALL = args.includes("--all");
const LIMIT = Number(argVal("--limit", "0")) || 0;
const CONCURRENCY = Math.max(1, Number(argVal("--concurrency", "4")) || 4);

// ---------------------------------------------------------------- voices ---
const PED_VOICES = ["Leda", "Aoede"];

const PERSONA = {
  Leda: "a cheerful young Japanese woman in her twenties, bright and friendly, speaking clear standard Tokyo Japanese",
  Aoede: "a warm, bright Japanese woman in her twenties to thirties, friendly and expressive, speaking clear standard Tokyo Japanese",
};

// ------------------------------------------------ parse shibuya-props.js ---
function extractArrayLiteral(src, constName) {
  const re = new RegExp(`const\\s+${constName}\\s*=\\s*(\\[[\\s\\S]*?\\n\\s*\\]);`);
  const match = src.match(re);
  if (!match) {
    throw new Error(`Failed to locate ${constName} in ${SOURCE}`);
  }
  let parsed;
  try {
    parsed = vm.runInNewContext(`(${match[1]})`, Object.create(null), { filename: `${SOURCE}#${constName}` });
  } catch (err) {
    throw new Error(`Failed to evaluate ${constName} from ${SOURCE}: ${err.message}`);
  }
  if (!Array.isArray(parsed) || !parsed.length) {
    throw new Error(`${constName} in ${SOURCE} is empty or not an array`);
  }
  return parsed;
}

function parseShibuyaPedSource() {
  if (!fs.existsSync(SOURCE)) {
    throw new Error(`Shibuya props source file not found: ${SOURCE}`);
  }
  const src = fs.readFileSync(SOURCE, "utf8");
  return {
    bumpLines: extractArrayLiteral(src, "PED_BUMP_LINES"),
    chatLines: extractArrayLiteral(src, "PED_CHAT_LINES"),
  };
}

function hasValidAudioFile(filePath) {
  try {
    return fs.existsSync(filePath) && fs.statSync(filePath).size > MIN_MP3_BYTES;
  } catch {
    return false;
  }
}

function buildTasks({ bumpLines, chatLines }, existingManifest) {
  const manifestItems = existingManifest?.items || {};
  const tasks = [];
  const seenIds = new Set();
  let totalParsed = 0;
  let preRecorded = 0;

  const collectPool = (lines, kind, speaker) => {
    lines.forEach((line, idx) => {
      totalParsed++;
      const id = line?.id;
      const text = line?.jp;
      if (!id || !text) {
        throw new Error(`Invalid ${kind} line at index ${idx} in ${SOURCE}`);
      }
      if (seenIds.has(id)) {
        throw new Error(`Duplicate Shibuya pedestrian voice id: ${id}`);
      }
      seenIds.add(id);

      const file = `${id}.mp3`;
      const outPath = path.join(OUT, file);
      const hasAudioField = typeof line.audio === "string" && line.audio.trim().length > 0;
      const onDisk = hasValidAudioFile(outPath);
      const tracked = Object.prototype.hasOwnProperty.call(manifestItems, file);

      if (!INCLUDE_ALL && hasAudioField && onDisk && !tracked) {
        preRecorded++;
        return;
      }

      tasks.push({
        id,
        file,
        kind,
        speaker,
        voice: PED_VOICES[idx % PED_VOICES.length],
        text,
        outPath,
        hasAudioField,
        onDisk,
      });
    });
  };

  collectPool(bumpLines, "bump", "시부야 행인(충돌)");
  collectPool(chatLines, "chat", "시부야 행인");

  return { tasks, totalParsed, preRecorded };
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
  return { version: 1, model: GEMINI_TTS_MODEL, voices: PED_VOICES, items: {} };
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
  const tmpPcm = path.join(os.tmpdir(), `kotoba_ped_tts_${Date.now()}_${Math.random().toString(36).slice(2)}.pcm`);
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
  const persona = PERSONA[task.voice] || PERSONA.Leda;
  if (attempt <= 2) {
    if (task.kind === "bump") {
      return `Act as ${persona}, a friendly passerby in Shibuya who just bumped into someone near Scramble Crossing. ` +
        `Say ONLY the following short Japanese reaction naturally:\n\n${task.text}`;
    }
    return `Act as ${persona}, a cheerful passerby strolling through Shibuya in Tokyo. ` +
      `Say ONLY the following casual Japanese street line naturally:\n\n${task.text}`;
  }
  if (attempt <= 4) {
    return `Read aloud in Japanese, in the voice of ${persona}, ` +
      `exactly this transcript and nothing else:\n\n${task.text}`;
  }
  return `Say in Japanese, naturally and clearly: ${task.text}`;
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
    if (size < MIN_MP3_BYTES) throw new Error(`suspiciously small mp3 (${size} bytes)`);
    fs.renameSync(tmpOut, task.outPath);
    return size;
  } finally {
    if (fs.existsSync(tmpOut)) fs.unlinkSync(tmpOut);
  }
}

// ----------------------------------------------------------------- main ----
async function main() {
  const parsed = parseShibuyaPedSource();
  const existingManifest = loadManifest();
  const { tasks, totalParsed, preRecorded } = buildTasks(parsed, existingManifest);
  const byVoice = {};
  for (const t of tasks) byVoice[t.voice] = (byVoice[t.voice] || 0) + 1;

  console.log(
    `=== Shibuya ped voices: ${tasks.length} target lines ` +
    `(parsed=${totalParsed}: bump=${parsed.bumpLines.length}, chat=${parsed.chatLines.length}, ` +
    `pre-recorded=${preRecorded}) model=${GEMINI_TTS_MODEL} ===`
  );
  console.log(`voice counts: ${Object.entries(byVoice).map(([v, n]) => `${v}=${n}`).join(", ") || "none"}`);

  if (DRY_RUN) {
    tasks.forEach((t, i) => {
      const num = String(i + 1).padStart(2, " ");
      const kind = t.kind.padEnd(4, " ");
      const file = t.file.padEnd(14, " ");
      const voice = t.voice.padEnd(5, " ");
      const state = t.onDisk ? "on-disk" : "missing";
      console.log(`  [${num}/${tasks.length}] ${kind} ${file} voice=${voice} [${state}] (${t.speaker}) ${t.text}`);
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
  manifest = existingManifest;

  const queue = [];
  let skipped = 0;
  for (const task of tasks) {
    const prev = manifest.items[task.file];
    const done = !FORCE && (
      (prev?.status === "ok" && prev.voice === task.voice && prev.text === task.text && hasValidAudioFile(task.outPath)) ||
      (!prev && INCLUDE_ALL && hasValidAudioFile(task.outPath))
    );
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
      if (processed % 8 === 0 || processed === todo.length) {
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
    `Finished Shibuya ped voices: generated=${generated}, skipped=${skipped}, failed=${failed}, ` +
    `pending=${remaining}${circuitOpen ? " (stopped: repeated HTTP 429, quota likely exhausted)" : ""}`
  );
  if (failed > 0 || circuitOpen) process.exitCode = 1;
}

main().catch((err) => { console.error(err); process.exit(1); });
