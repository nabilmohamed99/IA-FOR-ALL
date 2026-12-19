/* eslint-disable @next/next/no-img-element */
"use client";

import { useState } from "react";
import { RotateCcw } from "lucide-react";
import { useFigureReady } from "@/components/archives/figure-ui";
import { Button } from "@/components/ui/button";
import { tr } from "@/lib/locale";
import type { Locale } from "@/lib/types";
import { courseMediaUrl } from "@/lib/course-media";

export function AnimatedCourseImage({asset,alt,locale}:{asset:string;alt:string;locale:Locale}) {
  const [replay,setReplay]=useState(0);
  const ready=useFigureReady();
  return <figure className="course-animated-image" data-testid="course-animated-image">
    <img key={replay} src={`${courseMediaUrl(asset)}${replay?`?replay=${replay}`:""}`} alt={alt} loading="lazy"/>
    <Button disabled={!ready} onClick={()=>setReplay((current)=>current+1)}><RotateCcw size={16} aria-hidden="true"/>{tr(locale,"Rejouer l’animation","Replay animation")}</Button>
  </figure>;
}
