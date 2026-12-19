"use client";
import { useId, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Waypoints } from "lucide-react";
import { tr } from "@/lib/locale";
import type { Locale } from "@/lib/types";

export function ProcessDiagram({locale,steps}:{locale:Locale;steps:{label:string;detail:string}[]}) {
  const [active,setActive]=useState(0);
  const id=useId();
  const reduced=useReducedMotion();
  return <div className="lab process-diagram">
    <div className="lab-heading"><span className="lab-heading-icon"><Waypoints size={19}/></span><h3>{tr(locale,"Exemple pas à pas","Step-by-step example")}</h3></div>
    <div className="lab-body">
      <ol className="process-flow">{steps.map((step,i)=><li key={step.label}>
        <button type="button" aria-pressed={i===active} aria-controls={id} onClick={()=>setActive(i)}>{step.label}</button>
      </li>)}</ol>
      <div id={id} aria-live="polite">
        <motion.p className="lab-note process-detail" key={active} initial={reduced?false:{opacity:.5}} animate={{opacity:1}}>{steps[active].detail}</motion.p>
      </div>
    </div>
  </div>;
}
