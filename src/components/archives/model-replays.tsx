"use client";
import { useState } from "react";
import { format, tr } from "@/lib/locale";
import type { Locale } from "@/lib/types";
import { NumberGrid, Options, Playback, usePlayer } from "./figure-ui";

const exampleTokens=["The","␠cat","␠sat","␠on","␠the","␠mat","."];
const exampleIds=[976,9059,10139,402,290,2450,13];
const gptIds=[464,3797,3332,319,262,2603];

export function TokenSequence({locale,kind}:{locale:Locale;kind:"lookup"|"decode"|"gpt"|"wordpiece"}) {
  const t=(fr:string,en:string)=>tr(locale,fr,en);
  const pieces=kind==="gpt"?exampleTokens.slice(0,6):kind==="wordpiece"?["token","##ization","playing"]:exampleTokens;
  const ids=kind==="gpt"?gptIds:kind==="wordpiece"?[19204,3989,2652]:exampleIds;
  const model=kind==="gpt"?"GPT-2":kind==="wordpiece"?"bert-base-uncased":"o200k_base";
  const player=usePlayer(ids.length);
  const tokens=(i:number)=> <span className={"token "+(i===player.step?"active":"")}><strong>{pieces[i]}</strong><small>{ids[i]}</small></span>;
  return <>
    <p className="lab-note">{t("Vocabulaire de l’exemple","Example vocabulary")} <code>{model}</code></p>
    <Options label={t("Position du token","Token position")} options={ids.map((_,i)=>String(i+1))} selected={player.step} onChange={player.select}/>
    <ol className="token-list">{ids.map((id,i)=><li key={i}>{kind==="decode"&&i>player.step?<span className="token">{id}</span>:tokens(i)}</li>)}</ol>
    <p className="lab-note" aria-live="polite">
      {kind==="decode"?t("Texte décodé jusqu’ici","Decoded text so far")+" · "+pieces.slice(0,player.step+1).join("").replaceAll("␠"," "):<><code>{pieces[player.step]}</code> · ID {ids[player.step]}</>}
    </p>
    <Playback player={player} count={ids.length} locale={locale}/>
  </>;
}

const table=[
  [.08,.31,-.45,.12],
  [.21,-.12,.58,.33],
  [-.37,.05,.22,-.18],
  [.44,.19,-.07,.26],
  [-.11,-.53,.30,.41],
];

export function EmbeddingLookup({locale,onehot=false}:{locale:Locale;onehot?:boolean}) {
  const t=(fr:string,en:string)=>tr(locale,fr,en);
  const players=["The","cat","is","playing","."];
  const player=usePlayer(players.length,1);
  const vector=table[player.step];
  const headers=["0","1","2","d − 1"];
  const weights=players.map((_,i)=>Number(i===player.step));
  return <>
    <Options label={t("Identifiant du token","Token ID")} options={players.map((word,i)=>i+" · "+word)} selected={player.step} onChange={player.select}/>
    <div className="matrix-grid">
      {onehot&&<NumberGrid label="hᵀ" values={[weights]} columnLabels={players} locale={locale} column={player.step}/>}
      <NumberGrid label="E" values={table} rowLabels={players} columnLabels={headers} locale={locale} row={player.step}/>
      <NumberGrid label={onehot?"hᵀE":"E["+player.step+"]"} values={[vector]} columnLabels={headers} locale={locale}/>
    </div>
    <p className="lab-note">{onehot?t("Le 1 conserve la ligne choisie. Les autres lignes sont multipliées par zéro.","The 1 keeps the chosen row. All other rows are multiplied by zero."):
      t("L’identifiant sélectionne la ligne correspondante. Les colonnes intermédiaires de l’exemple ne sont pas détaillées.","The ID selects its row. The example omits intervening columns.")}</p>
    <Playback player={player} count={players.length} locale={locale}/>
  </>;
}

