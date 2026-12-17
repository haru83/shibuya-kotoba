import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const SRC_APP = "/Users/ai_tap_tap/workspace/japanese-study-app";
const DEST_GAME = path.resolve("game");
const DEST_DATA = path.join(DEST_GAME, "data");
const DEST_MASCOT = path.join(DEST_GAME, "assets", "mascot");
const DEST_ANIME_AUDIO = path.join(DEST_GAME, "assets", "audio", "anime-quotes");
const DEST_KEIGO_AUDIO = path.join(DEST_GAME, "assets", "audio", "keigo");

for (const dir of [DEST_DATA, DEST_MASCOT, DEST_ANIME_AUDIO, DEST_KEIGO_AUDIO]) {
  fs.mkdirSync(dir, { recursive: true });
}

/**
 * Evaluates a TypeScript data module file and extracts exported array/object constants.
 * Strips TypeScript syntax cleanly using Node's built-in stripTypeScriptTypes when available.
 */
async function loadTsExports(filePath) {
  let raw = fs.readFileSync(filePath, "utf8");
  // Remove import statements (only types or sibling data)
  raw = raw.replace(/^\s*import\s+[\s\S]*?from\s+["'][^"']+["'];?\s*$/gm, "");
  // Remove export keywords, tracking exported identifiers
  const exported = [];
  raw = raw.replace(/\bexport\s+(const|let|var)\s+(\w+)/g, (_, decl, name) => {
    exported.push(name);
    return `${decl} ${name}`;
  });
  raw = raw.replace(/\bexport\s+(interface|type)\s+/g, "$1 ");

  // Use Node's native TS type stripper
  const { stripTypeScriptTypes } = await import("node:module");
  const jsCode = stripTypeScriptTypes(raw, { mode: "strip" });
  const wrapped = `${jsCode}\n;globalThis.__EXPORTS__ = { ${exported.join(", ")} };`;
  const ctx = vm.createContext({ globalThis: {} });
  ctx.globalThis = ctx;
  vm.runInContext(wrapped, ctx, { filename: filePath });
  return ctx.__EXPORTS__;
}

