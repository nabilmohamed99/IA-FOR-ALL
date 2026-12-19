import { spawnSync } from "node:child_process";
import { access, readFile, readdir, rename, writeFile } from "node:fs/promises";
import { relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root=fileURLToPath(new URL("../",import.meta.url));
const next=resolve(root,"node_modules/next/dist/bin/next");
const manifest=JSON.parse(await readFile(resolve(root,"course-data/manifest.json"),"utf8"));
const pages=manifest.pages.filter(page=>["imported","partial"].includes(page.status));
if(!pages.length||manifest.totals.missingTranslations) throw new Error("The bilingual course dataset is incomplete.");
const result=spawnSync(process.execPath,[next,"build","--webpack"],{
  cwd:root,
  stdio:"inherit",
  env:{...process.env,ACADEMY_GITHUB_PAGES:"1",ACADEMY_PRIVATE:"0",ACADEMY_PRIVATE_ROOT:""},
});
if(result.error) throw result.error;
if(result.status!==0) process.exit(result.status??1);

const output=resolve(root,"out");
const files=await readdir(output,{recursive:true,withFileTypes:true});
const privatePath=/(?:^|[/\\])(?:\.private|\.next-private|private-media|archives)(?:$|[/\\])/;
if(files.some(entry=>privatePath.test(resolve(entry.parentPath,entry.name)))) {
  throw new Error("The public export contains a private content path.");
}

// Next.js may retain Windows path separators when exporting RSC prefetch segments.
// The browser requests flat, dot-separated segment filenames on static hosts.
for(const entry of files) {
  if(!entry.isFile()||!entry.name.endsWith(".txt")) continue;
  const filename=resolve(entry.parentPath,entry.name);
  const parts=relative(output,filename).split(sep);
  const segment=parts.findIndex(part=>part.startsWith("__next."));
  if(segment<0||segment===parts.length-1) continue;
  const flattened=resolve(output,...parts.slice(0,segment),parts.slice(segment).join("."));
  await rename(filename,flattened);
}
await Promise.all(["fr/index.html","en/index.html","icon.svg"].map(file=>access(resolve(output,file))));
for(const page of pages) {
  for(const locale of ["fr","en"]) {
    const filename=resolve(output,locale,"courses",page.id,"index.html");
    const html=await readFile(filename,"utf8");
    if(!html.includes(`lang="${locale}" data-testid="full-lesson-content"`)) {
      throw new Error(`The complete lesson is missing from the public export: ${locale}/${page.id}`);
    }
  }
}

await writeFile(resolve(output,"index.html"),`<!doctype html>
<html lang="fr">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="refresh" content="0; url=fr/"><title>Intuitive AI</title></head>
<body><main><h1>Comprendre l'intelligence artificielle</h1><p><a href="fr/">Continuer en français</a> · <a href="en/">Continue in English</a></p></main></body>
</html>
`);
await writeFile(resolve(output,".nojekyll"),"");
console.log(`GitHub Pages export verified: ${pages.length*2} complete bilingual content pages.`);