export function LowRank({locale}:{locale:Locale}) {
  const t=(fr:string,en:string)=>tr(locale,fr,en);
  const [rank,setRank]=useState(16);
  const ranks=[4,8,16,32,64];
  const player=usePlayer(4);
  const descriptions=[
    t("La projection de base W reste figée.","The base projection W stays frozen."),
    t("Les deux facteurs apprennent une mise à jour avec une dimension intermédiaire r.","The two factors learn an update with intermediate width r."),
    t("Multipliez les facteurs puis appliquez le coefficient α/r.","Multiply the factors, then apply the factor α/r."),
    t("Ajoutez la mise à jour à la projection d’origine.","Add the update to the original projection."),
  ];
  const full=4096**2, trained=2*4096*rank;
  return <>
    <Options label={t("Rang r","Rank r")} options={ranks.map(String)} selected={ranks.indexOf(rank)} onChange={(i)=>setRank(ranks[i])}/>
    <Options label={t("Étapes LoRA","LoRA steps")} options={[t("Geler W","Freeze W"),t("Facteurs","Factors"),t("Mise à jour","Update"),t("Combiner","Combine")]} selected={player.step} onChange={player.select}/>
    <div className="metrics">
      <div><small>W</small><strong>4 096 × 4 096</strong></div>
      {player.step>=1&&<><div><small>A</small><strong>{rank} × 4 096</strong></div><div><small>B</small><strong>4 096 × {rank}</strong></div></>}
      {player.step>=2&&<div><small>ΔW</small><strong>(32/{rank})BA</strong></div>}
      {player.step===3&&<div><small>W′</small><strong>W + ΔW</strong></div>}
    </div>
    <p className="lab-note">{descriptions[player.step]} {t("Paramètres entraînables","Trainable parameters")} {format(locale,trained,0)} / {format(locale,full,0)}.</p>
    <Playback player={player} count={4} locale={locale}/>
  </>;
}

export function ToolLoop({locale}:{locale:Locale}) {
  const t=(fr:string,en:string)=>tr(locale,fr,en);
  const [allowed,setAllowed]=useState(true);
  const player=usePlayer(4);
  const product=2847*9183;
  const descriptions=[
    t("Le modèle propose un appel structuré.","The model proposes a structured call."),
    allowed?t("L’application autorise l’appel et vérifie les arguments.","The application authorizes the call and validates the arguments."):t("L’application refuse l’appel pour cet utilisateur.","The application denies the call for this user."),
    allowed?t("La fonction calcule le produit.","The function computes the product."):t("L’application renvoie un refus d’autorisation.","The application returns a permission error."),
    allowed?t("La réponse utilise le résultat de la fonction.","The response uses the function result."):t("La réponse explique que l’outil n’a pas pu être exécuté.","The response explains that the tool could not run."),
  ];
  return <>
    <Options label={t("Autorisation","Permission")} options={[t("Autorisée","Allowed"),t("Refusée","Denied")]} selected={allowed?0:1} onChange={(i)=>setAllowed(i===0)}/>
    <Options label={t("Étape","Stage")} options={[t("Demande","Request"),t("Vérification","Check"),t("Exécution","Execution"),t("Réponse","Reply")]} selected={player.step} onChange={player.select}/>
    <p className="lab-note" aria-live="polite">{descriptions[player.step]} {player.step===0?<code>multiply(a=2847, b=9183)</code>:null}
      {player.step>=2&&allowed&&<strong> {format(locale,product,0)}</strong>}</p>
    <Playback player={player} count={4} locale={locale}/>
  </>;
}

export function VisionFlow({locale}:{locale:Locale}) {
  const t=(fr:string,en:string)=>tr(locale,fr,en);
  const player=usePlayer(6);
  const labels=[t("Pixels","Pixels"),"Patches",t("Attention","Attention"),t("Consigne","Prompt"),t("Projection","Projector"),t("Réponse","Answer")];
  const steps=[
    t("L’image d’entrée comporte 224 × 224 pixels, avec trois canaux R, V et B.","The image contains 224 × 224 pixels with three RGB channels."),
    t("Le réseau visuel transforme des patchs de l’image en vecteurs.","The vision encoder maps image patches to vectors."),
    t("L’attention permet aux représentations des patchs d’échanger des informations. L’exemple met en relation le museau et l’oreille.","Attention lets patch representations exchange information. This example connects the snout and ear."),
    t("La question est transformée en tokens textuels.","The question is converted into text tokens."),
    t("Le projecteur ramène chaque représentation visuelle de 1 152 à 2 048 dimensions pour l’insérer dans la séquence.","The projector maps each visual representation from 1,152 to 2,048 dimensions for use in the sequence."),
    t("Le décodeur utilise l’image et la question comme contexte pour produire la réponse « brown » (marron).","The decoder uses the image and question as context to generate “brown”."),
  ];
  return <>
    <Options label={t("Étapes du modèle","Model stages")} options={labels} selected={player.step} onChange={player.select}/>
    {player.step===0&&<div className="matrix-grid"><NumberGrid label="R · G · B" values={[[110,79,61],[96,67,49],[84,55,37],[61,32,16]]} locale={locale}/></div>}
    {player.step===3&&<p><code>{"<bos> answer en What color is the dog ?"}</code></p>}
    {player.step===4&&<div className="metrics"><div><small>{t("Vecteur visuel","Vision vector")}</small><strong>1 152</strong></div><div><small>{t("Largeur du décodeur","Decoder width")}</small><strong>2 048</strong></div></div>}
    <p className="lab-note" aria-live="polite">{steps[player.step]}</p>
    <Playback player={player} count={6} locale={locale}/>
  </>;
}

