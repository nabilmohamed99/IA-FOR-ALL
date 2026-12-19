"use client";
import Link from "next/link";
import { BookOpen, Boxes, Layers3, ScanLine, ChevronRight, Clock3, Bookmark, CheckCircle2 } from "lucide-react";
import { useProgress } from "@/lib/progress";
import { tr } from "@/lib/locale";
import type { Locale } from "@/lib/types";

const icons={layers:Layers3,boxes:Boxes,scan:ScanLine};
export type CourseCardData={id:string; title:string; description:string; tone:string; icon:keyof typeof icons; chapterCount:number; lessonIds:string[]};
export type LessonCardData={id:string; title:string; intro:string; minutes:number};

export function CourseCards({locale,cards}:{locale:Locale;cards:CourseCardData[]}) {
  const {completed}=useProgress();
  return <div className="course-cards">{cards.map((course)=>{
    const Icon=icons[course.icon];
    const done=course.lessonIds.filter((id)=>completed.includes(id)).length;
    const total=course.lessonIds.length;
    return <Link key={course.id} href={`/${locale}/courses/${course.id}`} className={`course-card tone-${course.tone}`}>
      <div className="course-card-top"><span className="course-symbol"><Icon size={23}/></span><ChevronRight size={18} className="card-chevron"/></div>
      <h3>{course.title}</h3>
      <p>{course.description}</p>
      <div className="course-metadata"><span><BookOpen size={15}/>{total} {tr(locale,total===1?"leçon":"leçons",total===1?"lesson":"lessons")}</span><span>{course.chapterCount} {tr(locale,course.chapterCount===1?"chapitre":"chapitres",course.chapterCount===1?"chapter":"chapters")}</span></div>
      <div className="inline-progress"><progress max={total||1} value={done} aria-label={tr(locale,"Leçons terminées","Completed lessons")}/><span>{total?Math.round(done/total*100):0}%</span></div>
    </Link>;
  })}</div>;
}

export function LessonCards({locale,cards}:{locale:Locale;cards:LessonCardData[]}) {
  const {completed,bookmarks}=useProgress();
  return <div className="lesson-cards">{cards.map((lesson)=>{
    const done=completed.includes(lesson.id);
    return <Link key={lesson.id} href={`/${locale}/courses/${lesson.id}`} className="lesson-card">
      <span className={`lesson-card-icon ${done?"accent":""}`}>{done?<CheckCircle2 size={21}/>:<BookOpen size={21}/>}</span>
      <div><h3>{lesson.title}</h3><p>{lesson.intro}</p></div>
      <div className="lesson-card-time">{bookmarks.includes(lesson.id)&&<Bookmark size={15} fill="currentColor"/>}<Clock3 size={15}/> {lesson.minutes} min <ChevronRight size={16}/></div>
    </Link>;
  })}</div>;
}

export function Resume({locale,first,title,known}:{locale:Locale;first:string;title:string;known:{id:string;title:string}[]}) {
  const {last}=useProgress();
  const resume=known.find((item)=>item.id===last);
  return <Link className="button button-primary" title={resume?.title??title} href={`/${locale}/courses/${resume?.id??first}`}>
    {resume ? tr(locale,"Reprendre ma leçon","Resume my lesson") : tr(locale,"Commencer à apprendre","Start learning")}
  </Link>;
}

export function ChapterProgress({locale,ids}:{locale:Locale;ids:string[]}) {
  const {completed}=useProgress();
  const count=ids.filter((id)=>completed.includes(id)).length;
  return <small className="chapter-progress"><progress max={ids.length||1} value={count} aria-label={tr(locale,"Progression","Progress")}/>{count}/{ids.length} {tr(locale,"terminées","complete")}</small>;
}

