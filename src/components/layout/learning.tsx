"use client";
import Link from "next/link";
import { Bookmark, FileQuestion } from "lucide-react";
import { CourseCards, LessonCards, type CourseCardData, type LessonCardData } from "./course-cards";
import { useProgress } from "@/lib/progress";
import { tr } from "@/lib/locale";
import type { Locale } from "@/lib/types";

export function Learning({locale,cards,lessonCards,quizCards}:{locale:Locale;cards:CourseCardData[];lessonCards:LessonCardData[];quizCards:{id:string;title:string}[]}) {
  const {bookmarks,last,quizzes,completed}=useProgress();
  const favorites=lessonCards.filter((item)=>bookmarks.includes(item.id));
  const current=lessonCards.find((item)=>item.id===last);
  const attempts=[...lessonCards,...quizCards].filter((item)=>Object.hasOwn(quizzes,item.id));
  const t=(fr:string,en:string)=>tr(locale,fr,en);
  return <div className="wrap directory">
    <header className="page-heading"><p className="eyebrow">{t("Espace personnel","Personal space")}</p><h1>{t("Mon apprentissage","My learning")}</h1><p>{completed.filter((id)=>lessonCards.some((item)=>item.id===id)).length} / {lessonCards.length} {t("leçons terminées","lessons completed")}</p>
      {current&&<Link className="button button-primary" href={`/${locale}/courses/${current.id}`}>{t("Reprendre","Resume")} · {current.title}</Link>}
    </header>
    <section className="progress-section"><h2>{t("Progression par parcours","Progress by course")}</h2><CourseCards locale={locale} cards={cards}/></section>
    <section className="progress-section"><h2><Bookmark size={21}/>{t("Favoris","Bookmarks")}</h2>{favorites.length?<LessonCards locale={locale} cards={favorites}/>:<p className="muted">{t("Vos leçons mises en favori apparaîtront ici.","Bookmarked lessons will appear here.")}</p>}</section>
    <section className="progress-section"><h2><FileQuestion size={21}/>{t("Mes quiz","My quizzes")}</h2>
      {attempts.length?<div className="attempt-list">{attempts.map((item)=><Link key={item.id} href={`/${locale}/courses/${item.id}${item.id.endsWith("/chapter-quiz")?"":"#quiz"}`}>{item.title}</Link>)}</div>:
        <p className="muted">{t("Les quiz commencés seront disponibles ici.","Started quizzes will appear here.")}</p>}
    </section>
  </div>;
}

