/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import type { ReactNode } from "react";
import { Code, MathText } from "@/components/lessons/render";
import { AnimatedCourseImage } from "@/components/lessons/animated-course-image";
import { AttentionFigure } from "@/components/archives/attention-figure";
import { ReplayFigure } from "@/components/archives/replay-figure";
import { SnapshotFigure } from "@/components/archives/snapshot-figure";
import { GuidedFigure } from "@/components/archives/guided-figure";
import { isGuidedScene } from "@/components/archives/guided-scenes";
import { isReplay } from "@/components/archives/replay-names";
import type { AttentionExample } from "@/components/archives/attention-math";
import { lessonHref } from "@/lib/catalog";
import { privateAttentionExample, privateFigures, type ArchiveFigureState } from "@/lib/private";
import type { ArchiveBlock, ArchiveInline, ArchivePage, Locale } from "@/lib/types";
import { tr } from "@/lib/locale";
import { courseMediaUrl } from "@/lib/course-media";

const attentionArchiveId="llm-fundamentals/architecture/attention";
const labAnchors:Record<string,string> = {
  attn_flow:"weights", word_split:"token-lab", embed_lookup:"geometry",
  pe_sin_dials:"wave", movie_forward:"learning",
};
const otherCourseLinks:Record<string,string> = {
  "/en/advanced/attention/linear-attention":"advanced/linear-attention",
  "/en/advanced/optimizers/optimizers":"advanced/optimizers",
  "/en/advanced/post-training/overview":"llm-fundamentals/post-training/overview",
};

function Inline({parts,locale}:{parts:ArchiveInline[];locale:Locale}) {
  return parts.map((part,i)=>{
    const {text,kind,href,lessonId}=part;
    if(text==="\n") return <br key={i}/>;
    const content=kind==="math"?<MathText value={text}/>:kind==="code"?<code>{text}</code>:
      kind==="strong"?<strong>{text}</strong>:kind==="em"?<em>{text}</em>:text;
    const id=lessonId??(href&&otherCourseLinks[href]);
    if(id) {
      const hash=href?.includes("#")?href.slice(href.indexOf("#")):"";
      return <Link key={i} href={lessonHref(locale,id)+hash}>{content}</Link>;
    }
    if(href?.startsWith("#")) return <a key={i} href={href}>{content}</a>;
    if(href&&/^https?:\/\//.test(href)) return <a key={i} href={href} rel="noreferrer" target="_blank">{content}</a>;
    return <span key={i}>{content}</span>;
  });
}

type FigureContext = { example: AttentionExample | null; states: ArchiveFigureState[] };

function Blocks({blocks,locale,figures}:{blocks:ArchiveBlock[];locale:Locale;figures:FigureContext}) {
  return blocks.map((block,i)=>{
    switch(block.kind) {
      case "paragraph":{
        if (figures.example) {
          const transclusion=/^!\[\[visualizations\/attn_value\.html\|(.+)\]\]$/.exec(block.parts.map((part)=>part.text).join("").trim());
          if (transclusion) return <AttentionFigure key={i} id="attn_value" caption={transclusion[1]} locale={locale} example={figures.example}/>;
        }
        return <p key={i}><Inline parts={block.parts} locale={locale}/></p>;
      }
      case "quote":return <blockquote key={i}><Inline parts={block.parts} locale={locale}/></blockquote>;
      case "heading":{
        const H=block.level<=2?"h2":block.level===3?"h3":"h4";
        return <H key={i} id={block.id}>{block.title}</H>;
      }
      case "math":return <MathText key={i} value={block.value} block/>;
      case "code":return <Code key={i} value={block.value} language={block.language} locale={locale}/>;
      case "image":{
        const asset=block.localizedAsset??block.asset;
        if(!asset) return <p className="archive-notice" key={i}>{tr(locale,"Image indisponible","Image unavailable")} · {block.alt}</p>;
        if(block.animated) return <AnimatedCourseImage key={i} asset={asset} alt={block.alt} locale={locale}/>;
        return <figure key={i}><img src={courseMediaUrl(asset)} alt={block.alt} loading="lazy"/></figure>;
      }
      case "embed":{
        const state=block.index===undefined?undefined:figures.states[block.index];
        const anchor=state?labAnchors[state.id]:undefined;
        if (state && figures.example) {
          return <div key={i} id={anchor}><AttentionFigure id={state.id} caption={block.title} locale={locale} example={figures.example}/></div>;
        }
        if (state && isReplay(state.id)) {
          return <div key={i} id={anchor}><ReplayFigure id={state.id} caption={block.title} locale={locale}/></div>;
        }
        if (state && isGuidedScene(state.id)) {
          return <GuidedFigure key={i} id={state.id} caption={block.title} locale={locale}/>;
        }
        if (state?.captured) return <div key={i} id={anchor}><SnapshotFigure state={state} caption={block.title} locale={locale}/></div>;
        return <figure className="archive-snapshot" key={i}>
          <figcaption>{block.title}</figcaption>
          <p className="lab-note">{tr(locale,"Visuel original indisponible.","Original visual unavailable.")}</p>
        </figure>;
      }
      case "list":{
        const items=block.items.map((item,j)=><li key={j}><Blocks blocks={item} locale={locale} figures={figures}/></li>);
        return block.ordered?<ol key={i} start={block.start}>{items}</ol>:<ul key={i}>{items}</ul>;
      }
      case "table": {
        const row=(cells:ArchiveInline[][],index:number,Tag:"td"|"th")=><tr key={index}>{cells.map((parts,j)=><Tag key={j}><Inline parts={parts} locale={locale}/></Tag>)}</tr>;
        return <div key={i} className="table-scroll"><table>{block.header&&block.rows.length>0&&<thead>{row(block.rows[0],0,"th")}</thead>}<tbody>{block.rows.slice(block.header?1:0).map((cells,j)=>row(cells,j,"td"))}</tbody></table></div>;
      }
      case "quiz":return <section key={i}><p className="archive-notice">{tr(locale,`Question 1 sur ${block.expected} du quiz d’origine. Correction indisponible.`,`Question 1 of ${block.expected} from the original quiz. Answer key unavailable.`)}</p><h3>{block.prompt}</h3><ul>{block.choices.map((choice,j)=><li key={j}>{choice}</li>)}</ul></section>;
    }
  }) as ReactNode;
}

export async function FullContent({page,locale,language}:{page:ArchivePage;locale:Locale;language:Locale}) {
  const [states,example]=await Promise.all([
    privateFigures(page.id,locale),
    page.id===attentionArchiveId?privateAttentionExample():null,
  ]);
  return <div className="archive-prose" lang={language} data-testid="full-lesson-content">
    <Blocks blocks={page.blocks} locale={locale} figures={{example,states:states??[]}}/>
  </div>;
}
