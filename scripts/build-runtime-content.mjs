import { createHash } from "node:crypto";
import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { isChampionId } from "../src/puzzles/champion.ts";
import { MOTIF_CODES, motifForGroup } from "../src/figures/motifs.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const OUTPUT_ROOT = join(ROOT, "public", "runtime-content", "v1");
const MANIFEST_ROOT = join(ROOT, "puzzles", "manifests");
const languages = ["en", "ru", "de"];
// Archive payloads are intentionally fixed at 32 boards. This keeps the
// request count bounded without making a language switch download its entire
// authoring pool at once.
const chunkSize = 32;
const checkOnly = process.argv.includes("--check");

const readJson = async (file) => JSON.parse(await readFile(file, "utf8"));
const hash = (value) => createHash("sha256").update(value).digest("hex");
const outputJson = (value) => JSON.stringify(value);
const sameRef = (left, right) =>
  left.language === right.language &&
  left.puzzleId === right.puzzleId &&
  left.lineageId === right.lineageId &&
  left.contentVersion === right.contentVersion;

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function isRef(value, language, contentVersion) {
  return (
    value &&
    value.language === language &&
    typeof value.puzzleId === "string" &&
    value.puzzleId.length > 0 &&
    typeof value.lineageId === "string" &&
    value.lineageId.length > 0 &&
    value.contentVersion === contentVersion
  );
}

function stripPuzzle(source) {
  assert(source && typeof source === "object", "Puzzle source must be an object");
  assert(typeof source.id === "string" && source.id, "Puzzle source is missing id");
  assert(typeof source.title === "string" && source.title, `Puzzle ${source.id} is missing title`);
  assert(["easy", "medium", "hard"].includes(source.difficulty), `Puzzle ${source.id} has invalid difficulty`);
  assert(Array.isArray(source.groups) && source.groups.length === 4, `Puzzle ${source.id} needs 4 groups`);
  return {
    id: source.id,
    title: source.title,
    difficulty: source.difficulty,
    groups: source.groups.map((group) => {
      assert(group && typeof group === "object", `Puzzle ${source.id} has invalid group`);
      assert(typeof group.id === "string" && group.id, `Puzzle ${source.id} group needs id`);
      assert(typeof group.label === "string" && group.label, `Puzzle ${source.id} group needs label`);
      assert(Array.isArray(group.items) && group.items.length === 4, `Puzzle ${source.id} group needs 4 items`);
      const result = { id: group.id, label: group.label, items: group.items };
      if (typeof group.revealHint === "string" && group.revealHint) result.revealHint = group.revealHint;
      if (typeof group.note === "string" && group.note) result.note = group.note;
      return result;
    }),
    ...(source.meta
      ? {
          meta: Object.fromEntries(
            ["theme", "categoryType", "difficultyScore", "editorialRank"]
              .filter((key) => source.meta[key] !== undefined)
              .map((key) => [key, source.meta[key]]),
          )
        }
      : {}),
  };
}

/**
 * Archive chunks are fetched one at a time as the player progresses, so an
 * id-sorted archive left RU/DE without a single Hard board until chunk 13
 * (Master showed "coming soon") and gave German Medium practice only two
 * boards to cycle. Interleave difficulties deterministically so every
 * chunk carries the catalogue's easy/medium/hard proportions.
 */
function interleaveByDifficulty(entries) {
  const buckets = new Map();
  for (const entry of entries) {
    const key = entry.puzzle.difficulty;
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(entry);
  }
  const order = ["easy", "medium", "hard", ...[...buckets.keys()].filter((k) => !["easy", "medium", "hard"].includes(k)).sort()];
  const lists = order.filter((k) => buckets.has(k)).map((k) => ({ items: buckets.get(k), taken: 0 }));
  const result = [];
  while (result.length < entries.length) {
    let best = null;
    for (const list of lists) {
      if (list.taken >= list.items.length) continue;
      const progress = (list.taken + 0.5) / list.items.length;
      if (!best || progress < best.progress) best = { list, progress };
    }
    result.push(best.list.items[best.list.taken]);
    best.list.taken += 1;
  }
  return result;
}

async function readLanguagePool(language, contentVersion, editorialById) {
  const directory = language === "en" ? join(ROOT, "puzzles", "pool") : join(ROOT, "puzzles", language, "pool");
  const files = (await readdir(directory)).filter((file) => file.endsWith(".json")).sort();
  assert(files.length >= 30, `${language} published source pool must contain the 30 release boards`);
  const seen = new Set();
  const puzzles = [];
  for (const file of files) {
    const source = await readJson(join(directory, file));
    const puzzle = stripPuzzle(source);
    assert(!seen.has(puzzle.id), `${language} source pool repeats ${puzzle.id}`);
    seen.add(puzzle.id);
    const ref = editorialById.get(puzzle.id) ?? {
      language,
      puzzleId: puzzle.id,
      lineageId: puzzle.id,
      contentVersion,
    };
    assert(isRef(ref, language, contentVersion), `${language} generated reference is invalid: ${puzzle.id}`);
    puzzles.push({ ref, puzzle });
  }
  return puzzles.sort((left, right) => left.puzzle.id.localeCompare(right.puzzle.id));
}

