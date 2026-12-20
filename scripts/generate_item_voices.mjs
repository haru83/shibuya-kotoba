#!/usr/bin/env node
/**
 * Generate item pickup/use voice MP3s via Google AI Studio Gemini TTS API.
 * Same pipeline as generate_pet_voices.mjs (gemini-2.5-flash-preview-tts).
 * Loads GEMINI_API_KEY / GOOGLE_API_KEY from env, ./.env, ./.env.local, or ~/.hermes/.env.
 * The key is never logged.
 *
 *   node scripts/generate_item_voices.mjs [--force]
 */
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const DATA = path.join(ROOT, "game", "data", "item_voices.json");
const OUT = path.join(ROOT, "game", "assets", "audio", "item");
const FORCE = process.argv.includes("--force");

for (const envPath of [
  path.join(ROOT, ".env.local"),
  path.join(ROOT, ".env"),
  path.join(os.homedir(), ".hermes", ".env")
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
if (!GEMINI_API_KEY) {
  console.error("Missing GEMINI_API_KEY / GOOGLE_API_KEY in env, .env, or ~/.hermes/.env");
  process.exit(1);
}

async function pcmToMp3(pcmBuffer, outPath, sampleRate = 24000) {
  const tmpPcm = path.join(os.tmpdir(), `kotoba_item_tts_${Date.now()}_${Math.random().toString(36).slice(2)}.pcm`);
  fs.writeFileSync(tmpPcm, pcmBuffer);
  try {
    await execFileAsync("ffmpeg", [
      "-y", "-f", "s16le", "-ar", String(sampleRate), "-ac", "1", "-i", tmpPcm,
      "-af", "loudnorm=I=-16:TP=-1.5:LRA=11",
      "-codec:a", "libmp3lame", "-b:a", "96k", outPath
    ]);
  } finally {
    if (fs.existsSync(tmpPcm)) fs.unlinkSync(tmpPcm);
  }
}

async function synthGemini(promptText, voiceName, outPath, attempt = 1) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(GEMINI_TTS_MODEL)}:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`;
  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: promptText }] }],
      generationConfig: {
        responseModalities: ["AUDIO"],
        speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName } } }
      }
    })
  });
  if ((res.status === 429 || res.status >= 500) && attempt <= 5) {
    const waitMs = Math.min(18000, 2500 * attempt);
    console.log(`  retry HTTP ${res.status} ${path.basename(outPath)} in ${(waitMs / 1000).toFixed(1)}s (attempt ${attempt})`);
    await new Promise((r) => setTimeout(r, waitMs));
    return synthGemini(promptText, voiceName, outPath, attempt + 1);
  }
  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`Gemini TTS HTTP ${res.status}: ${txt.slice(0, 280)}`);
  }
  const data = await res.json();
  const part = data?.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data);
  if (!part) {
    if (attempt <= 3) {
      await new Promise((r) => setTimeout(r, 1800 * attempt));
      return synthGemini(promptText, voiceName, outPath, attempt + 1);
    }
    throw new Error(`No audio returned for ${path.basename(outPath)}`);
  }
  const mime = part.inlineData.mimeType || "audio/L16;codec=pcm;rate=24000";
  const rawBuf = Buffer.from(part.inlineData.data, "base64");
  if (/audio\/mpeg|audio\/mp3/i.test(mime)) {
    fs.writeFileSync(outPath, rawBuf);
  } else {
    const rateMatch = mime.match(/rate=(\d+)/i);
    await pcmToMp3(rawBuf, outPath, rateMatch ? Number(rateMatch[1]) : 24000);
  }
}

async function main() {
  const db = JSON.parse(fs.readFileSync(DATA, "utf8"));
  const voiceName = db.voice || "Kore";
  const persona = db.persona || "a bright cheerful Japanese game announcer";
  const tasks = [];
  for (const [itemId, lines] of Object.entries(db.items)) {
    for (const [kind, text] of Object.entries(lines)) {
      tasks.push({
        outPath: path.join(OUT, `${itemId}_${kind}.mp3`),
        prompt: `Act as ${persona}. This is a short item ${kind === "use" ? "use" : "pickup"} voice line in a cozy RPG. Say ONLY the following Japanese line naturally and cheerfully, with a smile in your voice:\n\n${text}`
      });
    }
  }
  for (const [kind, text] of Object.entries(db.generic || {})) {
    tasks.push({
      outPath: path.join(OUT, `generic_${kind}.mp3`),
      prompt: `Act as ${persona}. Say ONLY the following Japanese line naturally and cheerfully:\n\n${text}`
    });
  }

  console.log(`=== Item Voices: ${tasks.length} tracks (model=${GEMINI_TTS_MODEL}, voice=${voiceName}) ===`);
  let done = 0, skipped = 0, failed = 0;
  const queue = tasks.slice();
  async function worker() {
    while (queue.length > 0) {
      const t = queue.shift();
      fs.mkdirSync(path.dirname(t.outPath), { recursive: true });
      if (!FORCE && fs.existsSync(t.outPath) && fs.statSync(t.outPath).size > 2500) { skipped++; continue; }
      try {
        await synthGemini(t.prompt, voiceName, t.outPath);
        done++;
        console.log(`  ok [${done + skipped}/${tasks.length}] ${path.relative(ROOT, t.outPath)}`);
      } catch (err) {
        failed++;
        console.error(`  FAIL ${path.relative(ROOT, t.outPath)}:`, err.message);
      }
      await new Promise((r) => setTimeout(r, 220));
    }
  }
  await Promise.all(Array.from({ length: 5 }, () => worker()));
  console.log(`Finished Item Voices: generated=${done}, skipped=${skipped}, failed=${failed}`);
  if (failed > 0) process.exitCode = 1;
}

main().catch((err) => { console.error(err); process.exit(1); });
