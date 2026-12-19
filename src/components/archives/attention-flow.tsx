"use client";
import { useState } from "react";
import type { Locale } from "@/lib/types";
import { tr } from "@/lib/locale";
import { Button } from "@/components/ui/button";
import { Options, NumberGrid, Playback, usePlayer } from "./figure-ui";
import { worked, type AttentionExample } from "./attention-math";
import { sentence } from "./attention-projections";

export function FullFlow({locale,example}:{locale:Locale;example:AttentionExample}) {
  const t=(fr:string,en:string)=>tr(locale,fr,en);
  const [heads,setHeads]=useState(2);
  const player=usePlayer(7);
  const {step}=player;
  const math=worked(example);
  const labels=["X","Q · K · V","S","A","Z",t("Concaténation","Concatenation"),"+ X"];
  const tables:[string,number[][]][][]=[
    [["X",example.input]], [["Q",math.query],["K",math.key],["V",math.value]], [["S = QKᵀ",math.scores]],
    [["A",math.weights]], [["Z = AV",math.blend]], [["Z₁",math.blend]], [["ZWₒ",math.output],["X + ZWₒ",math.residual]],
  ];
  const notes=[
    t("Additionnez les embeddings et les vecteurs de position.","Add embeddings and position vectors."),
    t("Projetez la même entrée avec trois matrices différentes.","Project the same input with three different matrices."),
    t("Les requêtes remplissent les lignes et les clés les colonnes.","Queries index rows and keys index columns."),
    t("Divisez par √2, masquez le futur, puis appliquez un softmax sur chaque ligne.","Divide by √2, mask the future, then apply row-wise softmax."),
    t("Pondérez et additionnez les vecteurs valeurs pour chaque requête.","Weight and sum value vectors for each query."),
    heads===2?t("Concaténez deux sorties 3 × 2 pour former 3 × 4. La leçon détaille les nombres de la première tête.","Concatenate two 3 × 2 outputs to get 3 × 4. The lesson provides numbers for head one."):t("Le scénario numérique ne comporte qu’une sortie de tête de largeur 2.","The numeric scenario has one head output of width 2."),
    heads===2?t("La projection de sortie et la connexion résiduelle reviennent à la largeur 4. Passez à une tête pour afficher le calcul chiffré.","The output projection and residual return to width 4. Switch to one head to see the worked numbers."):t("La projection ramène la sortie à quatre dimensions. On ajoute ensuite X.","Project the output to four dimensions and then add X."),
  ];
  const showTables=!(heads===2&&step===6);
  return <>
    <Options label={t("Nombre de têtes","Number of heads")} options={[t("Deux têtes","Two heads"),t("Une tête · calcul détaillé","One head · worked numbers")]} selected={heads===2?0:1} onChange={(i)=>setHeads(i===0?2:1)}/>
    <Options label={t("Étapes de l’attention","Attention steps")} options={labels} selected={step} onChange={player.select}/>
    {showTables&&<div className="matrix-grid">
      {tables[step].map(([label,values])=><NumberGrid key={label} label={label} values={values} locale={locale} row={2} rowLabels={sentence.slice(0,3)} digits={5}/>)}
      {heads===2&&step>=1&&step<=5&&<p className="archive-unknown-head">{t("Tête 2 · dimensions","Head 2 · dimensions")} 3 × {step===2||step===3?3:2}</p>}
    </div>}
    <p className="lab-note" aria-live="polite">{notes[step]}</p>
    <Playback player={player} count={7} locale={locale}/>
  </>;
}

export function MultiHead({locale}:{locale:Locale}) {
  const t=(fr:string,en:string)=>tr(locale,fr,en);
  const player=usePlayer(4);
  const stages=[
    t("Projections Q, K et V","Q, K, and V projections"),
    t("Attention par tête","Per-head attention"),
    t("Concaténation","Concatenation"),
    t("Projection de sortie","Output projection"),
  ];
  return <>
    <ol className="archive-stages">{stages.map((stage,i)=><li key={stage} className={player.step===i?"active":undefined}>
      <button onClick={()=>player.select(i)} aria-pressed={player.step===i}>{stage}</button>
      <div>{i===0?["Q","K","V"].map((x)=><code key={x}>XW{x}</code>):i===1?[1,2,3].map((n)=><code key={n}>Z{n===3?"ₕ":n===1?"₁":"₂"}</code>):<code>{i===2?"[Z₁ | Z₂ | … | Zₕ]":"ZWₒ"}</code>}</div>
    </li>)}</ol>
    <Playback player={player} count={4} locale={locale}/>
  </>;
}