async function readDailyManifests(language) {
  const files = (await readdir(MANIFEST_ROOT))
    .filter((file) => file.startsWith(`daily.${language}.`) && file.endsWith(".json"))
    .sort();
  assert(files.length > 0, `${language} has no published daily manifests`);
  const manifests = [];
  for (const file of files) {
    const manifest = await readJson(join(MANIFEST_ROOT, file));
    assert(manifest.language === language, `${file} declares the wrong language`);
    assert(Array.isArray(manifest.entries) && manifest.entries.length > 0, `${file} has no entries`);
    manifests.push(manifest);
  }
  return manifests;
}

async function makeLanguage(language) {
  const [starters, dailyManifests, editorial] = await Promise.all([
    readJson(join(MANIFEST_ROOT, `starters.${language}.json`)),
    readDailyManifests(language),
    readJson(join(MANIFEST_ROOT, `editorial.${language}.json`)),
  ]);
  // The founding manifest is the immutable published release; later manifests
  // extend the horizon and their boards ship inside the archive payloads.
  const daily = dailyManifests[0];
  const contentVersion = editorial.catalogVersion;
  assert(typeof contentVersion === "string" && contentVersion, `${language} editorial catalogVersion is required`);
  assert(daily.language === language && starters.language === language && editorial.language === language, `${language} manifests disagree on language`);
  assert(Array.isArray(daily.entries) && daily.entries.length === 30, `${language} founding daily release manifest must contain exactly 30 boards`);
  assert(Array.isArray(starters.entries) && starters.entries.length === 6, `${language} starter manifest must contain exactly 6 boards`);
  assert(Array.isArray(editorial.records), `${language} editorial records are required`);

  const editorialById = new Map();
  const readyById = new Set();
  for (const record of editorial.records) {
    assert(isRef(record.puzzleRef, language, contentVersion), `${language} editorial reference is invalid`);
    assert(!editorialById.has(record.puzzleRef.puzzleId), `${language} editorial manifest repeats ${record.puzzleRef.puzzleId}`);
    editorialById.set(record.puzzleRef.puzzleId, record.puzzleRef);
    if (record.status === "ready") readyById.add(record.puzzleRef.puzzleId);
  }

  const releaseRefs = [];
  const seen = new Set();
  for (const entry of [...daily.entries, ...starters.entries.map((item) => item.puzzleRef)]) {
    const ref = entry?.puzzleRef ?? entry;
    assert(isRef(ref, language, contentVersion), `${language} release reference is invalid`);
    const canonical = editorialById.get(ref.puzzleId);
    assert(canonical && sameRef(canonical, ref), `${language} release reference does not match editorial identity: ${ref.puzzleId}`);
    assert(readyById.has(ref.puzzleId), `${language} released board is not editorially ready: ${ref.puzzleId}`);
    if (!seen.has(ref.puzzleId)) {
      seen.add(ref.puzzleId);
      releaseRefs.push(canonical);
    }
  }
  assert(releaseRefs.length === 30, `${language} release manifest must resolve to 30 distinct boards`);

  // Every scheduled day (including unreviewed horizon extensions) must resolve
  // to an editorial identity so the runtime selection catalog can validate.
  for (const manifest of dailyManifests) {
    for (const entry of manifest.entries) {
      const canonical = editorialById.get(entry.puzzleId);
      assert(canonical && sameRef(canonical, entry), `${language} daily entry does not match editorial identity: ${entry.puzzleId}`);
    }
  }

  const allPuzzles = await readLanguagePool(language, contentVersion, editorialById);
  const puzzleById = new Map(allPuzzles.map((entry) => [entry.puzzle.id, entry]));
  const bootPuzzles = releaseRefs.map((ref) => {
    const entry = puzzleById.get(ref.puzzleId);
    assert(entry, `${language} published release board is missing: ${ref.puzzleId}`);
    // Published refs are editorially pinned; do not replace their lineage or
    // version with a derived archive identity.
    return { ref, puzzle: entry.puzzle };
  });
  const releasedIds = new Set(releaseRefs.map((ref) => ref.puzzleId));
  // Practice prefers reviewed boards, but only among chunks already fetched.
  // Put the reviewed ones first so players meet them before the wider archive.
  // Champion boards get chunks of their own: only the Champion deck fetches them.
  const archiveEntries = allPuzzles.filter(
    (entry) => !releasedIds.has(entry.puzzle.id) && !isChampionId(entry.puzzle.id),
  );
  const championPuzzles = allPuzzles.filter((entry) => isChampionId(entry.puzzle.id));
  const isReady = (entry) => readyById.has(entry.puzzle.id);
  const archivePuzzles = [
    ...interleaveByDifficulty(archiveEntries.filter(isReady)),
    ...interleaveByDifficulty(archiveEntries.filter((entry) => !isReady(entry))),
  ];
  assert(bootPuzzles.length === 30, `${language} boot payload must contain the 30 released boards`);
  assert(
    archivePuzzles.length + championPuzzles.length === allPuzzles.length - bootPuzzles.length,
    `${language} archive must contain every non-boot board`,
  );

  const writeAsset = (name, payload) => {
    const body = outputJson(payload);
    const sha256 = hash(body);
    const file = `${name}.${sha256.slice(0, 12)}.json`;
    return {
      file,
      body,
      sha256,
      count: payload.puzzles.length,
      puzzleRefs: payload.puzzles.map(({ ref }) => ref),
    };
  };
  const boot = writeAsset(`boot.${language}`, {
    schemaVersion: 1,
    language,
    contentVersion,
    puzzles: bootPuzzles,
  });
  const chunks = [];
  for (const entries of [archivePuzzles, championPuzzles]) for (let start = 0; start < entries.length; start += chunkSize) {
    const index = String(chunks.length + 1).padStart(3, "0");
    chunks.push(writeAsset(`archive.${language}.${index}`, {
      schemaVersion: 1,
      language,
      contentVersion,
      puzzles: entries.slice(start, start + chunkSize),
    }));
  }
  const manifest = {
    schemaVersion: 1,
    manifestVersion: "runtime-content-v1",
    language,
    contentVersion,
    boot: {
      path: `./${boot.file}`,
      sha256: boot.sha256,
      count: boot.count,
      puzzleRefs: boot.puzzleRefs,
    },
    archive: chunks.map((chunk, index) => ({
      id: `archive-${language}-${String(index + 1).padStart(3, "0")}`,
      path: `./${chunk.file}`,
      sha256: chunk.sha256,
      count: chunk.count,
      puzzleRefs: chunk.puzzleRefs,
    })),
    publishedRefs: releaseRefs,
    starters,
    daily: dailyManifests,
    editorial,
  };
  const figures = allPuzzles.map(({ puzzle }) => [
    puzzle.id,
    puzzle.groups.map((group) => MOTIF_CODES[motifForGroup(group)]).join(""),
  ]);
  return { language, manifest, assets: [boot, ...chunks], figures };
}

