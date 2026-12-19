"use client";
import { useState } from "react";
import { tr } from "@/lib/locale";
import type { Locale } from "@/lib/types";

const alphabet = new TextEncoder();
const display = new TextDecoder("utf-8",{fatal:true,ignoreBOM:true});
const merges = [
  [105,110],[116,104],[257,101],[111,110],[259,32],[32,258],
  [108,101],[32,262],[99,97],[264,102],[195,169],[265,266],
] as const;
const bytesById: number[][]=Array.from({length:256},(_,i)=>[i]);
for(const [left,right] of merges) bytesById.push([...bytesById[left],...bytesById[right]]);

function segment(text:string,bpe:boolean) {
  let units=Array.from(alphabet.encode(text));
  if(!bpe) return units;
  for(let rank=0;rank<merges.length;rank++) {
    const [left,right]=merges[rank];
    const next:number[]=[];
    for(let i=0;i<units.length;i++) {
      if(units[i]===left && units[i+1]===right) {next.push(256+rank);i++;}
      else next.push(units[i]);
    }
    units=next;
  }
  return units;
}
function label(bytes:number[]) {
  try { return display.decode(Uint8Array.from(bytes)).replaceAll(" ","␣").replaceAll("\n","↵").replaceAll("\t","⇥"); }
  catch { return bytes.map((byte)=>"0x"+byte.toString(16).padStart(2,"0").toUpperCase()).join(" "); }
}

export function Tokens({locale}:{locale:Locale}) {
  const [text,setText]=useState(tr(locale,"Le café est prêt.","In the café."));
  const [bpe,setBpe]=useState(true);
  const t=(fr:string,en:string)=>tr(locale,fr,en);
  const tokens=segment(text,bpe);
  const reconstructed=new TextDecoder("utf-8",{ignoreBOM:true}).decode(Uint8Array.from(tokens.flatMap((id)=>bytesById[id])));
  return <div className="lab-body">
    <label className="field-label">{t("Texte à encoder","Text to encode")}<textarea rows={2} value={text} maxLength={160} onChange={(event)=>setText(event.target.value)}/></label>
    <fieldset className="segmented"><legend className="sr-only">{t("Encodeur","Encoder")}</legend>
      <label><input name="tokenizer" type="radio" checked={bpe} onChange={()=>setBpe(true)}/><span>{t("BPE pédagogique","Teaching BPE")}</span></label>
      <label><input name="tokenizer" type="radio" checked={!bpe} onChange={()=>setBpe(false)}/><span>{t("Octets UTF‑8","UTF‑8 bytes")}</span></label>
    </fieldset>
    <div className="lab-label"><strong>{tokens.length}</strong> {t(tokens.length===1?"token":"tokens",tokens.length===1?"token":"tokens")}</div>
    <ol className="token-list" aria-label={t("Tokens et identifiants","Tokens and IDs")}>{tokens.map((id,index)=><li key={index} className={`token token-${index%5}`} title={bytesById[id].join(" ")}><strong>{label(bytesById[id])}</strong><small>{id}</small></li>)}</ol>
    {tokens.length ? <p className="lab-note" data-testid="decoded"><b>{t("Décodage","Decoded")}</b> <span className="decoded-text">{reconstructed}</span></p> : <p className="lab-note">{t("Saisissez du texte pour commencer.","Enter text to begin.")}</p>}
    {bpe&&<details className="lab-details"><summary>{t("Règles de fusion et identifiants","Merge rules and IDs")}</summary><ol>{merges.map(([a,b],i)=><li key={i}><code>{label(bytesById[a])} + {label(bytesById[b])}</code> → <code>{label(bytesById[i+256])}</code> ({i+256})</li>)}</ol></details>}
  </div>;
}

