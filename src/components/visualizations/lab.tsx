"use client";
import { FlaskConical } from "lucide-react";
import type { LabId, Locale } from "@/lib/types";
import { tr } from "@/lib/locale";
import { Tokens } from "./tokens";
import { Embeddings, Position } from "./geometry";
import { Attention } from "./attention";
import { Network } from "./network";

const titles={
  tokens:["Encodeur UTF‑8 et BPE","UTF‑8 and BPE encoder"],
  embeddings:["Géométrie des embeddings","Embedding geometry"],
  position:["Fréquences positionnelles","Positional frequencies"],
  attention:["Calcul de self-attention","Self-attention computation"],
  network:["Propagation et apprentissage","Forward pass and learning"],
} as const;
const components={tokens:Tokens,embeddings:Embeddings,position:Position,attention:Attention,network:Network};

export function Lab({id,locale}:{id:LabId;locale:Locale}) {
  const Component=components[id];
  return <div className="lab" data-testid={`lab-${id}`}>
    <div className="lab-heading"><span className="lab-heading-icon"><FlaskConical size={19}/></span><div><span className="eyebrow">{tr(locale,"Laboratoire interactif","Interactive lab")}</span><h3>{tr(locale,titles[id][0],titles[id][1])}</h3></div></div>
    <Component locale={locale}/>
  </div>;
}