const generated = await Promise.all(languages.map(makeLanguage));
const expected = new Map();
for (const item of generated) {
  expected.set(join(OUTPUT_ROOT, `manifest.${item.language}.json`), outputJson(item.manifest));
  for (const asset of item.assets) expected.set(join(OUTPUT_ROOT, asset.file), asset.body);
}

// Which paper figure each group folds into, so the book can show solved puzzles
// without loading their boards.
expected.set(
  join(OUTPUT_ROOT, "figures.json"),
  outputJson(Object.fromEntries(generated.flatMap((item) => item.figures))),
);

if (checkOnly) {
  for (const [file, body] of expected) {
    let actual;
    try {
      actual = await readFile(file, "utf8");
    } catch {
      throw new Error(`Missing generated runtime content: ${relative(ROOT, file)}. Run npm run content:build.`);
    }
    assert(actual === body, `Stale generated runtime content: ${relative(ROOT, file)}. Run npm run content:build.`);
  }
  let actualFiles;
  try {
    actualFiles = await readdir(OUTPUT_ROOT);
  } catch {
    throw new Error(`Missing generated runtime content directory: ${relative(ROOT, OUTPUT_ROOT)}. Run npm run content:build.`);
  }
  assert(actualFiles.length === expected.size && actualFiles.every((file) => expected.has(join(OUTPUT_ROOT, file))), "Unexpected generated runtime content. Run npm run content:build.");
  console.log(`Runtime content is current (${expected.size} files, ${chunkSize}-board archive chunks).`);
} else {
  await rm(OUTPUT_ROOT, { recursive: true, force: true });
  await mkdir(OUTPUT_ROOT, { recursive: true });
  for (const [file, body] of expected) {
    await writeFile(file, body, { encoding: "utf8", flush: true });
  }
  console.log(`Built runtime content (${expected.size} files, ${chunkSize}-board archive chunks).`);
}
