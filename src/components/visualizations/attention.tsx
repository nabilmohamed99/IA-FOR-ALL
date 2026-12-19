"use client";
import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Pause, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { format, tr } from "@/lib/locale";
import type { Locale } from "@/lib/types";

const X=[[1,0],[.8,.55],[.2,1]];
const WQ=[[1.4,.2],[.5,1]];
const WK=[[1,.25],[-.25,1.25]];
const WV=[[.8,-.4],[.5,1.1]];
const dot=(a:number[],b:number[])=>a.reduce((s,x,i)=>s+x*b[i],0);
const transpose=(a:number[][])=>a[0].map((_,i)=>a.map((row)=>row[i]));
const mul=(a:number[][],b:number[][])=>a.map((row)=>transpose(b).map((col)=>dot(row,col)));
const q=mul(X,WQ);
const k=mul(X,WK);
const v=mul(X,WV);
const raw=mul(q,transpose(k));
const names=["X","Q · K · V","Q × Kᵀ","÷ √dₖ","Softmax","AᵢⱼVⱼ","Y"];
const fr=[
  "Chaque token est représenté par une ligne de X. Cet exemple utilise deux dimensions par token.",
  "Les matrices WQ, WK et WV projettent les entrées en requêtes, clés et valeurs.",
  "Le score à la ligne i, colonne j est le produit scalaire entre la requête i et la clé j.",
  "Divisez les scores par √2. Avec le masque causal, les colonnes futures prennent la valeur −∞.",
  "Exponentiez les scores autorisés après soustraction du maximum, puis divisez par leur somme. Chaque ligne somme à 1.",
  "Chaque ligne de cette matrice est une valeur V multipliée par le poids de la requête sélectionnée.",
  "Additionnez les contributions. Répétez ce calcul pour chaque requête afin d’obtenir Y.",
];
const en=[
  "Every token is one row of X. This example uses two dimensions per token.",
  "The WQ, WK, and WV matrices project input into queries, keys, and values.",
  "The score at row i, column j is the dot product of query i and key j.",
  "Divide scores by √2. With causal masking, future columns receive −∞.",
  "Exponentiate allowed scores after subtracting the maximum, then divide by their sum. Each row sums to 1.",
  "Each row in this matrix is a value V multiplied by the selected query’s weight.",
  "Sum the contributions. Repeat for each query to obtain Y.",
];

function Matrix({title,rows,locale,active,columns,heat=false}:{title:string;rows:number[][];locale:Locale;active?:number;columns?:string[];heat?:boolean}) {
  return <div className="matrix"><table><caption>{title}</caption>
    {columns&&<thead><tr><th scope="col"><span className="sr-only">{tr(locale,"Ligne","Row")}</span></th>{columns.map((name)=><th scope="col" key={name}>{name}</th>)}</tr></thead>}
    <tbody>{rows.map((row,i)=><tr key={i} className={active===i?"matrix-active":undefined}>
      <th scope="row">{i+1}</th>{row.map((cell,j)=><td key={j} style={heat?{background:`color-mix(in srgb, var(--accent) ${cell*43}%, var(--surface))`}:undefined}>{Number.isFinite(cell)?format(locale,cell,2):"−∞"}</td>)}
    </tr>)}</tbody></table></div>;
}

export function Attention({locale}:{locale:Locale}) {
  const [step,setStep]=useState(0);
  const [playing,setPlaying]=useState(false);
  const [active,setActive]=useState(2);
  const [causal,setCausal]=useState(true);
  const reduce=useReducedMotion();
  const t=(fr:string,en:string)=>tr(locale,fr,en);
  const tokens=locale==="fr"?["Le","phare","brille"]:["The","light","shines"];
  const scaled=raw.map((row,i)=>row.map((score,j)=>causal&&j>i?-Infinity:score/Math.sqrt(2)));
  const weights=scaled.map((row)=>{
    const maximum=Math.max(...row);
    const numerator=row.map((value)=>Math.exp(value-maximum));
    const sum=numerator.reduce((a,b)=>a+b,0);
    return numerator.map((value)=>value/sum);
  });
  const values=v.map((row,j)=>row.map((value)=>value*weights[active][j]));
  const output=mul(weights,v);

  useEffect(()=>{
    if(!playing) return;
    const timer=window.setTimeout(()=>{
      setStep(step+1);
      if(step+1===names.length-1) setPlaying(false);
    },1450);
    return ()=>window.clearTimeout(timer);
  },[playing,step]);

  function go(next:number) {setPlaying(false);setStep(next);}
  return <div className="lab-body">
    <div className="attention-toolbar">
      <label className="field-label">{t("Requête active","Active query")}<select value={active} onChange={(event)=>setActive(Number(event.target.value))}>{tokens.map((token,i)=><option key={token} value={i}>{token}</option>)}</select></label>
      <label className="toggle-check"><input type="checkbox" checked={causal} onChange={(event)=>setCausal(event.target.checked)}/>{t("Masque causal","Causal mask")}</label>
    </div>
    <div className="attention-steps" aria-label={t("Étapes du calcul","Computation steps")}>{names.map((name,i)=><button type="button" key={name} aria-current={step===i?"step":undefined} onClick={()=>go(i)}><span>{i+1}</span>{name}</button>)}</div>
    <motion.div key={step} initial={reduce?false:{opacity:.55}} animate={{opacity:1}} transition={{duration:reduce?0:.2}} className="attention-frame">
      <div className="matrix-grid">
        {step===0&&<Matrix title={t("Entrées X","Inputs X")} rows={X} active={active} locale={locale}/>}
        {step===1&&[[q,"Q"],[k,"K"],[v,"V"]].map(([m,n])=><Matrix key={String(n)} title={String(n)} rows={m as number[][]} active={active} locale={locale}/>)}
        {step===2&&<Matrix title="Q × Kᵀ" rows={raw} active={active} columns={tokens} locale={locale}/>}
        {step===3&&<Matrix title={t("Scores ajustés","Scaled scores")} rows={scaled} active={active} columns={tokens} locale={locale}/>}
        {step===4&&<Matrix title={t("Poids A","Weights A")} rows={weights} active={active} columns={tokens} locale={locale} heat/>}
        {step===5&&<Matrix title={t("Contributions","Contributions")} rows={values} locale={locale}/>}
        {step===6&&<Matrix title={t("Sortie Y","Output Y")} rows={output} active={active} locale={locale}/>}
      </div>
      <p className="lab-note" aria-live={playing?"off":"polite"}>{(locale==="fr"?fr:en)[step]}</p>
    </motion.div>
    <div className="lab-actions">
      <Button variant="primary" onClick={()=>{if(playing) {setPlaying(false);return;} if(step===names.length-1) setStep(0);setPlaying(true);}}>{playing?<Pause size={16}/>:<Play size={16}/>} {playing?t("Mettre en pause","Pause"):t("Lancer","Play")}</Button>
      <Button disabled={step===0} onClick={()=>go(step-1)}>{t("Précédent","Previous")}</Button>
      <Button disabled={step===names.length-1} onClick={()=>go(step+1)}>{t("Suivant","Next")}</Button>
    </div>
  </div>;
}

