"use client";
import { useState } from "react";
import { format, tr } from "@/lib/locale";
import type { Locale } from "@/lib/types";
import { NumberGrid, Options, Playback, Range, usePlayer } from "./figure-ui";

export function CharacterCodes({locale}:{locale:Locale}) {
  const t=(fr:string,en:string)=>tr(locale,fr,en);
  const [text,setText]=useState("The cat");
  const characters=Array.from(text);
  const player=usePlayer(Math.max(characters.length,1));
  const encoder=new TextEncoder();
  return <>
    <label className="field-label">{t("Texte","Text")}<textarea maxLength={32} rows={2} value={text} onChange={(e)=>{setText(e.target.value);player.select(0);}}/></label>
    <div className="token-list" aria-label={t("Caractères et leurs octets UTF-8","Characters and their UTF-8 bytes")}>
      {characters.map((character,i)=><button type="button" aria-pressed={player.step===i} className="token" key={i} onClick={()=>player.select(i)}>
        <strong>{character===" "?"␠":character==="\n"?"↵":character}</strong><small>{[...encoder.encode(character)].join(" · ")}</small>
      </button>)}
    </div>
    <p className="lab-note">{t("Pour les caractères ASCII, UTF-8 utilise un seul octet de même valeur. Essayez un espace ou une lettre accentuée.","ASCII characters use one UTF-8 byte with the same value. Try a space or an accented letter.")}</p>
    {!!characters.length&&<Playback player={player} count={characters.length} locale={locale}/>}
  </>;
}

export function WordSplit({locale}:{locale:Locale}) {
  const t=(fr:string,en:string)=>tr(locale,fr,en);
  const [text,setText]=useState("The cat sat on the mat.");
  const player=usePlayer(3);
  const stages=[t("Entrée","Input"),t("Découper aux espaces","Split on whitespace"),t("Séparer la ponctuation","Separate punctuation")];
  const groups=[[text],text.trim().split(/\s+/).filter(Boolean),text.match(/[\p{L}\p{M}\p{N}]+|[^\s]/gu)??[]];
  return <>
    <label className="field-label">{t("Phrase","Sentence")}<textarea maxLength={90} rows={2} value={text} onChange={(e)=>setText(e.target.value)}/></label>
    <Options label={t("Étape du découpage","Splitting stage")} options={stages} selected={player.step} onChange={player.select}/>
    <ol className="token-list">{groups[player.step].filter(Boolean).map((token,i)=><li className="token" key={i}>{token}</li>)}</ol>
    <p className="lab-note">{t("Après le premier découpage, « mat. » reste un bloc. La dernière étape sépare le point.","After the first split “mat.” remains one unit. The final step separates the period.")}</p>
    <Playback player={player} count={3} locale={locale}/>
  </>;
}

export function OneHot({locale}:{locale:Locale}) {
  const t=(fr:string,en:string)=>tr(locale,fr,en);
  const vocabulary=["The","cat","is","playing","."];
  const player=usePlayer(vocabulary.length);
  const values=vocabulary.map((_,row)=>vocabulary.map((_,col)=>Number(row===col)));
  return <>
    <Options label={t("Token sélectionné","Selected token")} options={vocabulary} selected={player.step} onChange={player.select}/>
    <div className="matrix-grid"><NumberGrid label={t("Un 1 par token","One 1 per token")} values={values} rowLabels={vocabulary} columnLabels={vocabulary.map((_,i)=>String(i))} locale={locale} row={player.step} column={player.step}/></div>
    <p className="lab-note">{vocabulary[player.step]} · ID {player.step} · [{values[player.step].join(", ")}]</p>
    <Playback player={player} count={vocabulary.length} locale={locale}/>
  </>;
}

function gaussianCdf(x:number) {
  const z=Math.abs(x)/Math.SQRT2;
  const s=1/(1+.3275911*z);
  const erf=1-((((1.061405429*s-1.453152027)*s+1.421413741)*s-.284496736)*s+.254829592)*s*Math.exp(-z*z);
  return .5*(1+Math.sign(x)*erf);
}

export function Activations({locale,includeSilu}:{locale:Locale;includeSilu:boolean}) {
  const t=(fr:string,en:string)=>tr(locale,fr,en);
  const [input,setInput]=useState(includeSilu?-4:-2);
  const [zoom,setZoom]=useState(false);
  const [showCdf,setShowCdf]=useState(false);
  const range=zoom?1.5:4;
  const funcs=[
    {label:"ReLU",color:"var(--accent)",f:(x:number)=>Math.max(x,0)},
    {label:"GELU",color:"var(--viz-purple)",f:(x:number)=>x*gaussianCdf(x)},
    ...(includeSilu?[{label:"SiLU",color:"var(--viz-amber)",f:(x:number)=>x/(1+Math.exp(-x))}]:[]),
    ...(showCdf?[{label:"Φ(x)",color:"var(--viz-blue)",f:gaussianCdf}]:[]),
  ];
  const x=(n:number)=>218+(n/range)*171;
  const y=(n:number)=>167-n*(128/range);
  const shown=Math.max(-range,Math.min(range,input));
  const presets=[-4,-1.28,-.75,0,1,3];
  return <>
    {includeSilu?<Options label={t("Entrées d’exemple","Sample inputs")} options={presets.map((n)=>"x = "+format(locale,n,2))} selected={presets.indexOf(input)} onChange={(i)=>setInput(presets[i])}/>:
      <div className="lab-actions"><Options label={t("Échelle","Scale")} options={[t("Courbe entière","Whole curve"),t("Autour de zéro","Near zero")]} selected={zoom?1:0} onChange={(i)=>setZoom(i===1)}/>
        <label className="toggle-check"><input type="checkbox" checked={showCdf} onChange={(e)=>setShowCdf(e.target.checked)}/>Φ(x)</label></div>}
    <Range label={t("Entrée x","Input x")} min={-range} max={range} step={.01} value={shown} locale={locale} onChange={setInput}/>
    <div className="viz-panel"><svg viewBox="0 0 437 211" role="img" aria-label={t("Courbes des activations","Activation curves")}>
      <path d={`M36 ${y(0)}h365M218 196V20`} stroke="var(--quiet)" fill="none"/>
      {funcs.map(({label,color,f})=><g key={label} stroke={color} strokeWidth="2" fill="none">
        <polyline points={Array.from({length:161},(_,i)=>-range+i*range/80).map((z)=>x(z)+","+y(f(z))).join(" ")}/>
        <circle cx={x(shown)} cy={y(f(shown))} r="4" fill="var(--surface)"/>
      </g>)}
      <line x1={x(shown)} x2={x(shown)} y1="28" y2="194" stroke="var(--quiet)" strokeDasharray="4 4"/>
    </svg></div>
    <div className="metrics">{funcs.map(({label,color,f})=><div key={label}><small style={{color}}>{label}</small><strong>{format(locale,f(shown),4)}</strong></div>)}</div>
    {!includeSilu&&<p className="lab-note">{t("Approximation tanh de GELU utilisée dans GPT-2","GPT-2’s tanh approximation to GELU")} · {format(locale,.5*shown*(1+Math.tanh(Math.sqrt(2/Math.PI)*(shown+.044715*shown**3))),4)}.</p>}
  </>;
}

