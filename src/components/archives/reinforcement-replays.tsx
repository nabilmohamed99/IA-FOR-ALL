"use client";
import { useState } from "react";
import type { Locale } from "@/lib/types";
import { format, tr } from "@/lib/locale";
import { Button } from "@/components/ui/button";
import { NumberGrid, Options, Playback, Range, usePlayer } from "./figure-ui";

export function CoinConvergence({locale}:{locale:Locale}) {
  const t=(fr:string,en:string)=>tr(locale,fr,en);
  const [count,setCount]=useState(1000);
  const [results,setResults]=useState<number[]>([]);
  function run() {
    let heads=0;
    setResults(Array.from({length:count},(_,i)=>{
      if (Math.random()<.5) heads++;
      return heads/(i+1);
    }));
  }
  const x=(i:number)=>36+330*i/Math.max(results.length-1,1);
  const y=(p:number)=>172-145*p;
  const last=results.at(-1);
  return <>
    <Range label={t("Nombre de lancers","Number of flips")} min={20} max={2500} step={20} value={count} onChange={setCount} locale={locale}/>
    <div className="lab-actions"><Button variant="primary" onClick={run}>{t("Lancer la simulation","Run simulation")}</Button><Button onClick={()=>setResults([])}>{t("Réinitialiser","Reset")}</Button></div>
    <div className="viz-panel"><svg viewBox="0 0 398 200" role="img" aria-label={t("Fréquence cumulée de pile","Running frequency of heads")}>
      <path d="M36 27v145h330" stroke="var(--quiet)" fill="none"/>
      <path d={`M36 ${y(.5)}h330`} stroke="var(--viz-purple)" strokeDasharray="5 4" fill="none"/>
      {results.length>0&&<polyline points={results.map((p,i)=>x(i)+","+y(p)).join(" ")} stroke="var(--accent)" fill="none" strokeWidth="1.8"/>}
      <text x="9" y={y(.5)+4}>0.5</text>
      <text x="36" y="190">0</text><text x="366" y="190" textAnchor="end">{results.length||count}</text>
    </svg></div>
    <div className="metrics"><div><small>{t("Lancers effectués","Flips completed")}</small><strong>{results.length}</strong></div><div><small>{t("Fréquence de pile","Heads frequency")}</small><strong>{last===undefined?"—":format(locale,last,3)}</strong></div></div>
  </>;
}

export function FeedbackLoop({locale}:{locale:Locale}) {
  const t=(fr:string,en:string)=>tr(locale,fr,en);
  const player=usePlayer(4);
  const labels=[t("État observé","Observed state"),t("Action de l’agent","Agent action"),t("Transition de l’environnement","Environment transition"),t("Récompense","Reward")];
  const explanations=[
    t("L’agent observe la situation courante sₜ.","The agent observes the current state sₜ."),
    t("Sa politique choisit une action aₜ à partir de cette observation.","Its policy chooses an action aₜ from that observation."),
    t("L’environnement reçoit l’action et produit un nouvel état sₜ₊₁.","The environment receives the action and produces a new state sₜ₊₁."),
    t("L’environnement fournit aussi rₜ₊₁. Le nouvel état sert à choisir l’action suivante.","The environment also returns rₜ₊₁. The new state is used to choose the next action."),
  ];
  return <>
    <Options label={t("Boucle agent–environnement","Agent–environment loop")} options={labels} selected={player.step} onChange={player.select}/>
    <p className="lab-note" aria-live="polite">{explanations[player.step]}</p>
    <Playback player={player} count={4} locale={locale}/>
  </>;
}

export function HistoryGrowth({locale}:{locale:Locale}) {
  const t=(fr:string,en:string)=>tr(locale,fr,en);
  const player=usePlayer(10);
  const [observations,setObservations]=useState(3);
  const time=player.step+1;
  return <>
    <div className="sliders">
      <Range label={t("Nombre de pas T","Time steps T")} min={1} max={10} step={1} value={time} onChange={(n)=>player.select(n-1)} locale={locale}/>
      <Range label={t("Observations possibles N","Possible observations N")} min={2} max={6} step={1} value={observations} onChange={setObservations} locale={locale}/>
    </div>
    <div className="metrics">
      <div><small>{t("Historiques distincts Nᵀ","Distinct histories Nᵀ")}</small><strong>{format(locale,observations**time,0)}</strong></div>
      <div><small>{t("États si l’observation suffit","States if the observation is sufficient")}</small><strong>{observations}</strong></div>
    </div>
    <p className="lab-note">{t("Si chaque pas peut donner N observations, il existe Nᵀ historiques distincts. Dans cet exemple, un état markovien identique à l’observation évite de les stocker tous.","With N possible observations per step, there are Nᵀ different histories. In this example, a Markov state equal to the observation avoids storing all histories.")}</p>
    <Playback player={player} count={10} locale={locale}/>
  </>;
}

