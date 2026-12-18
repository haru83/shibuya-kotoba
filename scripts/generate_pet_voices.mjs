#!/usr/bin/env node
/**
 * Generate studio-quality Japanese companion pet voice MP3 assets.
 *
 * Supports two TTS backends:
 *   1) Fish Audio API (if FISH_AUDIO_API_KEY env var is provided; optional FISH_VOICE_ID)
 *   2) Microsoft Neural Japanese Voice via `uvx edge-tts` (ja-JP-NanamiNeural, default)
 *
 * Usage:
 *   node scripts/generate_pet_voices.mjs
 *   FISH_AUDIO_API_KEY=... FISH_VOICE_ID=... node scripts/generate_pet_voices.mjs --force
 */
import fs from "node:fs";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const DATA_PATH = path.join(ROOT, "game", "data", "pet_voices.json");
const OUT_DIR = path.join(ROOT, "game", "assets", "audio", "pet");
const FORCE = process.argv.includes("--force");

const FISH_API_KEY = process.env.FISH_AUDIO_API_KEY || "";
const FISH_VOICE_ID = process.env.FISH_VOICE_ID || "";

fs.mkdirSync(OUT_DIR, { recursive: true });
const db = JSON.parse(fs.readFileSync(DATA_PATH, "utf8"));

async function synthFishAudio(text, outPath) {
  const body = {
    text,
    format: "mp3",
    mp3_bitrate: 128,
    normalize: true
  };
  if (FISH_VOICE_ID) body.reference_id = FISH_VOICE_ID;
  const res = await fetch("https://api.fish.audio/v1/tts", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${FISH_API_KEY}`,
      "Content-Type": "application/json",
      model: "s1"
    },
    body: JSON.stringify(body)
  });
  if (!res.ok) throw new Error(`Fish Audio HTTP ${res.status}: ${await res.text()}`);
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(outPath, buf);
}

async function synthEdgeNeural(text, outPath, category) {
  // Bright, lively Japanese anime-companion voice tuning
  const rate = category === "attack" ? "+9%" : category === "feed" ? "+5%" : "+3%";
  const pitch = category === "attack" ? "+14Hz" : "+10Hz";
  await execFileAsync("uvx", [
    "edge-tts",
    "--voice", "ja-JP-NanamiNeural",
    `--rate=${rate}`,
    `--pitch=${pitch}`,
    "--text", text,
    "--write-media", outPath
  ]);
}

async function main() {
  const mode = FISH_API_KEY ? "Fish Audio API" : "Microsoft Neural Voice (ja-JP-NanamiNeural)";
  console.log(`Generating ${db.lines.length} pet Japanese voice assets using ${mode}...`);
  let created = 0;
  let skipped = 0;

  // Run with small concurrency (4) for fast & polite synthesis
  const queue = db.lines.slice();
  async function worker() {
    while (queue.length > 0) {
      const item = queue.shift();
      const outPath = path.join(OUT_DIR, `${item.id}.mp3`);
      if (!FORCE && fs.existsSync(outPath) && fs.statSync(outPath).size > 2000) {
        skipped++;
        continue;
      }
      if (FISH_API_KEY) {
        await synthFishAudio(item.ja, outPath);
      } else {
        await synthEdgeNeural(item.ja, outPath, item.category);
      }
      created++;
      const kb = (fs.statSync(outPath).size / 1024).toFixed(1);
      console.log(`  ✓ ${item.id}.mp3 (${kb} KB) — ${item.ja}`);
    }
  }

  await Promise.all([worker(), worker(), worker(), worker()]);
  console.log(`Done! Created ${created}, skipped ${skipped}, total ${db.lines.length} MP3 files in game/assets/audio/pet/`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
