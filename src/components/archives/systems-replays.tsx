"use client";
import { useState } from "react";
import type { Locale } from "@/lib/types";
import { format, tr } from "@/lib/locale";
import { NumberGrid, Options, Playback, Range, usePlayer } from "./figure-ui";

export function MemoryBudget({locale}:{locale:Locale}) {
  const t=(fr:string,en:string)=>tr(locale,fr,en);
  const sizes=[7,70,175,405];
  const [size,setSize]=useState(70);
  const replicaChoices=[1,2,4,8,16,32,64,128];
  const [replicas,setReplicas]=useState(64);
  const player=usePlayer(4);
  const placements=[[2,2,12],[2,2,12/replicas],[2,2/replicas,12/replicas],[2/replicas,2/replicas,12/replicas]];
  const rows=placements.map((row)=>[...row.map((bytes)=>size*bytes),size*row.reduce((a,b)=>a+b,0)]);
  return <>
    <Options label={t("Milliards de paramètres","Billions of parameters")} options={sizes.map((n)=>n+"B")} selected={sizes.indexOf(size)} onChange={(i)=>setSize(sizes[i])}/>
    <Options label={t("Processus de parallélisme de données","Data-parallel ranks")} options={replicaChoices.map(String)} selected={replicaChoices.indexOf(replicas)} onChange={(i)=>setReplicas(replicaChoices[i])}/>
    <div className="matrix-grid"><NumberGrid label={t("État du modèle par accélérateur (Go)","Model state per accelerator (GB)")} values={rows} locale={locale} row={player.step}
      rowLabels={[t("Répliqué","Replicated"),"ZeRO-1","ZeRO-2","ZeRO-3"]} columnLabels={[t("Poids","Weights"),"Gradients",t("Optimiseur","Optimizer"),"Total"]}/></div>
    <p className="lab-note">{t("L’exemple compte 2 octets par poids, 2 par gradient et 12 pour l’état de l’optimiseur. Il exclut notamment les activations et les rassemblements temporaires.","The example counts 2 bytes per weight, 2 per gradient and 12 for optimizer state. Activations and temporary gathers are excluded.")}</p>
    <Playback player={player} count={4} locale={locale}/>
  </>;
}

export function EffectiveBatch({locale}:{locale:Locale}) {
  const t=(fr:string,en:string)=>tr(locale,fr,en);
  const player=usePlayer(6);
  const [replicas,microsteps]=[[1,1],[8,1],[8,1],[8,8],[8,16],[8,16]][player.step];
  const titles=[t("1 réplique","1 replica"),t("8 répliques","8 replicas"),t("1 micropas","1 microstep"),t("8 micropas","8 microsteps"),t("16 micropas","16 microsteps"),t("Une mise à jour","One update")];
  return <>
    <Options label={t("Étapes de l’accumulation","Accumulation stages")} options={titles} selected={player.step} onChange={player.select}/>
    <div className="metrics">
      <div><small>{t("Répliques","Replicas")}</small><strong>{replicas}</strong></div>
      <div><small>{t("Séquences par réplique","Sequences per replica")}</small><strong>2</strong></div>
      <div><small>{t("Longueur","Length")}</small><strong>2 048</strong></div>
      <div><small>{t("Micropas accumulés","Accumulated microsteps")}</small><strong>{microsteps}</strong></div>
    </div>
    <p className="lab-note">{replicas} × 2 × 2 048 × {microsteps} = <strong>{format(locale,replicas*2*2048*microsteps,0)} tokens</strong> {t("par mise à jour.","per update.")}</p>
    <Playback player={player} count={6} locale={locale}/>
  </>;
}

export function Schedule({locale}:{locale:Locale}) {
  const t=(fr:string,en:string)=>tr(locale,fr,en);
  const [warmup,setWarmup]=useState(5);
  const [floor,setFloor]=useState(10);
  const [point,setPoint]=useState(40);
  const schedule=(p:number)=>p<warmup?p/warmup:floor/100+(1-floor/100)*.5*(1+Math.cos(Math.PI*(p-warmup)/(100-warmup)));
  const x=(p:number)=>35+3.4*p, y=(q:number)=>181-146*q;
  return <>
    <Options label={t("Moment du cycle","Run milestones")} options={[t("Début","Start"),t("Pic","Peak"),t("Milieu","Middle"),t("Plancher","Floor")]} selected={[0,warmup,50,100].indexOf(point)} onChange={(i)=>setPoint([0,warmup,50,100][i])}/>
    <div className="sliders">
      <Range label={t("Montée (% du cycle)","Warmup (% of run)")} min={1} max={20} step={1} value={warmup} onChange={setWarmup} locale={locale}/>
      <Range label={t("Plancher (% du pic)","Floor (% of peak)")} min={0} max={50} step={1} value={floor} onChange={setFloor} locale={locale}/>
      <Range label={t("Avancement (%)","Position in run (%)")} min={0} max={100} step={1} value={point} onChange={setPoint} locale={locale}/>
    </div>
    <div className="viz-panel"><svg viewBox="0 0 405 218" role="img" aria-label={t("Montée linéaire puis décroissance cosinus","Linear warmup followed by cosine decay")}>
      <path d="M35 32v149h344" stroke="var(--quiet)" fill="none"/>
      <polyline points={Array.from({length:201},(_,i)=>x(i/2)+","+y(schedule(i/2))).join(" ")} stroke="var(--accent)" strokeWidth="2.5" fill="none"/>
      <line x1={x(point)} x2={x(point)} y1="29" y2="181" stroke="var(--quiet)" strokeDasharray="3 5"/>
      <circle cx={x(point)} cy={y(schedule(point))} r="5" fill="var(--accent)"/>
      <text x="14" y="40">η</text><text x="35" y="202">0</text><text x="351" y="202">100 %</text>
    </svg></div>
    <p className="lab-note">{format(locale,point*100,0)} {t("pas sur 10 000","steps of 10,000")} · η = {(schedule(point)*.0003).toExponential(2)} · {format(locale,schedule(point)*100,1)} % {t("du pic","of peak")}.</p>
  </>;
}

