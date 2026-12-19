"use client";
import { FlaskConical } from "lucide-react";
import { tr } from "@/lib/locale";
import type { Locale } from "@/lib/types";
import { Projection } from "./attention-projections";
import { Mask, Blend } from "./attention-mask-blend";
import { MultiHead, FullFlow, Cache, Sharing } from "./attention-flow";
import { FigureBody } from "./figure-ui";
import type { AttentionExample } from "./attention-math";

const headings = {
  attn_input: ["Construire le vecteur d’entrée", "Build the input vector"],
  attn_query: ["Projeter les requêtes", "Project the queries"],
  attn_key: ["Projeter les clés", "Project the keys"],
  attn_value: ["Projeter les valeurs", "Project the values"],
  attn_scores: ["Calculer les scores", "Compute the scores"],
  attn_mask: ["Explorer le masque causal", "Explore the causal mask"],
  attn_blend: ["Pondérer les vecteurs valeurs", "Blend the value vectors"],
  multi_head: ["Suivre l’attention multi-tête", "Follow multi-head attention"],
  attn_flow: ["Parcourir toute la couche d’attention", "Trace the whole attention layer"],
  kv_cache: ["Construire le cache K/V", "Build the K/V cache"],
  attn_kv_sharing: ["Comparer MHA, GQA et MQA", "Compare MHA, GQA, and MQA"],
} as const;

export function AttentionFigure({id,caption,locale,example}:{id:string;caption:string;locale:Locale;example:AttentionExample}) {
  if (!Object.hasOwn(headings,id)) return null;
  const [fr,en]=headings[id as keyof typeof headings];
  return <figure className="lab archive-figure" data-testid={id}>
    <div className="lab-heading"><span className="lab-heading-icon"><FlaskConical size={18}/></span><h3>{tr(locale,fr,en)}</h3></div>
    <FigureBody label={tr(locale,fr,en)}>
      {id==="attn_input"&&<Projection kind="input" locale={locale} example={example}/>}
      {id==="attn_query"&&<Projection kind="query" locale={locale} example={example}/>}
      {id==="attn_key"&&<Projection kind="key" locale={locale} example={example}/>}
      {id==="attn_value"&&<Projection kind="value" locale={locale} example={example}/>}
      {id==="attn_scores"&&<Projection kind="scores" locale={locale} example={example}/>}
      {id==="attn_mask"&&<Mask locale={locale}/>}
      {id==="attn_blend"&&<Blend locale={locale} example={example}/>}
      {id==="multi_head"&&<MultiHead locale={locale}/>}
      {id==="attn_flow"&&<FullFlow locale={locale} example={example}/>}
      {id==="kv_cache"&&<Cache locale={locale}/>}
      {id==="attn_kv_sharing"&&<Sharing locale={locale}/>}
    </FigureBody>
    <figcaption>{caption}</figcaption>
  </figure>;
}

