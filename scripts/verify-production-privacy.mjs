import { readdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";

const dist=resolve(".next");
const privatePath=/(?:^|[/\\])(?:\.private|\.next-private)(?:$|[/\\])/;
const traces=(await readdir(dist,{recursive:true})).filter((name)=>name.endsWith(".nft.json"));
if (!traces.length) throw new Error("Production file traces were not generated.");
for (const trace of traces) {
  const manifest=JSON.parse(await readFile(resolve(dist,trace),"utf8"));
  if (manifest.files.some((file)=>privatePath.test(file))) {
    throw new Error("A production trace includes a private archive: "+trace);
  }
}
console.log("Verified "+traces.length+" production traces: private archives excluded.");
