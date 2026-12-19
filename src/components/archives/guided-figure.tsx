"use client";
import { Waypoints } from "lucide-react";
import type { Locale } from "@/lib/types";
import { tr } from "@/lib/locale";
import { guidedScenes, type GuidedSceneId } from "./guided-scenes";
import { FigureBody, Playback, usePlayer } from "./figure-ui";

export function GuidedFigure({id,caption,locale}:{id:GuidedSceneId;caption:string;locale:Locale}) {
  const steps=guidedScenes[id];
  const player=usePlayer(steps.length);
  return <figure className="lab archive-figure" data-testid={id}>
    <div className="lab-heading"><span className="lab-heading-icon"><Waypoints size={18}/></span><h3>{tr(locale,"Schéma par étapes","Step-by-step diagram")}</h3></div>
    <FigureBody label={tr(locale,"Schéma par étapes","Step-by-step diagram")}>
      <ol className="process-flow" aria-label={tr(locale,"Étapes du schéma","Diagram stages")}>
        {steps.map(([fr,en],i)=><li key={en}><button type="button" aria-pressed={i===player.step} onClick={()=>player.select(i)}>{tr(locale,fr,en)}</button></li>)}
      </ol>
      <p className="lab-note process-detail" aria-live={player.running?"off":"polite"}>{tr(locale,steps[player.step][2],steps[player.step][3])}</p>
      <Playback player={player} count={steps.length} locale={locale}/>
    </FigureBody>
    <figcaption>{caption}</figcaption>
  </figure>;
}

