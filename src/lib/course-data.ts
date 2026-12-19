import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { createHash } from "node:crypto";
import { cache } from "react";
import type { ArchivePage, Locale } from "./types";
import type { AttentionExample } from "@/components/archives/attention-math";

export type ArchiveFigureState = {
  id:string;
  captured:boolean;
  graphics?:string[];
  lines?:string[];
  controls?:string[];
  language?:Locale;
  video?:{id:string;title:string;poster?:string};
};

type FrenchArchive = ArchivePage & {sourceDigest:string;translation:"machine"|"reviewed"};
type CourseManifest = {pages:Pick<ArchivePage,"id"|"title"|"kind">[]};
const archiveId=/^[a-z0-9-]+\/[a-z0-9-]+\/[a-z0-9-]+$/;
const digest=(bytes:Buffer)=>createHash("sha256").update(bytes).digest("hex");
const mediaTypes: Record<string,string> = {png:"image/png",jpg:"image/jpeg",gif:"image/gif",avif:"image/avif",webp:"image/webp",svg:"image/svg+xml"};

export function createCourseReader(root:string) {
  async function readBytes(path:string) {
    try {
      return await readFile(resolve(root,path));
    } catch(error) {
      if((error as NodeJS.ErrnoException).code==="ENOENT") return null;
      throw error;
    }
  }
  async function readJson<T>(path:string):Promise<T|null> {
    const bytes=await readBytes(path);
    return bytes?JSON.parse(bytes.toString("utf8")):null;
  }

  const page=cache(async (id:string,locale:Locale)=>{
    if(!archiveId.test(id)) return null;
    const bytes=await readBytes(`pages/${id}.json`);
    if(!bytes) return null;
    if(locale==="fr") {
      const translated=await readJson<FrenchArchive>(`translations/fr/${id}.json`);
      if(translated?.sourceDigest===digest(bytes)) {
        return {page:translated as ArchivePage,language:"fr" as const,translation:translated.translation};
      }
    }
    return {page:JSON.parse(bytes.toString("utf8")) as ArchivePage,language:"en" as const,translation:null};
  });

  async function figures(id:string,locale:Locale) {
    if(!archiveId.test(id)) return null;
    const bytes=await readBytes(`figures/${id}.json`);
    if(!bytes) return null;
    if(locale==="fr") {
      const translated=await readJson<{sourceDigest:string;figures:ArchiveFigureState[]}>(`figures/fr/${id}.json`);
      if(translated?.sourceDigest===digest(bytes)) return translated.figures;
    }
    return JSON.parse(bytes.toString("utf8")) as ArchiveFigureState[];
  }

  const lessonTitles=cache(async(locale:Locale):Promise<Record<string,string>|null>=>{
    if(locale==="fr") {
      const index=await readJson<Record<string,{title:string}>>("translations/fr/index.json");
      return index?Object.fromEntries(Object.entries(index).map(([id,entry])=>[id,entry.title])):null;
    }
    const manifest=await readJson<CourseManifest>("manifest.json");
    return manifest?Object.fromEntries(manifest.pages.filter(entry=>entry.kind==="lesson").map(entry=>[entry.id,entry.title])):null;
  });

  async function media(name:string) {
    const match=/^([a-f0-9]{64})\.(png|jpg|gif|avif|webp|svg)$/.exec(name);
    if(!match) return null;
    const bytes=await readBytes(`media/${name}`);
    return bytes?{bytes,type:mediaTypes[match[2]]}:null;
  }

  return {page,figures,lessonTitles,media,attentionExample:()=>readJson<AttentionExample>("figures/attention-example.json")};
}

export const publishedCourse=createCourseReader(resolve(process.cwd(),"course-data"));
