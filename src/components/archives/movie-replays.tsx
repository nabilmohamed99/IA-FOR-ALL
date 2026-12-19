"use client";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import type { Locale } from "@/lib/types";
import { format, tr } from "@/lib/locale";
import { NumberGrid, Options, Playback, Range, usePlayer } from "./figure-ui";

const films=[{action:.1,comedy:.9,liked:1},{action:.8,comedy:.2,liked:0},{action:.3,comedy:.7,liked:1}];
const initial=[-.3,.5,.6,-.2,.1,.2];

function predict(film:(typeof films)[number],w:number[]) {
  const like=film.comedy*w[0]+film.action*w[1]+w[4];
  const dislike=film.comedy*w[2]+film.action*w[3]+w[5];
  const probability=1/(1+Math.exp(dislike-like));
  return {like,dislike,probability,loss:2*(probability-film.liked)**2};
}

export function MovieForward({locale}:{locale:Locale}) {
  const t=(fr:string,en:string)=>tr(locale,fr,en);
  const [weights,setWeights]=useState(initial);
  const [chosen,setChosen]=useState(0);
  const [baseline,setBaseline]=useState(predict(films[0],initial).loss);
  const player=usePlayer(3,2);
  const result=predict(films[chosen],weights);
  const names=films.map((_,i)=>t("Film","Movie")+" "+(i+1));
  const labels=["w₁","w₂","w₃","w₄","b₁","b₂"];
  return <>
    <Options label={t("Film d’exemple","Sample movie")} options={names} selected={chosen} onChange={(i)=>{
      setChosen(i);setBaseline(predict(films[i],weights).loss);player.select(2);
    }}/>
    <div className="sliders">{labels.map((label,i)=><Range key={label} label={label} min={-1} max={1} step={.01} value={weights[i]} locale={locale} onChange={(value)=>setWeights((old)=>old.map((weight,j)=>j===i?value:weight))}/>)}</div>
    <div className="metrics">
      <div><small>{t("Score « aimé »","Like score")}</small><strong>{format(locale,result.like,3)}</strong></div>
      {player.step>=1&&<div><small>{t("Score « pas aimé »","Dislike score")}</small><strong>{format(locale,result.dislike,3)}</strong></div>}
      {player.step===2&&<><div><small>{t("P(aimé)","P(like)")}</small><strong>{format(locale,100*result.probability,1)} %</strong></div>
        <div><small>{t("Perte quadratique","Squared loss")}</small><strong>{format(locale,result.loss,3)}</strong></div>
        <div><small>{t("Variation de perte","Change in loss")}</small><strong>{format(locale,result.loss-baseline,3)}</strong></div></>}
    </div>
    <Button onClick={()=>{setWeights(initial);setBaseline(predict(films[chosen],initial).loss);}}>{t("Réinitialiser les paramètres","Reset parameters")}</Button>
    <Playback player={player} count={3} locale={locale}/>
  </>;
}

const average=(weights:number[])=>films.reduce((sum,film)=>sum+predict(film,weights).loss,0)/films.length;
const initialTraining={weights:initial,losses:[average(initial)],steps:0};

function update(state:typeof initialTraining) {
  const film=films[state.steps%films.length];
  const {probability:p}=predict(film,state.weights);
  const error=4*(p-film.liked)*p*(1-p);
  const features=[film.comedy,film.action,-film.comedy,-film.action,1,-1];
  const weights=state.weights.map((w,i)=>w-.5*error*features[i]);
  return {weights,steps:state.steps+1,losses:[...state.losses,average(weights)]};
}

export function MovieTraining({locale}:{locale:Locale}) {
  const t=(fr:string,en:string)=>tr(locale,fr,en);
  const [state,setState]=useState(initialTraining);
  const [until,setUntil]=useState<number|null>(null);
  useEffect(()=>{
    if (until===null||state.steps>=until) return;
    const timer=window.setTimeout(()=>setState(update),600);
    return ()=>window.clearTimeout(timer);
  },[until,state.steps]);
  const running=until!==null&&state.steps<until;
  const rows=films.map((film)=>{
    const p=predict(film,state.weights).probability;
    return [p,1-p,film.liked];
  });
  const losses=state.losses.slice(-61);
  return <>
    <div className="lab-actions">
      <Button variant="primary" onClick={()=>setUntil(running?null:state.steps+18)}>{running?t("Pause","Pause"):t("Lancer six époques","Play six epochs")}</Button>
      <Button onClick={()=>{setUntil(null);setState(update);}}>{t("Un pas","One step")}</Button>
      <Button onClick={()=>{setUntil(null);setState((before)=>update(update(update(before))));}}>{t("Une époque","One epoch")}</Button>
      <Button onClick={()=>{setUntil(null);setState(initialTraining);}}>{t("Réinitialiser","Reset")}</Button>
    </div>
    <div className="viz-panel"><svg viewBox="0 0 370 155" role="img" aria-label={t("Perte moyenne selon le pas","Average loss by training step")}>
      <path d="M29 13v120h319" fill="none" stroke="var(--quiet)"/>
      <polyline points={losses.map((loss,i)=>(29+i*319/Math.max(losses.length-1,1))+","+(133-loss*120)).join(" ")} fill="none" stroke="var(--accent)" strokeWidth="2.5"/>
      <text x="31" y="150">{state.steps-losses.length+1}</text><text x="348" y="150" textAnchor="end">{state.steps}</text>
    </svg></div>
    <div className="matrix-grid"><NumberGrid label={t("Prédictions après entraînement","Predictions during training")} values={rows} row={state.steps%films.length}
      rowLabels={rows.map((_,i)=>t("Film","Movie")+" "+(i+1))} columnLabels={[t("Aimé","Like"),t("Pas aimé","Dislike"),t("Cible","Target")]} locale={locale}/></div>
    <p className="lab-note">{t("Pas","Steps")} {state.steps} · {t("Époques terminées","Completed epochs")} {Math.floor(state.steps/3)} · {t("Perte moyenne","Mean loss")} {format(locale,state.losses.at(-1)??0,3)}</p>
  </>;
}
