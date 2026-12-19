import { createHash } from "node:crypto";
import { mkdir, readFile, readdir, rename, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../.private/", import.meta.url));
const sourceDir = resolve(root, "pages");
const targetDir = resolve(root, "translations/fr");
const prefix = process.argv.slice(2).find((value) => !value.startsWith("--"));
const engine = createRequire(resolve(root, "translator/package.json"));
const { pipeline, env } = engine("@huggingface/transformers");
const threads = Math.max(1, Math.min(8, Number(process.env.ACADEMY_TRANSLATION_THREADS) || 4));
env.cacheDir = resolve(root, "translator/model-cache");
env.localModelPath = env.cacheDir;
env.allowLocalModels = true;
env.allowRemoteModels = false;
const translate = await pipeline("translation", "Xenova/opus-mt-en-fr", {
  dtype: "q8", device: "cpu",
  session_options: { intraOpNumThreads: threads, interOpNumThreads: 1 },
});
const memo = new Map();
const neutral = /^[\s\p{N}\p{P}\p{S}]*$/u;
const marks = /\[\[\s*(\d+)\s*\]\]/g;

function chunks(text) {
  const result = [];
  let line = "";
  for (const word of text.trim().split(/\s+/)) {
    if (line.length + word.length > 480 && line) {
      result.push(line);
      line = "";
    }
    line = line ? line + " " + word : word;
    if (line.length > 250 && /[.!?]$/.test(word)) {
      result.push(line);
      line = "";
    }
  }
  return line ? [...result, line] : result;
}

function plan(page, output = false, pending = new Set()) {
  function text(value) {
    return chunks(value).map((chunk) => {
      if (neutral.test(chunk) || /^(?:Q|K|V|GPT-[12]|MHA|GQA|MQA|RLHF|PPO|DPO)$/u.test(chunk)) return chunk;
      if (!memo.has(chunk)) pending.add(chunk);
      return memo.get(chunk) ?? chunk;
    }).join(" ");
  }

  const fixed = (part) => part.kind === "math" || part.kind === "code";
  function preserve(part) {
    if (fixed(part) || !part.text.trim()) return part;
    return { ...part, text: (part.text.match(/^\s*/)?.[0] ?? "") +
      text(part.text) + (part.text.match(/\s*$/)?.[0] ?? "") };
  }

  function inline(parts) {
    const groups = [];
    for (const part of parts) {
      const last = groups.at(-1);
      if (last && !fixed(part) && last.kind === part.kind && last.href === part.href && last.lessonId === part.lessonId) {
        last.text += part.text;
      } else groups.push({ ...part });
    }
    const protectedParts = new Map();
    const sentence = groups.map((part) => {
      if (part.kind && part.text.trim()) {
        const index = 701 + protectedParts.size;
        protectedParts.set(index, part);
        return " [[" + index + "]] ";
      }
      return part.text;
    }).join("");
    const translated = text(sentence);
    for (const part of protectedParts.values()) preserve(part);
    if (!output) return parts;
    const found = [...translated.matchAll(marks)];
    if (found.length !== protectedParts.size || new Set(found.map((match) => match[1])).size !== found.length
        || found.some((match) => !protectedParts.has(Number(match[1])))) return groups.map(preserve);
    const result = [];
    let offset = 0;
    for (const match of found) {
      if (offset < match.index) result.push({ text: translated.slice(offset, match.index) });
      result.push(preserve(protectedParts.get(Number(match[1]))));
      offset = match.index + match[0].length;
    }
    if (offset < translated.length) result.push({ text: translated.slice(offset) });
    return result;
  }

  function block(entry) {
    switch (entry.kind) {
      case "paragraph": case "quote": return { ...entry, parts: inline(entry.parts) };
      case "heading": case "embed": return { ...entry, title: text(entry.title) };
      case "list": return { ...entry, items: entry.items.map((item) => item.map(block)) };
      case "table": return { ...entry, rows: entry.rows.map((row) => row.map(inline)) };
      case "image": return { ...entry, alt: text(entry.alt) };
      case "quiz": return { ...entry, prompt: text(entry.prompt), choices: entry.choices.map(text) };
      default: return entry;
    }
  }
  return { page: { ...page, title: text(page.title), blocks: page.blocks.map(block) }, pending };
}

async function run(pending) {
  const inputs = [...pending].filter((input) => !memo.has(input)).sort((a, b) => a.length - b.length);
  for (let start = 0; start < inputs.length; start += 16) {
    const batch = inputs.slice(start, start + 16);
    const translated = await translate(batch, { num_beams: 1, max_new_tokens: 240, repetition_penalty: 1.035 });
    for (const [i, item] of translated.entries()) {
      const value = item.translation_text?.trim();
      if (!value) throw new Error("Le moteur a renvoyé un segment vide.");
      memo.set(batch[i], value);
    }
  }
}

const paths = (await readdir(sourceDir, { recursive: true }))
  .map((path) => path.replaceAll("\\", "/"))
  .filter((path) => path.endsWith(".json") && (!prefix || path.startsWith(prefix)));
const priority = (path) => path.endsWith("/architecture/attention.json") ? 0 : path.startsWith("llm-fundamentals/architecture/") ? 1 : 2;
paths.sort((a, b) => priority(a) - priority(b) || a.localeCompare(b));
if (!paths.length) throw new Error("Aucune page à traduire.");
if (process.argv.includes("--reverse")) paths.reverse();

let errors = 0;
try {
  for (const path of paths) {
    try {
      const bytes = await readFile(resolve(sourceDir,path));
      const sourceDigest = createHash("sha256").update(bytes).digest("hex");
      const target = resolve(targetDir,path);
      const existing = await readFile(target,"utf8").then(JSON.parse, (error) => {
        if (error.code !== "ENOENT") throw error;
        return null;
      });
      if (existing?.sourceDigest === sourceDigest) {
        console.log("Déjà traduite", path);
        continue;
      }
      const original = JSON.parse(bytes);
      await run(plan(original).pending);
      const planned = plan(original,true);
      await run(planned.pending);
      const result = plan(original,true);
      if (result.pending.size) throw new Error("Segments de texte non traités.");
      await mkdir(dirname(target), { recursive:true });
      const pendingPath = target + "." + process.pid + ".pending";
      await writeFile(pendingPath, JSON.stringify({ ...result.page, sourceDigest, translation:"machine" }, null, 2) + "\n");
      await rename(pendingPath, target);
      console.log("Traduit", path, "(" + original.blocks.length + " blocs)");
    } catch (error) {
      errors++;
      console.error(path, error.message);
    }
  }
} finally {
  await translate.dispose();
}
if (errors) process.exitCode = 1;

