"use client";
import { useState } from "react";
import { format, tr } from "@/lib/locale";
import type { Locale } from "@/lib/types";
import { multiply, softmax, worked, type AttentionExample } from "./attention-math";
import { Options, Playback, Range, usePlayer } from "./figure-ui";
import { sentence } from "./attention-projections";

export function Mask({locale}:{locale:Locale}) {
  const t=(fr:string,en:string)=>tr(locale,fr,en);
  const [length,setLength]=useState(6);
  const [causal,setCausal]=useState(true);
  const player=usePlayer(length,2);
  const tokens=sentence.slice(0,length);
  const row=player.step;
  const valid=causal ? (length*(length+1))/2 : length*length;
  return <>
    <div className="sliders">
      <Range label={t("Nombre de tokens","Token count")} locale={locale} min={1} max={6} step={1} value={length} onChange={(len)=>{setLength(len);player.select(Math.min(row,len-1));}}/>
      <Options label={t("Masque","Mask")} options={[t("Causal","Causal"),t("Désactivé","Off")]} selected={causal?0:1} onChange={(i)=>setCausal(i===0)}/>
    </div>
    <div className="matrix archive-matrix"><table><caption>{t("Positions visibles par requête","Positions visible to each query")}</caption>
      <thead><tr><td/>{tokens.map((token,i)=><th key={i} scope="col">{token}</th>)}</tr></thead>
      <tbody>{tokens.map((token,i)=><tr key={i} className={i===row?"matrix-active":undefined}>
        <th scope="row"><button type="button" aria-pressed={i===row} onClick={()=>player.select(i)}>{token}</button></th>
        {tokens.map((key,j)=><td key={j} className={causal&&j>i?"masked-cell":"allowed-cell"} title={causal&&j>i?t("Masqué : poids nul","Masked: zero weight"):t("Autorisé","Allowed")} aria-label={key+" "+(causal&&j>i?t("masqué","masked"):t("autorisé","allowed"))}>{causal&&j>i?"−∞":"✓"}</td>)}
      </tr>)}</tbody>
    </table></div>
    <p className="lab-note">{tokens[row]} · {t("lit","can read")} {tokens.slice(0,causal?row+1:length).join(", ")}. {valid}/{length*length} {t("paires autorisées.","allowed pairs.")}</p>
    <Playback player={player} count={length} locale={locale}/>
  </>;
}

export function Blend({locale,example}:{locale:Locale;example:AttentionExample}) {
  const t=(fr:string,en:string)=>tr(locale,fr,en);
  const {scaled,value}=worked(example);
  const presets=[scaled[2],[-1,2,0],[0,0,0]];
  const [scores,setScores]=useState(presets[0]);
  const [factor,setFactor]=useState(1);
  const weights=softmax(scores.map((score)=>score*factor));
  const [blend]=multiply([weights],value);
  const x=(n:number)=>55+n*640;
  const y=(n:number)=>195-(n-.25)*700;
  const labels=sentence.slice(0,3);

  return <>
    <Options label={t("Scores prédéfinis","Score presets")} options={[t("Exemple de la leçon","Worked example"),"−1, 2, 0",t("Scores identiques","Equal scores")]}
      selected={factor!==1?-1:presets.findIndex((row)=>row.every((value,i)=>value===scores[i]))}
      onChange={(i)=>{setScores(presets[i]);setFactor(1);}}/>
    <div className="sliders">{scores.map((v,i)=><Range key={i} label={t("Score pour ","Score for ")+labels[i]} min={-3} max={3} step={.01} value={v} locale={locale} onChange={(n)=>setScores(scores.map((entry,j)=>j===i?n:entry))}/>)}
      <Range label={t("Multiplicateur","Multiplier")} min={1} max={10} step={.5} value={factor} onChange={setFactor} locale={locale}/>
    </div>
    <div className="viz-panel"><svg viewBox="0 0 390 226" role="img" aria-label={t("Triangle des vecteurs valeurs et résultat pondéré","Triangle of value vectors and their weighted result")}>
      {[.1,.2,.3,.4].map((n)=><g key={n}><line x1={x(n)} x2={x(n)} y1="42" y2="195" className="plot-grid"/><text x={x(n)} y="216" textAnchor="middle">{format(locale,n,1)}</text></g>)}
      {[.3,.4].map((n)=><g key={n}><line x1="92" x2="355" y1={y(n)} y2={y(n)} className="plot-grid"/><text x="46" y={y(n)+4}>{format(locale,n,1)}</text></g>)}
      <polygon points={value.map(([a,b])=>x(a)+","+y(b)).join(" ")} fill="var(--accent-soft)" stroke="var(--accent)"/>
      {value.map(([a,b],i)=><g key={i}><circle cx={x(a)} cy={y(b)} r="5" fill="var(--accent)"/><text x={x(a)+8} y={y(b)+(i===0?18:-8)}>v · {labels[i]}</text></g>)}
      <circle cx={x(blend[0])} cy={y(blend[1])} r="6" fill="var(--viz-purple)" stroke="var(--text)" className="blend-point"/>
    </svg></div>
    <div className="metrics">{weights.map((weight,i)=><div key={i}><small>{labels[i]}</small><strong>{format(locale,100*weight,1)} %</strong></div>)}
      <div><small>{t("Sortie pour sat","Output for sat")}</small><strong data-testid="archived-attention-blend">[{blend.map((n)=>format(locale,n,3)).join(" · ")}]</strong></div>
    </div>
    <p className="lab-note">{t("Le softmax transforme les scores en poids. La somme pondérée reste dans le triangle formé par les trois vecteurs V.","Softmax converts scores to weights. The weighted sum stays inside the triangle formed by the three V vectors.")}</p>
  </>;
}