export function InstructionMask({locale}:{locale:Locale}) {
  const t=(fr:string,en:string)=>tr(locale,fr,en);
  const input=["<bos>","<user>","2+2?","<assistant>","4","<end>","<pad>"];
  const stored=["−100","−100","−100","−100","4","<end>","−100"];
  const player=usePlayer(input.length);
  return <>
    <Options label={t("Position lue par le modèle","Input position read by the model")} options={input} selected={player.step} onChange={player.select}/>
    <div className="matrix archive-matrix"><table>
      <caption>{t("Cibles d’une perte limitée à la réponse","Targets for response-only loss")}</caption>
      <thead><tr><th scope="col">{t("Position","Position")}</th><th scope="col">{t("Entrée","Input")}</th><th scope="col">{t("Étiquette stockée","Stored label")}</th><th scope="col">{t("Cible après décalage","Shifted target")}</th></tr></thead>
      <tbody>{input.map((item,i)=><tr key={item} className={i===player.step?"matrix-active":undefined}><th scope="row">{i}</th><td>{item}</td><td>{stored[i]}</td><td>{stored[i+1]??"—"}</td></tr>)}</tbody>
    </table></div>
    <p className="lab-note">{t("La position précédente prédit la cible. « 4 » et le marqueur de fin contribuent à la perte. L’étiquette −100 désigne une cible ignorée.","The preceding position predicts the target. “4” and the end marker contribute to loss. A label of −100 is ignored.")}</p>
    <Playback player={player} count={input.length} locale={locale}/>
  </>;
}

export function QuantizedAdapter({locale}:{locale:Locale}) {
  const t=(fr:string,en:string)=>tr(locale,fr,en);
  const [mode,setMode]=useState(2);
  const player=usePlayer(4);
  const modes=[t("Ajustement complet","Full tuning"),"LoRA","QLoRA"];
  const stages=[t("Stocker","Store"),t("Propagation","Forward"),t("Rétropropagation","Backward"),t("Mettre à jour","Update")];
  const description=[
    mode===2?t("La base de 70B paramètres est stockée en NF4. Les adaptateurs utilisent une précision supérieure.","The 70B base is stored in NF4. Adapters run at higher precision."):
      t("À 16 bits, la base de 70B paramètres occupe 140 Go, hors surcoûts.","At 16 bits, the 70B base takes 140 GB before overhead."),
    mode===2?t("On déquantifie les poids nécessaires aux opérations BF16 et on ajoute la branche de bas rang.","Required weights are dequantized for BF16 operations and combined with the low-rank branch."):
      t("Le calcul utilise les poids de base. Avec LoRA, la branche A/B contribue aussi à la sortie.","Computation uses the base weights. With LoRA, the A/B branch also contributes."),
    mode===0?t("Les gradients servent à ajuster les poids de base.","Gradients are used to tune the base weights."):
      t("Le gradient traverse la base figée, tandis que les facteurs A et B reçoivent les mises à jour.","Gradients pass through the frozen base while the A and B factors receive updates."),
    mode===0?t("L’optimiseur met à jour la base entière.","The optimizer updates the full base."):
      t("L’optimiseur maintient les états nécessaires pour les adaptateurs entraînables.","The optimizer maintains state for the trainable adapters."),
  ];
  return <>
    <Options label={t("Méthode d’ajustement","Fine-tuning method")} options={modes} selected={mode} onChange={setMode}/>
    <Options label={t("Étape","Stage")} options={stages} selected={player.step} onChange={player.select}/>
    <div className="metrics">
      <div><small>{t("Poids de base · charge théorique","Base weight payload · ideal")}</small><strong>{mode===2?35:140} {t("Go","GB")}</strong></div>
      <div><small>{t("Paramètres entraînés","Trained parameters")}</small><strong>{mode===0?"W":"A, B"}</strong></div>
    </div>
    <p className="lab-note">{description[player.step]}</p>
    <Playback player={player} count={4} locale={locale}/>
  </>;
}