async function main() {
  console.log("1) Importing Topic Vocab (812 words)...");
  const topicDir = path.join(SRC_APP, "src/data/topicData");
  const topicsMeta = await loadTsExports(path.join(topicDir, "topicsList.ts"));
  const topicFiles = fs.readdirSync(topicDir).filter((f) => f.startsWith("part") && f.endsWith(".ts")).sort();
  const topicWords = [];
  for (const f of topicFiles) {
    const exp = await loadTsExports(path.join(topicDir, f));
    for (const val of Object.values(exp)) {
      if (Array.isArray(val)) topicWords.push(...val);
    }
  }
  fs.writeFileSync(
    path.join(DEST_DATA, "vocab.json"),
    JSON.stringify({ categories: topicsMeta.TOPIC_CATEGORIES, words: topicWords })
  );
  console.log(`   -> ${topicWords.length} topic words saved.`);

  console.log("2) Importing Confusing Grammar (100 items)...");
  const cg = await loadTsExports(path.join(SRC_APP, "src/data/confusingGrammar.ts"));
  fs.writeFileSync(
    path.join(DEST_DATA, "grammar.json"),
    JSON.stringify({ categories: cg.CONFUSING_GRAMMAR_CATEGORIES, items: cg.CONFUSING_GRAMMAR_DATA })
  );
  console.log(`   -> ${cg.CONFUSING_GRAMMAR_DATA.length} grammar items saved.`);

  console.log("3) Importing Idioms (100 items)...");
  const idioms = await loadTsExports(path.join(SRC_APP, "src/data/idioms.ts"));
  fs.writeFileSync(
    path.join(DEST_DATA, "idioms.json"),
    JSON.stringify({ categories: idioms.IDIOM_CATEGORIES, items: idioms.IDIOMS_DATA })
  );
  console.log(`   -> ${idioms.IDIOMS_DATA.length} idioms saved.`);

  console.log("4) Importing Anime Quotes (32 items) & .m4a voice files...");
  const aq = await loadTsExports(path.join(SRC_APP, "src/data/animeQuotes.ts"));
  const srcAnimeAudio = path.join(SRC_APP, "public/audio/anime-quotes");
  let animeAudioCount = 0;
  const animeQuotes = aq.ANIME_QUOTES_DATA.map((q) => {
    const m4a = `${q.id}.m4a`;
    const srcFile = path.join(srcAnimeAudio, m4a);
    let audio = null;
    if (fs.existsSync(srcFile)) {
      fs.copyFileSync(srcFile, path.join(DEST_ANIME_AUDIO, m4a));
      audio = `assets/audio/anime-quotes/${m4a}`;
      animeAudioCount++;
    }
    return { ...q, audio };
  });
  fs.writeFileSync(
    path.join(DEST_DATA, "anime_quotes.json"),
    JSON.stringify({ categories: aq.ANIME_CATEGORIES, items: animeQuotes })
  );
  console.log(`   -> ${animeQuotes.length} anime quotes & ${animeAudioCount} .m4a audio files copied.`);

  console.log("5) Importing Keigo Lessons (300 items) & curated Shibuya Fish Audio MP3s...");
  const keigoDir = path.join(SRC_APP, "src/data/keigo");
  const keigoOrder = ["part1.ts", "kl_p2.ts", "kl_p3.ts", "kl_p4.ts", "kl_p5.ts", "kl_p6.ts", "kl_p7.ts", "kl_p8.ts", "kl_p9.ts", "kl_p10.ts", "kl_p11.ts"];
  const allKeigo = [];
  for (const f of keigoOrder) {
    const fp = path.join(keigoDir, f);
    if (!fs.existsSync(fp)) continue;
    const exp = await loadTsExports(fp);
    for (const val of Object.values(exp)) {
      if (Array.isArray(val)) allKeigo.push(...val);
    }
  }

  const SHIBUYA_VENUE_MAP = {
    // Ramen / Hospitality
    "restaurant-order": "ramen",
    "hotel-checkin": "ramen",
    "ryokan-etiquette": "ramen",
    "hair-salon": "ramen",
    // Konbini / Shopping / 109
    "dept-store": "konbini",
    "item-return": "konbini",
    "pharmacy": "konbini",
    "cinema-ticket": "konbini",
    "bank-transaction": "konbini",
    "electronics-repair": "konbini",
    // Station / Street
    "lost-property": "station",
    "direction-polite": "station",
    "taxi-direction": "station",
    "excuse-me-pass": "station",
    "tour-guide": "station",
    "clinic-visit": "station",
    // Office / Business Tower
    "greeting-boss": "office",
    "business-card": "office",
    "phone-call": "office",
    "client-visit": "office",
    "apology-delay": "office",
    "meeting-room": "office",
    "job-interview": "office",
    "invitation-refusal": "office",
  };

  const srcKeigoAudio = path.join(SRC_APP, "public/audio/keigo");
  let keigoMp3Count = 0;
  const enrichedKeigo = allKeigo.map((lesson, idx) => {
    const venue = SHIBUYA_VENUE_MAP[lesson.id] || null;
    const audioFiles = [];
    if (venue) {
      for (let i = 0; i < (lesson.dialogue || []).length; i++) {
        const fname = `${lesson.id}_${i}.mp3`;
        const srcMp3 = path.join(srcKeigoAudio, fname);
        if (fs.existsSync(srcMp3)) {
          fs.copyFileSync(srcMp3, path.join(DEST_KEIGO_AUDIO, fname));
          audioFiles.push(`assets/audio/keigo/${fname}`);
          keigoMp3Count++;
        } else {
          audioFiles.push(null);
        }
      }
    }
    return {
      id: lesson.id,
      title: lesson.title,
      category: lesson.category,
      thumbnail: lesson.thumbnail || "💬",
      level: Math.min(10, Math.floor(idx / 30) + 1),
      venue,
      audioFiles: audioFiles.length ? audioFiles : undefined,
      dialogue: lesson.dialogue,
      grammarPoints: lesson.grammarPoints,
      vocab: lesson.vocab,
      quiz: lesson.quiz,
    };
  });
  fs.writeFileSync(path.join(DEST_DATA, "keigo.json"), JSON.stringify(enrichedKeigo));
  console.log(`   -> ${enrichedKeigo.length} keigo lessons & ${keigoMp3Count} curated Fish Audio MP3s copied.`);

  console.log("6) Importing Learning Diaries (300 items)...");
  const allDiaries = [];
  for (let i = 1; i <= 30; i++) {
    const fp = path.join(SRC_APP, `src/data/ld_p${i}.ts`);
    if (!fs.existsSync(fp)) continue;
    const exp = await loadTsExports(fp);
    for (const val of Object.values(exp)) {
      if (Array.isArray(val)) allDiaries.push(...val);
    }
  }
  const compactDiaries = allDiaries.map((d, idx) => ({
    id: d.id,
    title: d.title,
    titleKo: d.titleKo,
    category: d.category,
    level: d.level,
    numLevel: Math.min(10, Math.floor(idx / 30) + 1),
    thumbnail: d.thumbnail || "📖",
    contentJp: d.contentJp,
    contentKo: d.contentKo,
    vocabulary: d.vocabulary,
    grammarPoints: d.grammarPoints,
    quiz: d.quiz,
  }));
  fs.writeFileSync(path.join(DEST_DATA, "diaries.json"), JSON.stringify(compactDiaries));
  console.log(`   -> ${compactDiaries.length} learning diaries saved.`);

  console.log("7) Copying Shiba Mascot Base + 20 Overlay WebP items...");
  const srcMascot = path.join(SRC_APP, "public/mascot");
  fs.copyFileSync(path.join(srcMascot, "shiba-base.webp"), path.join(DEST_MASCOT, "shiba-base.webp"));

  const WARDROBE_ITEMS = [
    { id: "bandana", name: "밴다나", icon: "💃", slot: "head", zIndex: 24, stampCost: 4, yenCost: 4000, requiredLevel: 1, isRare: false },
    { id: "hat-cap", name: "야구 모자", icon: "🧢", slot: "head", zIndex: 25, stampCost: 5, yenCost: 5000, requiredLevel: 1, isRare: false },
    { id: "bow-tie", name: "나비 넥타이", icon: "🎀", slot: "neck", zIndex: 16, stampCost: 5, yenCost: 5000, requiredLevel: 1, isRare: false },
    { id: "scarf", name: "목도리", icon: "🧣", slot: "neck", zIndex: 14, stampCost: 6, yenCost: 6000, requiredLevel: 2, isRare: false },
    { id: "hachimaki", name: "하치마키", icon: "🎌", slot: "head", zIndex: 25, stampCost: 7, yenCost: 7000, requiredLevel: 2, isRare: false },
    { id: "hat-santa", name: "산타 모자", icon: "🎅", slot: "head", zIndex: 25, stampCost: 8, yenCost: 8000, requiredLevel: 2, isRare: false },
    { id: "muffler", name: "체스 머플러", icon: "🧶", slot: "neck", zIndex: 14, stampCost: 8, yenCost: 8000, requiredLevel: 2, isRare: false },
    { id: "earring-gold", name: "금 귀걸이", icon: "✨", slot: "ear", zIndex: 18, stampCost: 10, yenCost: 10000, requiredLevel: 2, isRare: false },
    { id: "glasses", name: "선글라스", icon: "😎", slot: "face", zIndex: 20, stampCost: 10, yenCost: 10000, requiredLevel: 3, isRare: false },
    { id: "horns", name: "악마 뿔", icon: "😈", slot: "head", zIndex: 27, stampCost: 12, yenCost: 12000, requiredLevel: 3, isRare: false },
    { id: "necklace-pearl", name: "진주 목걸이", icon: "📿", slot: "neck", zIndex: 15, stampCost: 14, yenCost: 14000, requiredLevel: 3, isRare: false },
    { id: "flower-crown", name: "꽃관", icon: "🌸", slot: "head", zIndex: 30, stampCost: 16, yenCost: 16000, requiredLevel: 3, isRare: true },
    { id: "halo", name: "천사 후광", icon: "😇", slot: "head", zIndex: 28, stampCost: 15, yenCost: 15000, requiredLevel: 4, isRare: false },
    { id: "cape", name: "영웅 망토", icon: "🦸", slot: "body", zIndex: 10, stampCost: 15, yenCost: 15000, requiredLevel: 4, isRare: false },
    { id: "mask-fox", name: "여우 가면", icon: "🦊", slot: "face", zIndex: 22, stampCost: 18, yenCost: 18000, requiredLevel: 4, isRare: true },
    { id: "mask-oni", name: "오니 가면", icon: "👹", slot: "face", zIndex: 22, stampCost: 18, yenCost: 18000, requiredLevel: 4, isRare: true },
    { id: "crown", name: "왕관", icon: "👑", slot: "head", zIndex: 30, stampCost: 20, yenCost: 20000, requiredLevel: 5, isRare: true },
    { id: "hakama", name: "하카마", icon: "👘", slot: "body", zIndex: 8, stampCost: 20, yenCost: 20000, requiredLevel: 5, isRare: true },
    { id: "stud-ear", name: "다이아 귀걸이", icon: "💎", slot: "ear", zIndex: 18, stampCost: 22, yenCost: 22000, requiredLevel: 5, isRare: true },
    { id: "armor-samurai", name: "사무라이 갑옷", icon: "⚔️", slot: "body", zIndex: 6, stampCost: 25, yenCost: 25000, requiredLevel: 6, isRare: true },
  ];

  let mascotOverlays = 0;
  const wardrobeOut = WARDROBE_ITEMS.map((item) => {
    const fname = `overlay-${item.id}.webp`;
    const srcFile = path.join(srcMascot, fname);
    if (fs.existsSync(srcFile)) {
      fs.copyFileSync(srcFile, path.join(DEST_MASCOT, fname));
      mascotOverlays++;
    }
    return { ...item, overlay: `assets/mascot/${fname}` };
  });
  fs.writeFileSync(path.join(DEST_DATA, "wardrobe.json"), JSON.stringify(wardrobeOut));
  console.log(`   -> shiba-base.webp + ${mascotOverlays} overlay webps copied.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