export function Cache({locale}:{locale:Locale}) {
  const t=(fr:string,en:string)=>tr(locale,fr,en);
  const player=usePlayer(sentence.length,1);
  const count=player.step+1;
  return <>
    <div className="lab-actions"><Button onClick={()=>player.select(Math.min(count,5))} disabled={count===6}>{t("Token suivant","Next token")}</Button>
      <Button onClick={()=>player.select(0)}>{t("Recommencer","Start again")}</Button></div>
    <div className="matrix archive-matrix"><table>
      <caption>{t("Cache d’une couche à huit têtes","Cache for one eight-head layer")}</caption>
      <thead><tr><td/>{Array.from({length:8},(_,i)=><th key={i}>KV{i+1}</th>)}</tr></thead>
      <tbody>{sentence.slice(0,count).map((token,i)=><tr key={i} className={i===count-1?"matrix-active":undefined}><th scope="row">{token}</th>
        {Array.from({length:8},(_,head)=><td key={head} className={i===count-1?"focused":undefined}>k · v</td>)}</tr>)}</tbody>
    </table></div>
    <div className="metrics"><div><small>{t("Tokens en cache","Cached tokens")}</small><strong>{count}</strong></div>
      <div><small>{t("Vecteurs dans cette couche","Vectors in this layer")}</small><strong>{16*count}</strong></div></div>
    <p className="lab-note">{t("La dernière ligne contient les nouvelles clés et valeurs. Les lignes précédentes sont lues depuis le cache.","The last row holds new keys and values. Earlier rows are read from the cache.")}</p>
    <Playback player={player} count={sentence.length} locale={locale}/>
  </>;
}

export function Sharing({locale}:{locale:Locale}) {
  const t=(fr:string,en:string)=>tr(locale,fr,en);
  const [mode,setMode]=useState(0);
  const player=usePlayer(8);
  const groups=[8,2,1][mode];
  const group=(head:number)=>Math.floor(head/(8/groups));
  const cx=(i:number)=>30+i*48;
  const keyX=(g:number)=>groups===1?198:cx(g*7/(groups-1));
  return <>
    <Options label={t("Type d’attention","Attention type")} options={["MHA","GQA","MQA"]} selected={mode} onChange={setMode}/>
    <div className="viz-panel"><svg viewBox="0 0 396 160" role="img" aria-label={t("Groupement des huit têtes de requête","Grouping of eight query heads")}>
      {Array.from({length:8},(_,i)=><g key={i}>
        <path d={`M${cx(i)} 50 L${keyX(group(i))} 108`} stroke={i===player.step?"var(--accent)":"var(--quiet)"} strokeWidth={i===player.step?2.8:1}/>
        <circle cx={cx(i)} cy="37" r="14" fill={i===player.step?"var(--accent-soft)":"var(--surface)"} stroke="var(--border)"/>
        <text x={cx(i)} y="41" textAnchor="middle">q{i+1}</text>
      </g>)}
      {Array.from({length:groups},(_,i)=><g key={i}>
        <rect x={keyX(i)-20} y="108" width="40" height="27" rx="6" fill="var(--surface)" stroke={group(player.step)===i?"var(--accent)":"var(--border)"}/>
        <text x={keyX(i)} y="125" textAnchor="middle">k · v</text>
      </g>)}
    </svg></div>
    <Options label={t("Tête de requête","Query head")} options={Array.from({length:8},(_,i)=>"q"+(i+1))} selected={player.step} onChange={player.select}/>
    <p className="lab-note">{t("Tête de requête","Query head")} {player.step+1} · KV {group(player.step)+1}/{groups} · {groups*2} {t("vecteurs par token et par couche.","vectors per token and layer.")}</p>
    <Playback player={player} count={8} locale={locale}/>
  </>;
}

