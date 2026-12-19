"use client";
import { useState } from "react";
import { format, tr } from "@/lib/locale";
import type { Locale } from "@/lib/types";
import { NumberGrid, Options, Playback, Range, usePlayer } from "./figure-ui";
import { sentence } from "./attention-projections";

export function Perplexity({locale}:{locale:Locale}) {
  const t=(fr:string,en:string)=>tr(locale,fr,en);
  const base=[.2,.04,.1,.5,.6,.25];
  const [preset,setPreset]=useState(0);
  const probabilities=preset===0?base:preset===1?base.map((p,i)=>i===1?.005:p):base.map(()=>.2);
  const [custom,setCustom]=useState<number[]|null>(null);
  const p=custom??probabilities;
  const losses=p.map((n)=>-Math.log(n));
  const average=losses.reduce((a,b)=>a+b,0)/p.length;
  const player=usePlayer(3);
  return <>
    <Options label={t("Probabilités prédéfinies","Probability presets")} options={[t("Valeurs initiales","Starting values"),t("Un token inattendu","One surprising token"),t("Probabilités identiques","Equal probabilities")]} selected={custom?-1:preset} onChange={(i)=>{setPreset(i);setCustom(null);}}/>
    <div className="sliders">{p.map((value,i)=><Range key={i} locale={locale} min={.005} max={1} step={.005} value={value} label={sentence[i]} onChange={(n)=>setCustom(p.map((entry,j)=>j===i?n:entry))}/>)}</div>
    <Options label={t("Calcul","Calculation")} options={[t("Perte par token","Token loss"),t("Moyenne","Average"),t("Exponentielle","Exponentiate")]} selected={player.step} onChange={player.select}/>
    <div className="matrix-grid">
      {player.step===0&&<NumberGrid label={t("Pertes en nats","Losses in nats")} values={p.map((value,i)=>[value,losses[i]])} rowLabels={sentence} columnLabels={["p","−ln p"]} locale={locale}/>}
      {player.step===1&&<p className="lab-note" role="status">({losses.map((v)=>format(locale,v,2)).join(" + ")}) / {p.length} = {format(locale,average,3)}</p>}
      {player.step===2&&<div className="metrics"><div><small>{t("Perplexité","Perplexity")}</small><strong>{format(locale,Math.exp(average),3)}</strong></div><div><small>{t("Moyenne des inverses","Average of reciprocals")}</small><strong>{format(locale,p.reduce((sum,n)=>sum+1/n,0)/p.length,3)}</strong></div></div>}
    </div>
    <Playback player={player} count={3} locale={locale}/>
  </>;
}

export function GradientClip({locale}:{locale:Locale}) {
  const t=(fr:string,en:string)=>tr(locale,fr,en);
  const player=usePlayer(4);
  const [threshold,setThreshold]=useState(1);
  const scale=Math.min(1,threshold/5);
  const px=55+3*46;
  const py=237-4*46;
  const stages=[t("Gradient","Gradient"),t("Norme","Norm"),t("Facteur","Scale"),t("Écrêtage","Clip")];
  const notes=[
    t("Le gradient initial a deux composantes, 3 et 4.","The original gradient has two components, 3 and 4."),
    t("Sa norme euclidienne vaut √(3² + 4²) = 5.","Its Euclidean norm is √(3² + 4²) = 5."),
    t("Le facteur vaut le minimum de 1 et du seuil divisé par la norme.","The scaling factor is the minimum of 1 and threshold divided by norm.")+" "+format(locale,scale,2),
    t("On conserve la direction, avec les coordonnées ","Scale along the same direction to coordinates ")+"("+format(locale,scale*3,2)+" · "+format(locale,scale*4,2)+").",
  ];
  return <>
    <Options label={t("Calcul","Calculation")} options={stages} selected={player.step} onChange={player.select}/>
    <Range label={t("Seuil de norme","Norm threshold")} min={.5} max={6} step={.5} value={threshold} onChange={setThreshold} locale={locale}/>
    <div className="viz-panel"><svg viewBox="0 0 300 270" role="img" aria-label={t("Gradient et vecteur écrêté","Original and clipped gradient")}>
      <path d="M55 25V237H267" stroke="var(--quiet)" fill="none"/>
      <path d={`M55 237L${px} ${py}`} stroke="var(--viz-purple)" strokeWidth="3"/>
      <circle cx={px} cy={py} r="5" fill="var(--viz-purple)"/>
      <text x={px+8} y={py-8}>(3, 4)</text>
      {player.step===3&&<><path d={`M55 237L${55+3*46*scale} ${237-4*46*scale}`} stroke="var(--accent)" strokeWidth="4"/><circle cx={55+3*46*scale} cy={237-4*46*scale} r="5" fill="var(--accent)"/></>}
    </svg></div>
    <p className="lab-note">{notes[player.step]}</p>
    <Playback player={player} count={4} locale={locale}/>
  </>;
}

