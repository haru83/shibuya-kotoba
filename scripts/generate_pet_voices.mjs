#!/usr/bin/env node
/**
 * Generate studio-quality Japanese voice MP3 assets via Google AI Studio Gemini TTS API.
 *
 * Targets:
 *   --pet   : 4 dog breeds (shiba/poodle/beagle/pomeranian) x 32 lines = 128 MP3s
 *   --ped   : 44 diverse Shibuya pedestrian lines (8 bump + 36 street chat)
 *   --all   : both (default)
 *   --force : overwrite existing MP3s
 *
 * Loads GEMINI_API_KEY / GOOGLE_API_KEY from env, ./.env, ./.env.local, or ~/.hermes/.env.
 */
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const PET_DATA = path.join(ROOT, "game", "data", "pet_voices.json");
const PED_DATA = path.join(ROOT, "game", "data", "ped_voices.json");
const PET_OUT = path.join(ROOT, "game", "assets", "audio", "pet");
const PED_OUT = path.join(ROOT, "game", "assets", "audio", "ped");

const FORCE = process.argv.includes("--force");
const ONLY_PET = process.argv.includes("--pet");
const ONLY_PED = process.argv.includes("--ped");
const RUN_PET = ONLY_PET || !ONLY_PED;
const RUN_PED = ONLY_PED || !ONLY_PET;

// Load API key from .env files without logging it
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

const GEMINI_API_KEY = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || "";
const GEMINI_TTS_MODEL = process.env.GEMINI_TTS_MODEL || "gemini-2.5-flash-preview-tts";

if (!GEMINI_API_KEY) {
  console.error("Missing GEMINI_API_KEY / GOOGLE_API_KEY in env, .env, or ~/.hermes/.env");
  process.exit(1);
}

// 4 Distinct Voice Actor Personas for the 4 Dog Breeds!
const BREED_VOICES = {
  shiba: {
    voiceName: "Puck",
    persona: "a brave, loyal, energetic young shiba inu anime partner with a bright lively boyish Tokyo Japanese voice"
  },
  poodle: {
    voiceName: "Aoede",
    persona: "a stylish, sparkling, cheerful poodle anime partner with a bright upbeat expressive female Tokyo Japanese voice"
  },
  beagle: {
    voiceName: "Kore",
    persona: "a smart, curious, confident beagle treasure-hunter anime partner with a crisp friendly Tokyo Japanese voice"
  },
  pomeranian: {
    voiceName: "Leda",
    persona: "a super cute, soft, warm, affectionate fluffy pomeranian healer anime partner with a gentle sweet Tokyo Japanese voice"
  }
};

const CAT_MOODS = {
  study: "teaching a useful Japanese phrase clearly and warmly with natural Tokyo intonation",
  attack: "calling out an exciting RPG team attack energetically and heroically",
  feed: "delightedly thanking their owner after receiving a delicious treat",
  cheer: "cheerfully and warmly encouraging their best friend"
};

async function pcmToMp3(pcmBuffer, outPath, sampleRate = 24000) {
  const tmpPcm = path.join(os.tmpdir(), `kotoba_tts_${Date.now()}_${Math.random().toString(36).slice(2)}.pcm`);
  fs.writeFileSync(tmpPcm, pcmBuffer);
  try {
    await execFileAsync("ffmpeg", [
      "-y",
      "-f", "s16le",
      "-ar", String(sampleRate),
      "-ac", "1",
      "-i", tmpPcm,
      "-af", "loudnorm=I=-16:TP=-1.5:LRA=11",
      "-codec:a", "libmp3lame",
      "-b:a", "96k",
      outPath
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
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName }
          }
        }
      }
    })
  });

  if ((res.status === 429 || res.status >= 500) && attempt <= 5) {
    const waitMs = Math.min(18000, 2500 * attempt);
    console.log(`  ⏳ HTTP ${res.status} on ${path.basename(outPath)}, retrying in ${(waitMs / 1000).toFixed(1)}s (attempt ${attempt})...`);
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

async function runTasks(tasks, label, concurrency = 5) {
  let done = 0;
  let skipped = 0;
  let failed = 0;
  const total = tasks.length;
  console.log(`\n=== ${label}: ${total} tracks (model=${GEMINI_TTS_MODEL}, concurrency=${concurrency}) ===`);

  const queue = tasks.slice();
  async function worker() {
    while (queue.length > 0) {
      const t = queue.shift();
      fs.mkdirSync(path.dirname(t.outPath), { recursive: true });
      if (!FORCE && fs.existsSync(t.outPath) && fs.statSync(t.outPath).size > 2500) {
        skipped++;
        continue;
      }
      try {
        await synthGemini(t.prompt, t.voiceName, t.outPath);
        done++;
        if (done % 8 === 0 || done === total - skipped) {
          console.log(`  ✓ [${done + skipped}/${total}] ${path.relative(ROOT, t.outPath)} (${t.voiceName})`);
        }
      } catch (err) {
        failed++;
        console.error(`  ✗ Failed ${path.relative(ROOT, t.outPath)}:`, err.message);
      }
      await new Promise((r) => setTimeout(r, 220));
    }
  }

  await Promise.all(Array.from({ length: concurrency }, () => worker()));
  console.log(`Finished ${label}: generated=${done}, skipped=${skipped}, failed=${failed}`);
  if (failed > 0) process.exitCode = 1;
}

async function main() {
  if (RUN_PET) {
    const petDb = JSON.parse(fs.readFileSync(PET_DATA, "utf8"));
    const tasks = [];
    for (const [breed, cfg] of Object.entries(BREED_VOICES)) {
      for (const line of petDb.lines) {
        const mood = CAT_MOODS[line.category] || CAT_MOODS.study;
        tasks.push({
          voiceName: cfg.voiceName,
          outPath: path.join(PET_OUT, breed, `${line.id}.mp3`),
          prompt: `Act as ${cfg.persona}, ${mood}. Say ONLY the following Japanese line naturally:\n\n${line.ja}`
        });
      }
    }
    await runTasks(tasks, "4-Breed Pet Voices", 5);
  }

  if (RUN_PED) {
    const pedDb = JSON.parse(fs.readFileSync(PED_DATA, "utf8"));
    const allPed = (pedDb.bump || []).concat(pedDb.chat || []);
    const tasks = allPed.map((item) => ({
      voiceName: item.voice || "Aoede",
      outPath: path.join(PED_OUT, `${item.id}.mp3`),
      prompt: `Speak naturally in authentic Tokyo Japanese as a ${item.mood || "friendly Shibuya pedestrian"}. Say ONLY the following Japanese line:\n\n${item.jp}`
    }));
    await runTasks(tasks, "Shibuya Pedestrian Voices", 5);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
