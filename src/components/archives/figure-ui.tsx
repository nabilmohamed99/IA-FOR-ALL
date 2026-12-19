"use client";
import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { Pause, Play } from "lucide-react";
import type { Locale } from "@/lib/types";
import { tr } from "@/lib/locale";
import { Button } from "@/components/ui/button";

const subscribeToHydration = () => () => {};
const hydrated = () => true;
const serverSnapshot = () => false;

export function useFigureReady() {
  return useSyncExternalStore(subscribeToHydration,hydrated,serverSnapshot);
}

export function FigureBody({label,children}:{label:string;children:ReactNode}) {
  const ready=useFigureReady();
  return <fieldset className="lab-body" disabled={!ready}>
    <legend className="sr-only">{label}</legend>
    {children}
  </fieldset>;
}

export function usePlayer(count:number,initial=0) {
  const [step,setStep]=useState(initial);
  const [running,setRunning]=useState(false);
  useEffect(()=>{
    if (!running || step>=count-1) return;
    const timer=window.setTimeout(()=>{
      setStep(step+1);
      if(step+1===count-1) setRunning(false);
    },1050);
    return ()=>window.clearTimeout(timer);
  },[count,running,step]);
  return {step,running,
    select(index:number) {setRunning(false);setStep(index);},
    toggle() {if(step>=count-1) setStep(0);setRunning(!running && count>1);},
  };
}

export function Playback({player,count,locale}:{player:ReturnType<typeof usePlayer>;count:number;locale:Locale}) {
  const {step,select,toggle,running}=player;
  return <div className="lab-actions archive-playback">
    <Button variant="primary" onClick={toggle} disabled={count<=1}>{running?<Pause size={16}/>:<Play size={16}/>}
      {running?tr(locale,"Pause","Pause"):tr(locale,"Lire","Play")}
    </Button>
    <Button onClick={()=>select(step-1)} disabled={!step}>{tr(locale,"Précédent","Previous")}</Button>
    <span>{step+1} / {count}</span>
    <Button onClick={()=>select(step+1)} disabled={step===count-1}>{tr(locale,"Suivant","Next")}</Button>
  </div>;
}

export function NumberGrid({label,values,locale,row=-1,column=-1,rowLabels,columnLabels,digits=3}:{
  label:string;values:number[][];locale:Locale;row?:number;column?:number;rowLabels?:string[];columnLabels?:string[];digits?:number;
}) {
  const n=new Intl.NumberFormat(locale,{maximumFractionDigits:digits});
  return <div className="matrix archive-matrix"><table><caption>{label}</caption>
    {columnLabels&&<thead><tr>{rowLabels&&<td/>}{columnLabels.map((name,i)=><th key={i} scope="col" className={column===i?"focused":undefined}>{name}</th>)}</tr></thead>}
    <tbody>{values.map((line,i)=><tr key={i} className={row===i?"matrix-active":undefined}>
      {rowLabels&&<th scope="row">{rowLabels[i]}</th>}
      {line.map((cell,j)=><td key={j} className={column===j?"focused":undefined}>{n.format(cell)}</td>)}
    </tr>)}</tbody>
  </table></div>;
}

export function Options({label,options,selected,onChange}:{label:string;options:string[];selected:number;onChange:(index:number)=>void}) {
  return <div className="attention-steps" aria-label={label} role="group">{options.map((option,i)=><button key={i} aria-pressed={selected===i} onClick={()=>onChange(i)}>{option}</button>)}</div>;
}

export function Range({label,min,max,step,value,onChange,locale}:{label:string; min:number;max:number;step:number;value:number;onChange:(value:number)=>void;locale:Locale}) {
  return <label className="range-field"><span>{label}<output>{new Intl.NumberFormat(locale,{maximumFractionDigits:3}).format(value)}</output></span>
    <input type="range" min={min} max={max} step={step} value={value} aria-label={label} onChange={(event)=>onChange(Number(event.target.value))}/>
  </label>;
}