export function BreakEven({locale}:{locale:Locale}) {
  const t=(fr:string,en:string)=>tr(locale,fr,en);
  const presets=[0,40,80,90,120,160];
  const [q,setQ]=useState(0);
  const player=usePlayer(presets.length);
  const requests=q===-1?presets[player.step]:q;
  const a=1+requests,b=10+.9*requests;
  const difference=Math.abs(a-b);
  return <>
    <Options label={t("Volume de requêtes","Query volume")} options={presets.map((n)=>n+" T/c")} selected={presets.indexOf(requests)} onChange={(i)=>{player.select(i);setQ(-1);}}/>
    <Range label={t("Requêtes servies (T/c)","Queries served (T/c)")} min={0} max={160} step={1} value={requests} onChange={(n)=>{player.select(Math.max(0,presets.findIndex((p)=>p>=n)));setQ(n);}} locale={locale}/>
    <div className="matrix-grid"><NumberGrid label={t("Calcul total (T)","Total compute (T)")} values={[[1,requests,a],[10,.9*requests,b]]}
      rowLabels={["A","B"]} columnLabels={[t("Entraîner","Train"),t("Servir","Serve"),"Total"]} locale={locale} row={difference<1e-9?-1:a<b?0:1}/>
    </div>
    <p className="lab-note">{difference<1e-9?t("Les deux options coûtent autant.","Both options cost the same."):(a<b?"A":"B")+" · "+t("Économie de calcul","Compute saved")+" "+format(locale,difference,1)+" T"}</p>
    <Playback player={{...player,select(i){setQ(-1);player.select(i);},toggle(){setQ(-1);player.toggle();}}} count={presets.length} locale={locale}/>
  </>;
}

export function HashProbability({locale}:{locale:Locale}) {
  const t=(fr:string,en:string)=>tr(locale,fr,en);
  const [similarity,setSimilarity]=useState(.75);
  const presets=[.5,.7,.75,.8,.9];
  const params=[[14,8],[450,20]];
  const probability=(s:number,b:number,r:number)=>1-(1-s**r)**b;
  const x=(s:number)=>45+325*s,y=(p:number)=>176-143*p;
  return <>
    <Options label={t("Similarités d’exemple","Similarity samples")} options={presets.map((n)=>format(locale,n,2))} selected={presets.indexOf(similarity)} onChange={(i)=>setSimilarity(presets[i])}/>
    <Range label={t("Similarité de Jaccard","Jaccard similarity")} min={0} max={1} step={.01} value={similarity} onChange={setSimilarity} locale={locale}/>
    <div className="viz-panel"><svg viewBox="0 0 410 210" role="img" aria-label={t("Probabilité de détection d’un doublon","Probability of flagging a duplicate")}>
      <path d="M45 33V176H370" stroke="var(--quiet)" fill="none"/>
      {params.map(([b,r],i)=><g key={b} fill="none" stroke={i===0?"var(--accent)":"var(--viz-purple)"} strokeWidth="2">
        <polyline points={Array.from({length:101},(_,i)=>x(i/100)+","+y(probability(i/100,b,r))).join(" ")}/>
        <circle cx={x(similarity)} cy={y(probability(similarity,b,r))} r="4" fill="var(--surface)"/>
      </g>)}
      <line x1={x(similarity)} x2={x(similarity)} y1="33" y2="176" stroke="var(--quiet)" strokeDasharray="4 4"/>
      <text x="45" y="195">0</text><text x="365" y="195">1</text><text x="18" y="40">1</text>
    </svg></div>
    <div className="metrics">{params.map(([b,r])=><div key={b}><small>{b} × {r} · {b*r} {t("hachages","hashes")}</small><strong>{format(locale,100*probability(similarity,b,r),1)} %</strong></div>)}</div>
  </>;
}

