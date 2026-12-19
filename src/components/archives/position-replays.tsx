"use client";
import { useState } from "react";
import { format, tr } from "@/lib/locale";
import type { Locale } from "@/lib/types";
import { NumberGrid, Options, Playback, Range, usePlayer } from "./figure-ui";

const words=["The","cat","sat","on","the","mat"];
const bits=(n:number)=>Array.from({length:5},(_,i)=>(n>>i)&1);

export function BinaryPosition({locale}:{locale:Locale}) {
  const player=usePlayer(31,7);
  const i=player.step;
  const first=bits(i), second=bits(i+1);
  const diff=first.filter((bit,j)=>bit!==second[j]).length;
  return <>
    <Range label={tr(locale,"Position de départ","Starting position")} locale={locale} min={0} max={30} step={1} value={i} onChange={player.select}/>
    <div className="matrix-grid"><NumberGrid label={tr(locale,"Codes sur cinq bits","Five-bit codes")} values={[first,second]} locale={locale} rowLabels={[String(i),String(i+1)]} columnLabels={["2⁰","2¹","2²","2³","2⁴"]}/></div>
    <p className="lab-note">{diff} {tr(locale,"bit(s) changent. Distance euclidienne","bit(s) change. Euclidean distance")} √{diff} ≈ {format(locale,Math.sqrt(diff),2)}.</p>
    <Playback player={player} count={31} locale={locale}/>
  </>;
}

export function ScaledPosition({locale}:{locale:Locale}) {
  const player=usePlayer(4,2);
  const count=player.step+3;
  const vector=(n:number)=>Array.from({length:n},(_,p)=>p/(n-1));
  return <>
    <Range label={tr(locale,"Nombre de tokens dans la deuxième phrase","Tokens in the second phrase")} locale={locale} min={3} max={6} step={1} value={count} onChange={(n)=>player.select(n-3)}/>
    <div className="matrix-grid">
      <NumberGrid label={tr(locale,"Trois tokens","Three tokens")} values={[vector(3)]} columnLabels={words.slice(0,3)} locale={locale} column={1}/>
      <NumberGrid label={tr(locale,"Deuxième phrase","Second phrase")} values={[vector(count)]} columnLabels={words.slice(0,count)} locale={locale} column={1}/>
    </div>
    <p className="lab-note">cat · 1 / (3 − 1) = {format(locale,.5)} · 1 / ({count} − 1) = {format(locale,1/(count-1),2)}.</p>
    <Playback player={player} count={4} locale={locale}/>
  </>;
}

export function PositionCircle({locale}:{locale:Locale}) {
  const player=usePlayer(17);
  const theta=player.step*Math.PI/8;
  const x=135+68*Math.sin(theta);
  const y=97-68*Math.cos(theta);
  return <>
    <Range label={tr(locale,"Angle (pas de π/8)","Angle (π/8 steps)")} locale={locale} min={0} max={16} step={1} value={player.step} onChange={player.select}/>
    <Options label={tr(locale,"Comparer les angles","Compare angles")} options={["0","π / 2","π","3π / 2","2π"]} selected={player.step%4===0?player.step/4:-1} onChange={(i)=>player.select(i*4)}/>
    <div className="viz-panel"><svg viewBox="0 0 275 200" role="img" aria-label={tr(locale,"Projections sinus et cosinus","Sine and cosine projections")}>
      <circle cx="135" cy="97" r="68" fill="none" stroke="var(--border)"/>
      <path d="M49 97h172M135 11v172" stroke="var(--quiet)"/>
      <path d={`M135 97L${x} ${y}`} stroke="var(--accent)" strokeWidth="2"/>
      <path d={`M${x} 97v${y-97}H135`} stroke="var(--viz-purple)" strokeDasharray="3 4" fill="none"/>
      <circle cx={x} cy={y} r="5" fill="var(--accent)"/><text x="223" y="101">sin</text><text x="146" y="20">cos</text>
    </svg></div>
    <p className="lab-note">sin θ = {format(locale,Math.sin(theta),3)} · cos θ = {format(locale,Math.cos(theta),3)}.</p>
    <Playback player={player} count={17} locale={locale}/>
  </>;
}

export function PositionPairs({locale,heatmap=false}:{locale:Locale;heatmap?:boolean}) {
  const player=usePlayer(200,1);
  const [offset,setOffset]=useState(0);
  const p=player.step;
  const period=(i:number)=>2*Math.PI*10000**(i/256);
  const theta=(position:number,i:number)=>position*2*Math.PI/period(i);
  const coords=(position:number,i:number)=>[Math.sin(theta(position,i)),Math.cos(theta(position,i))];
  const pairs=[0,1,50,128,255];
  return <>
    <Range label={tr(locale,"Position p","Position p")} locale={locale} min={0} max={199} step={1} value={p} onChange={player.select}/>
    {!heatmap&&<Options label={tr(locale,"Décalage k","Offset k")} options={["0","1","2","5"]} selected={[0,1,2,5].indexOf(offset)} onChange={(i)=>setOffset([0,1,2,5][i])}/>}
    <div className="viz-panel">
      {heatmap ? <svg viewBox="0 0 530 150" role="img" aria-label={tr(locale,"Les 512 coordonnées de la position","All 512 coordinates at the selected position")}>
        {Array.from({length:512},(_,j)=>{
          const value=coords(p,Math.floor(j/2))[j%2];
          return <rect key={j} x={8+j} y="48" width="1" height="54" fill={value>=0?"var(--accent)":"var(--viz-purple)"} opacity={.12+Math.abs(value)*.88}/>;
        })}
        {[0,128,256,384,511].map((j)=><text key={j} x={8+j} y="121" textAnchor={j===0?"start":j===511?"end":"middle"}>{j}</text>)}
        <text x="10" y="32">p = {p}</text>
      </svg> : <svg viewBox="0 0 500 150" role="img" aria-label={tr(locale,"Cadrans de cinq paires","Dials for five pairs")}>
        {pairs.map((i,j)=>{
          const x=52+j*99;
          const [a,b]=coords(p,i),[c,d]=coords(p+offset,i);
          return <g key={i}><circle cx={x} cy="62" r="30" fill="none" stroke="var(--border)"/>
            <path d={`M${x} 62L${x+a*27} ${62-b*27}`} stroke="var(--accent)" strokeWidth="2"/>
            {offset>0&&<path d={`M${x} 62L${x+c*27} ${62-d*27}`} stroke="var(--viz-purple)" strokeWidth="2"/>}
            <text textAnchor="middle" x={x} y="110">i = {i}</text>
            <text textAnchor="middle" x={x} y="130">{format(locale,period(i),i<100?2:0)}</text></g>;
        })}
      </svg>}
    </div>
    <div className="matrix-grid"><NumberGrid label={tr(locale,"Coordonnées de p","Coordinates at p")} values={pairs.map((i)=>coords(p,i))} locale={locale} rowLabels={pairs.map(String)} columnLabels={["sin","cos"]}/></div>
    <Playback player={player} count={200} locale={locale}/>
  </>;
}

