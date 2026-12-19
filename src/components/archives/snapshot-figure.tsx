/* eslint-disable @next/next/no-img-element */
import type { Locale } from "@/lib/types";
import type { ArchiveFigureState } from "@/lib/private";
import { tr } from "@/lib/locale";
import { courseMediaUrl } from "@/lib/course-media";

export function SnapshotFigure({state,caption,locale}:{state:ArchiveFigureState;caption:string;locale:Locale}) {
  const t=(fr:string,en:string)=>tr(locale,fr,en);
  const video=state.video;
  if(video&&/^[\w-]{11}$/.test(video.id)) {
    return <figure className="archive-snapshot" data-testid="course-video">
      <figcaption>{caption}</figcaption>
      {video.poster&&<img src={courseMediaUrl(video.poster)} alt="" loading="lazy"/>}
      {video.title&&<p lang="en">{video.title}</p>}
      <a href={`https://www.youtube.com/watch?v=${video.id}`} target="_blank" rel="noreferrer">
        {t("Voir la vidéo sur YouTube","Watch the video on YouTube")}
      </a>
    </figure>;
  }
  const graphics=state.graphics??[];
  return <figure className="archive-snapshot">
    <figcaption>{caption}</figcaption>
    {graphics.length ? <div className="archive-snapshot-graphics">{graphics.map((graphic,index)=><img key={graphic} src={courseMediaUrl(graphic)} alt={index===0?caption:""} loading="lazy"/>)}</div> :
      state.lines?.length ? <p className="archive-snapshot-lines" lang={state.language??"en"}>{state.lines.join(" · ")}</p>:null}
    <p className="lab-note">{t("Visuel d’origine affiché dans son état capturé.","Original visual shown in its captured state.")}</p>
  </figure>;
}

