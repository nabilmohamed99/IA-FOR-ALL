"use client";
import { useState } from "react";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { format, tr } from "@/lib/locale";
import type { Locale } from "@/lib/types";

const initial={w:[[.5,-.25],[-.35,.8]], b:[.1,-.15], v:[.6,-.4], c:.08};
const inputPoints=[[62,95],[62,190]];
const hiddenPoints=[[211,95],[211,190]];
const outputPoint=[356,142];

export function Network({locale}:{locale:Locale}) {
  const [x,setX]=useState([.8,.4]);
  const [target,setTarget]=useState(.8);
  const [rate,setRate]=useState(.12);
  const [activation,setActivation]=useState("tanh");
  const [params,setParams]=useState(initial);
  const [step,setStep]=useState(0);
  const [updates,setUpdates]=useState(0);
  const t=(fr:string,en:string)=>tr(locale,fr,en);
  const {w,b,v,c}=params;
  const z=w.map((row,i)=>row[0]*x[0]+row[1]*x[1]+b[i]);
  const h=z.map((value)=>activation==="tanh"?Math.tanh(value):Math.max(0,value));
  const y=v[0]*h[0]+v[1]*h[1]+c;
  const e=y-target;
  const loss=e*e/2;
  const dv=h.map((value)=>e*value);
  const dz=v.map((value,i)=>e*value*(activation==="tanh"?1-h[i]**2:(z[i]>0?1:0)));
  const dw=w.map((row,i)=>row.map((_,j)=>dz[i]*x[j]));
  const names=locale==="fr"?["Propagation","Perte","Rétropropagation"]:["Forward pass","Loss","Backpropagation"];
  const decimal=(value:number)=>format(locale,value,3);

  function train() {
    setParams({ w:w.map((row,i)=>row.map((value,j)=>value-rate*dw[i][j])),
      b:b.map((value,i)=>value-rate*dz[i]),v:v.map((value,i)=>value-rate*dv[i]),c:c-rate*e });
    setUpdates(updates+1);
    setStep(0);
  }

  return <div className="lab-body">
    <div className="attention-steps" aria-label={t("Étapes du réseau","Network steps")}>{names.map((name,i)=><button key={name} aria-current={step===i?"step":undefined} onClick={()=>setStep(i)}>{name}</button>)}</div>
    <div className="viz-panel"><svg viewBox="0 0 420 252" role="img" aria-label={t("Réseau dense à deux entrées, deux neurones cachés et une sortie","Dense network with two inputs, two hidden units, and one output")}>
      {inputPoints.flatMap(([a,b],i)=>hiddenPoints.map(([c,d],j)=><line key={`${i}-${j}`} x1={a} y1={b} x2={c} y2={d} stroke={(step===2?dw[j][i]:w[j][i])>=0?"var(--accent)":"var(--viz-purple)"} strokeWidth={1+Math.abs(step===2?dw[j][i]:w[j][i])*3} opacity=".68"/>))}
      {hiddenPoints.map(([a,b],i)=><line key={i} x1={a} y1={b} x2={outputPoint[0]} y2={outputPoint[1]} stroke={(step===2?dv[i]:v[i])>=0?"var(--accent)":"var(--viz-purple)"} strokeWidth={1+Math.abs(step===2?dv[i]:v[i])*3} opacity=".75"/>)}
      {[...inputPoints,...hiddenPoints,outputPoint].map(([a,b],i)=><g key={i}><circle cx={a} cy={b} r="28" fill="var(--surface)" stroke={i===4?"var(--accent)":"var(--border)"} strokeWidth="2"/><text x={a} y={b-4} textAnchor="middle">{["x₁","x₂","h₁","h₂","ŷ"][i]}</text><text x={a} y={b+12} textAnchor="middle" className="plot-number">{decimal([...x,...h,y][i])}</text></g>)}
      {[[62,t("Entrées","Inputs")],[211,t("Couche cachée","Hidden layer")],[356,t("Sortie","Output")]].map(([x,caption])=><text key={x} x={x} y="37" textAnchor="middle">{caption}</text>)}
    </svg></div>
    <div className="sliders">
      {x.map((value,i)=><label className="range-field" key={i}><span>x{i+1}<output>{decimal(value)}</output></span><input type="range" min="-1" max="1" step=".05" value={value} onChange={(e)=>setX((current)=>current.map((entry,j)=>j===i?Number(e.target.value):entry))}/></label>)}
      <label className="range-field"><span>{t("Cible","Target")}<output>{decimal(target)}</output></span><input type="range" min="-1" max="1" step=".05" value={target} onChange={(e)=>setTarget(Number(e.target.value))}/></label>
      <label className="range-field"><span>{t("Taux d’apprentissage","Learning rate")}<output>{decimal(rate)}</output></span><input type="range" min=".01" max=".4" step=".01" value={rate} onChange={(e)=>setRate(Number(e.target.value))}/></label>
    </div>
    <label className="field-label activation">{t("Activation cachée","Hidden activation")}<select value={activation} onChange={(e)=>setActivation(e.target.value)}><option>tanh</option><option>ReLU</option></select></label>
    <div className="metrics"><div><small>{t("Prédiction","Prediction")}</small><strong>{decimal(y)}</strong></div><div><small>{t("Perte","Loss")}</small><strong data-testid="network-loss">{decimal(loss)}</strong></div><div><small>{t("Mises à jour","Updates")}</small><strong>{updates}</strong></div></div>
    {step===0&&<p className="lab-note">{t("Les lignes affichent les poids. Calculez d’abord z = Wx + b, puis appliquez l’activation pour obtenir h.","Edges show weights. First compute z = Wx + b, then apply the activation to get h.")} z = [{z.map(decimal).join(" · ")}]</p>}
    {step===1&&<p className="lab-note">{t("L’écart entre la prédiction et la cible détermine la perte quadratique.","The difference between prediction and target determines squared loss.")} ½ × ({decimal(e)})² = {decimal(loss)}.</p>}
    {step===2&&<p className="lab-note">{t("Les lignes affichent les gradients. La règle de chaîne ramène l’erreur vers les paramètres de la couche cachée.","Edges show gradients. The chain rule sends the error back to the hidden-layer parameters.")} ∂L/∂v = [{dv.map(decimal).join(" · ")}] · ∂L/∂z = [{dz.map(decimal).join(" · ")}]</p>}
    <details className="lab-details"><summary>{t("Poids et biais","Weights and biases")}</summary>
      <p>W = [{w.map((row)=>`[${row.map(decimal).join(" · ")}]`).join(" · ")}] · b = [{b.map(decimal).join(" · ")}]</p><p>v = [{v.map(decimal).join(" · ")}] · c = {decimal(c)}</p>
    </details>
    <div className="lab-actions"><Button variant="primary" onClick={train}>{t("Appliquer un pas de gradient","Apply one gradient step")}</Button>
      <Button onClick={()=>{setParams(initial);setUpdates(0);setStep(0);}}><RotateCcw size={16}/>{t("Réinitialiser les poids","Reset weights")}</Button></div>
  </div>;
}