export function PairwiseFit({locale}:{locale:Locale}) {
  const t=(fr:string,en:string)=>tr(locale,fr,en);
  const player=usePlayer(4);
  const states=[t("Comparaisons","Comparisons"),t("Rapports","Ratios"),t("Scores relatifs","Relative scores"),t("Prédire A–C","Predict A–C")];
  const notes=[
    t("A bat B quatre fois sur cinq. B bat C trois fois sur quatre. A et C ne sont jamais comparés directement.","A beats B four times in five. B beats C three times in four. A and C never play directly."),
    t("Le modèle donne p(i > j) = sᵢ / (sᵢ + sⱼ). Sur les deux paires observées, on ajuste les rapports sₐ/sᵦ = 4 et sᵦ/s꜀ = 3.","The model gives p(i > j) = sᵢ / (sᵢ + sⱼ). For the observed pairs, fit ratios sₐ/sᵦ = 4 and sᵦ/s꜀ = 3."),
    t("Fixer le score de C à 1 donne des scores relatifs A = 12, B = 3, C = 1.","Setting C’s score to 1 gives relative scores A = 12, B = 3, C = 1."),
    t("La probabilité modélisée de A contre C vaut 12 / 13. Elle provient du modèle, sans observation directe de cette paire.","The fitted probability of A beating C is 12 / 13. It comes from the model without a direct observation of this pair."),
  ];
  return <>
    <Options label={t("Ajuster Bradley–Terry","Fit Bradley–Terry")} options={states} selected={player.step} onChange={player.select}/>
    <div className="matrix-grid">
      {player.step===0?<NumberGrid label={t("Victoires observées","Observed wins")} values={[[4,1],[3,1]]} rowLabels={["A–B","B–C"]} columnLabels={[t("Gauche","Left"),t("Droite","Right")]} locale={locale}/>:
        player.step===2?<NumberGrid label={t("Forces relatives","Relative strengths")} values={[[12,3,1]]} columnLabels={["A","B","C"]} locale={locale}/>:
        player.step===3?<NumberGrid label={t("Probabilité extrapolée","Extrapolated probability")} values={[[12/13]]} columnLabels={["P(A > C)"]} locale={locale}/>:null}
    </div>
    <p className="lab-note">{notes[player.step]}</p>
    <Playback player={player} count={4} locale={locale}/>
  </>;
}

export function RewardLoss({locale}:{locale:Locale}) {
  const t=(fr:string,en:string)=>tr(locale,fr,en);
  const [good,setGood]=useState(1);
  const [bad,setBad]=useState(0);
  const player=usePlayer(3);
  const margin=good-bad;
  const probability=1/(1+Math.exp(-margin));
  const loss=Math.log1p(Math.exp(-margin));
  return <>
    <div className="sliders">
      <Range label={t("Score préféré","Preferred score")} min={-5} max={5} step={.1} value={good} onChange={setGood} locale={locale}/>
      <Range label={t("Score rejeté","Rejected score")} min={-5} max={5} step={.1} value={bad} onChange={setBad} locale={locale}/>
    </div>
    <Options label={t("Étape du calcul","Calculation stage")} options={[t("Marge","Margin"),t("Probabilité","Probability"),t("Perte","Loss")]} selected={player.step} onChange={player.select}/>
    <div className="metrics"><div><small>{["r₊ − r₋","σ(r₊ − r₋)","−log σ(r₊ − r₋)"][player.step]}</small><strong>{format(locale,[margin,probability,loss][player.step],3)}</strong></div></div>
    <p className="lab-note">{t("Une plus grande marge en faveur de la réponse préférée diminue la perte logistique.","A larger margin in favor of the preferred response reduces logistic loss.")}</p>
    <Playback player={player} count={3} locale={locale}/>
  </>;
}

