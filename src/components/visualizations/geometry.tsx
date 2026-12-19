"use client";
import { useState } from "react";
import { format, tr } from "@/lib/locale";
import type { Locale } from "@/lib/types";

type Vector=[number,number,number];
const colors=["var(--accent)","var(--viz-purple)","var(--viz-amber)","var(--viz-blue)"];
const base:Vector=[1,.5,.3];
const presets:Vector[]=[[.8,.7,.65],[.8,.7,-1],[-1,-.5,.1],[0,0,0]];
const labels=["u","v","w","z"];

export function Embeddings({locale}:{locale:Locale}) {
  const [which,setWhich]=useState(0);
  const [edited,setEdited]=useState<Vector[]>(presets);
  const v=edited[which];
  const dot=base.reduce((sum,value,index)=>sum+value*v[index],0);
  const norms=Math.hypot(...base)*Math.hypot(...v);
  const distance=Math.hypot(...base.map((value,index)=>value-v[index]));
  const t=(fr:string,en:string)=>tr(locale,fr,en);
  const point=(vec:Vector)=>[195+vec[0]*83,110-vec[1]*70];
  return <div className="lab-body">
    <div className="viz-panel">
      <svg viewBox="0 0 390 220" role="img" aria-label={t("Projection des vecteurs sur les axes x et y","Projection of vectors on the x and y axes")}>
        {[-2,-1,0,1,2].map((i)=><line key={i} x1={195+i*83} x2={195+i*83} y1="16" y2="197" className={i===0?"plot-axis":"plot-grid"}/>)}
        {[-1,0,1].map((i)=><line key={i} x1="27" x2="363" y1={110-i*70} y2={110-i*70} className={i===0?"plot-axis":"plot-grid"}/>)}
        <text x="365" y="103">x</text><text x="203" y="23">y</text>
        {[base,...edited].map((vec,i)=>{
          const [x,y]=point(vec);
          const color=i===0?"var(--text)":colors[i-1];
          const selected=i===0||i===which+1;
          return <g key={i} opacity={selected?1:.42}>
            <line x1="195" y1="110" x2={x} y2={y} stroke={color} strokeWidth={selected?2.5:1.2} strokeDasharray={selected?undefined:"3 4"}/>
            <circle cx={x} cy={y} r={selected?5:4} fill={color}/>
            <text x={x+8} y={y+(i===2?18:-9)} style={{fill:color}}>{i===0?"a":labels[i-1]}</text>
          </g>;
        })}
      </svg>
    </div>
    <div className="lab-controls"><label className="field-label">{t("Vecteur comparé à a","Vector compared with a")}<select value={which} onChange={(e)=>setWhich(Number(e.target.value))}>{labels.map((name,i)=><option value={i} key={name}>{name}</option>)}</select></label>
      <div className="metrics"><div><small>{t("Similarité cosinus","Cosine similarity")}</small><strong>{norms?format(locale,dot/norms,3):t("Indéfinie","Undefined")}</strong></div><div><small>{t("Distance euclidienne","Euclidean distance")}</small><strong>{format(locale,distance,3)}</strong></div></div>
    </div>
    <div className="sliders">{(["x","y","z"] as const).map((axis,i)=><label key={axis} className="range-field"><span>{labels[which]}.{axis}<output>{format(locale,v[i],1)}</output></span><input type="range" min="-1.5" max="1.5" step=".1" value={v[i]} onChange={(e)=>{
      const value=Number(e.target.value);
      setEdited((old)=>old.map((item,index)=>index===which?item.map((n,coordinate)=>i===coordinate?value:n) as Vector:item));
    }}/></label>)}</div>
    <p className="lab-note">{t("Comparez u et v. Ils ont la même projection initiale, mais des coordonnées z différentes. Les mesures utilisent les trois dimensions.","Compare u and v. They start with the same projection but different z coordinates. Metrics use all three dimensions.")}</p>
  </div>;
}

export function Position({locale}:{locale:Locale}) {
  const [position,setPosition]=useState(8);
  const [dimension,setDimension]=useState(0);
  const angle=(p:number)=>p/10000**(2*dimension/16);
  const sin=(p:number)=>Math.sin(angle(p));
  const cos=(p:number)=>Math.cos(angle(p));
  const t=(fr:string,en:string)=>tr(locale,fr,en);
  const x=(p:number)=>30+p*9.7;
  const y=(v:number)=>96-v*64;
  return <div className="lab-body">
    <div className="viz-panel"><svg viewBox="0 0 385 192" role="img" aria-label={t("Courbes sinus et cosinus par position","Sine and cosine curves by position")}>
      {[0,1,-1].map((v)=><line key={v} x1="30" x2="342" y1={y(v)} y2={y(v)} className={v===0?"plot-axis":"plot-grid"}/>)}
      {[0,8,16,24,32].map((p)=><text key={p} x={x(p)} y="180" textAnchor="middle">{p}</text>)}
      {[sin,cos].map((fn,i)=><polyline key={i} fill="none" stroke={colors[i]} strokeWidth="2" points={Array.from({length:257},(_,k)=>`${x(k/8)},${y(fn(k/8))}`).join(" ")}/>)}
      <line x1={x(position)} x2={x(position)} y1="25" y2="164" stroke="var(--muted)" strokeDasharray="4 4"/>
      {[sin,cos].map((fn,i)=><circle key={i} cx={x(position)} cy={y(fn(position))} r="4.5" fill={colors[i]}/>)}
    </svg></div>
    <div className="sliders"><label className="range-field"><span>p <output>{position}</output></span><input aria-label={t("Position","Position")} type="range" min="0" max="32" value={position} onChange={(e)=>setPosition(Number(e.target.value))}/></label>
      <label className="range-field"><span>{t("Paire i","Pair i")} <output>{dimension}</output></span><input type="range" min="0" max="7" value={dimension} onChange={(e)=>setDimension(Number(e.target.value))}/></label></div>
    <div className="metrics"><div><small className="accent">sin</small><strong>{format(locale,sin(position),3)}</strong></div><div><small style={{color:colors[1]}}>cos</small><strong>{format(locale,cos(position),3)}</strong></div></div>
  </div>;
}

