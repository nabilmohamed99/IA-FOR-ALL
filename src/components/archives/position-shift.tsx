"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { format, tr } from "@/lib/locale";
import type { Locale } from "@/lib/types";
import { Options, Playback, Range, usePlayer } from "./figure-ui";

type Vector = readonly [number,number];
type Method = "sinusoidal" | "rope";

// The two content pairs read from the original diagrams, before applying position.
const pairs = [
  {query:[.9,.3],key:[.6,.6],frequency:1},
  {query:[.5,.7],key:[.8,.1],frequency:.1},
] as const;
const queryStart=8;
const keyStart=1;
const shiftSteps=[0,1,2,4,8];
const minShift=-1;
const maxShift=32;

function positionVector([x,y]:Vector,angle:number,method:Method):Vector {
  const sin=Math.sin(angle),cos=Math.cos(angle);
  return method==="rope"?[x*cos-y*sin,x*sin+y*cos]:[x+sin,y+cos];
}

function vectors(pair:(typeof pairs)[number],shift:number,method:Method) {
  return {
    query:positionVector(pair.query,(queryStart+shift)*pair.frequency,method),
    key:positionVector(pair.key,(keyStart+shift)*pair.frequency,method),
  };
}

function score(method:Method,shift:number) {
  return pairs.reduce((sum,pair)=>{
    const {query:[qx,qy],key:[kx,ky]}=vectors(pair,shift,method);
    return sum+qx*kx+qy*ky;
  },0);
}

const startScore={sinusoidal:score("sinusoidal",0),rope:score("rope",0)};
const scoreChange=(method:Method,shift:number)=>method==="rope"?0:score(method,shift)-startScore.sinusoidal;

function VectorDial({label,before,after,method}:{label:string;before:Vector[];after:Vector[];method:Method}) {
  const colors=["var(--accent)","var(--viz-purple)"];
  const center=85;
  const scale=method==="rope"?65:37;
  return <svg viewBox="0 0 170 174" role="img" aria-label={label}>
    <circle cx={center} cy={center} r={scale} fill="none" stroke="var(--border)"/>
    <path d="M8 85h154M85 8v154" stroke="var(--border)"/>
    {before.map(([x,y],i)=><line key={i} x1={center} y1={center} x2={center+scale*x} y2={center-scale*y} stroke={colors[i]} strokeDasharray="4 4" opacity=".55"/>)}
    {after.map(([x,y],i)=>{
      const cx=center+scale*x,cy=center-scale*y;
      return <g key={i}><line x1={center} y1={center} x2={cx} y2={cy} stroke={colors[i]} strokeWidth="2"/><circle cx={cx} cy={cy} r="4" fill={colors[i]}/></g>;
    })}
  </svg>;
}

function ComparisonChart({locale,shift}:{locale:Locale;shift:number}) {
  const t=(fr:string,en:string)=>tr(locale,fr,en);
  const x=(n:number)=>42+(n-minShift)/(maxShift-minShift)*397;
  const y=(value:number)=>80-value*10;
  const curve=Array.from({length:maxShift-minShift+1},(_,i)=>{
    const n=minShift+i;
    return `${x(n)},${y(scoreChange("sinusoidal",n))}`;
  }).join(" ");
  return <div className="viz-panel">
    <svg viewBox="0 0 465 169" role="img" aria-label={t("Comparaison de la variation des scores avec le décalage","Score changes as positions shift together")}>
      <text x="42" y="15">{t("Variation du score","Change in score")}</text>
      {[-5,0,5].map((value)=><g key={value}><path d={`M42 ${y(value)}H439`} stroke="var(--border)"/><text x="34" y={y(value)+4} textAnchor="end">{value}</text></g>)}
      <polyline points={curve} fill="none" stroke="var(--viz-purple)" strokeWidth="2"/>
      <path d="M42 80H439" stroke="var(--accent)" strokeWidth="2"/>
      <path d={`M${x(shift)} 28v108`} stroke="var(--quiet)" strokeDasharray="4 4"/>
      <circle cx={x(shift)} cy={y(scoreChange("sinusoidal",shift))} r="4" fill="var(--viz-purple)"/>
      <circle cx={x(shift)} cy="80" r="4" fill="var(--accent)"/>
      {[-1,8,16,24,32].map((n)=><text key={n} x={x(n)} y="150" textAnchor="middle">{n}</text>)}
      <text x="240" y="166" textAnchor="middle">{t("Décalage des deux positions","Shift added to both positions")}</text>
    </svg>
    <p className="lab-note"><span style={{color:"var(--viz-purple)"}}>{t("Addition sinusoïdale","Sinusoidal addition")}</span> · <span style={{color:"var(--accent)"}}>RoPE</span></p>
  </div>;
}

export function PositionShift({locale,method}:{locale:Locale;method:Method}) {
  const t=(fr:string,en:string)=>tr(locale,fr,en);
  const player=usePlayer(shiftSteps.length);
  const [manualShift,setManualShift]=useState<number|null>(null);
  const [selectedPair,setSelectedPair]=useState(0);
  const shift=manualShift??shiftSteps[player.step];
  const pair=pairs[selectedPair];
  const {query,key}=vectors(pair,shift,method);
  const selectShift=(value:number)=>{
    player.select(0);
    setManualShift(value);
  };
  const playback={...player,
    select(index:number) {setManualShift(null);player.select(index);},
    toggle() {setManualShift(null);player.toggle();},
  };
  const number=(value:number)=>format(locale,value,3);
  return <>
    <Range label={t("Décalage des deux positions","Shift both positions")} min={minShift} max={maxShift} step={1} value={shift} onChange={selectShift} locale={locale}/>
    <div className="lab-actions">
      <Button onClick={()=>selectShift(shift-1)} disabled={shift<=minShift}>−1</Button>
      <Button onClick={()=>selectShift(shift+1)} disabled={shift>=maxShift}>+1</Button>
      <Button onClick={()=>playback.select(0)}>{t("Réinitialiser","Reset")}</Button>
    </div>
    <p className="lab-note"><span style={{color:"var(--accent)"}}>{t("Requête","Query")} m = {queryStart+shift}</span> · <span style={{color:"var(--viz-purple)"}}>{t("Clé","Key")} n = {keyStart+shift}</span> · n − m = {keyStart-queryStart}</p>
    <Options label={t("Paires de coordonnées","Coordinate pairs")} options={pairs.map(({frequency},i)=>`${t("Paire","Pair")} ${i} · θ = ${number(frequency)}`)} selected={selectedPair} onChange={setSelectedPair}/>
    <div className="matrix-grid">
      <div className="viz-panel"><VectorDial label={t("Requête et clé avant et après application de la position","Query and key before and after applying position")} before={[pair.query,pair.key]} after={[query,key]} method={method}/></div>
      <div>
        <p>{t("Score des deux paires","Score across both pairs")} <strong data-testid="position-score">{number(score(method,shift))}</strong></p>
        <p>{t("Variation après décalage","Change after shifting")} <strong>{number(scoreChange(method,shift))}</strong></p>
      </div>
    </div>
    {method==="rope"&&<ComparisonChart locale={locale} shift={shift}/>}
    <Playback player={playback} count={shiftSteps.length} locale={locale}/>
  </>;
}
