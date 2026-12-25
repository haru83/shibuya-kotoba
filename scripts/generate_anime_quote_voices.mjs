#!/usr/bin/env node
/**
 * Generate village quote NPC voice MP3s (cycle 377: aq-village-* items in
 * game/data/anime_quotes.json) via Gemini TTS.
 *
 * Existing Shibuya quotes (aq-*.m4a from the wangwang import) are untouched;
 * only items whose audio file is missing are generated (MP3, 96k loudnorm).
 * API key loaded from env / .env.local / .env / ~/.hermes/.env (never logged).
 *
 * Usage: node scripts/generate_anime_quote_voices.mjs [--dry-run] [--force]
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const execFileAsync = promisify(execFile);
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const FFMPEG = process.env.FFMPEG || 'ffmpeg';
const args = process.argv.slice(2);
const DRY_RUN = args.includes('--dry-run');
const FORCE = args.includes('--force');
const MODEL = process.env.GEMINI_TTS_MODEL || 'gemini-2.5-flash-preview-tts';

function loadApiKey() {
  for (const envPath of [
    path.join(ROOT, '.env.local'),
    path.join(ROOT, '.env'),
    path.join(os.homedir(), '.hermes', '.env'),
  ]) {
    if (!fs.existsSync(envPath)) continue;
    for (const rawLine of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#')) continue;
      const eq = line.indexOf('=');
      if (eq <= 0) continue;
      const k = line.slice(0, eq).trim();
      const v = line.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
      if (!process.env[k]) process.env[k] = v;
    }
  }
  return process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '';
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function pcmToMp3(pcmBuffer, outPath, sampleRate = 24000) {
  const tmpPcm = path.join(os.tmpdir(), `kotoba_quote_tts_${Date.now()}_${Math.random().toString(36).slice(2)}.pcm`);
  fs.writeFileSync(tmpPcm, pcmBuffer);
  try {
    await execFileAsync(FFMPEG, [
      '-y', '-v', 'error', '-f', 's16le', '-ar', String(sampleRate), '-ac', '1', '-i', tmpPcm,
      '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11',
      '-codec:a', 'libmp3lame', '-b:a', '96k', outPath,
    ]);
  } finally {
    if (fs.existsSync(tmpPcm)) fs.unlinkSync(tmpPcm);
  }
}

async function synth(task, apiKey, attempt = 1) {
  const persona = task.gender === 'female'
    ? 'a bright, determined young heroine from a shonen manga'
    : 'a passionate young hero from a shonen manga';
  const prompt = attempt <= 2
    ? `Act as ${persona} delivering a famous-style quote with emotion. ` +
      `Say ONLY the following Japanese line naturally at a learner-friendly pace:\n\n${task.text}`
    : `Say naturally in clear standard Japanese with emotion: ${task.text}`;
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(MODEL)}:generateContent`;
  let res;
  try {
    res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          responseModalities: ['AUDIO'],
          speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: task.voice } } },
        },
      }),
    });
  } catch (err) {
    if (attempt <= 5) { await sleep(3000 * attempt); return synth(task, apiKey, attempt + 1); }
    throw new Error(`network: ${err.message}`);
  }
  if (res.status === 429 || res.status >= 500) {
    const body = await res.text().catch(() => '');
    if (attempt <= 6) {
      const m = body.match(/"retryDelay":\s*"([\d.]+)s"/);
      const waitMs = m ? Math.min(120000, Number(m[1]) * 1000 + 1000)
        : Math.min(60000, 4000 * 2 ** (attempt - 1)) + Math.random() * 2000;
      await sleep(waitMs);
      return synth(task, apiKey, attempt + 1);
    }
    throw new Error(`HTTP ${res.status}`);
  }
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  const part = data?.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data);
  if (!part) {
    if (attempt <= 5) { await sleep(3000 * attempt); return synth(task, apiKey, attempt + 1); }
    throw new Error('no audio in response');
  }
  const mime = part.inlineData.mimeType || '';
  const rateMatch = mime.match(/rate=(\d+)/);
  const sampleRate = rateMatch ? Number(rateMatch[1]) : 24000;
  await pcmToMp3(Buffer.from(part.inlineData.data, 'base64'), task.outPath, sampleRate);
}

async function main() {
  const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'game', 'data', 'anime_quotes.json'), 'utf8'));
  const tasks = data.items
    .filter((q) => q.id.startsWith('aq-village-'))
    .map((q) => ({
      id: q.id,
      text: q.quoteJa,
      gender: q.gender,
      voice: q.gender === 'female' ? 'Leda' : 'Orus',
      outPath: path.join(ROOT, 'game', q.audio),
    }))
    .filter((t) => FORCE || !fs.existsSync(t.outPath));
  console.log(`=== Village quote voices: ${tasks.length} to generate (model=${MODEL}) ===`);
  if (DRY_RUN) { tasks.forEach((t) => console.log(t.id, t.voice, t.text)); return; }
  if (!tasks.length) return;
  const apiKey = loadApiKey();
  if (!apiKey) { console.error('GEMINI_API_KEY missing'); process.exit(1); }
  let done = 0; let failed = 0;
  const queue = [...tasks];
  async function worker() {
    while (queue.length) {
      const task = queue.shift();
      try {
        fs.mkdirSync(path.dirname(task.outPath), { recursive: true });
        await synth(task, apiKey);
        done++;
        console.log(`ok ${task.id} (${done}/${tasks.length})`);
      } catch (err) {
        failed++;
        console.error(`FAIL ${task.id}: ${err.message}`);
      }
    }
  }
  await Promise.all([worker(), worker(), worker(), worker()]);
  console.log(`Finished village quote voices: generated=${done}, failed=${failed}`);
  if (failed) process.exit(1);
}

main();
