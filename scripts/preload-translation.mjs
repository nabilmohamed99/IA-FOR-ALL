import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const directory = new URL("../.private/translator/", import.meta.url);
const load = createRequire(new URL("package.json", directory));
const { env, pipeline } = load("@huggingface/transformers");
env.cacheDir = fileURLToPath(new URL("model-cache", directory));
env.allowLocalModels = false;
const translator = await pipeline("translation", "Xenova/opus-mt-en-fr", { dtype: "q8", device: "cpu" });
console.log("Modèle anglais-français installé.");
await translator.dispose();
