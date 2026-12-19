import { notFound } from "next/navigation";
import { Learning } from "@/components/layout/learning";
import { chapters, courses, lessons } from "@/lib/catalog";
import { privateLessonTitles } from "@/lib/private";
import { isLocale } from "@/lib/types";

export default async function ProgressPage({params}:{params:Promise<{locale:string}>}) {
  const {locale}=await params;
  if(!isLocale(locale)) notFound();
  const titles=await privateLessonTitles(locale);
  return <Learning locale={locale} cards={courses.map((course)=>({id:course.id,title:course.title[locale],description:course.description[locale],icon:course.icon,tone:course.tone,
    chapterCount:chapters.filter((c)=>c.course===course.id).length,
    lessonIds:lessons.filter((item)=>item.course===course.id).map((item)=>item.id),
  }))} lessonCards={lessons.map((item)=>({id:item.id,title:titles?.[item.id]??item.text[locale].title,intro:item.text[locale].intro,minutes:item.minutes}))}
  quizCards={chapters.filter((c)=>c.quiz&&c.lessons.length).map((c)=>({id:c.course+"/"+c.id+"/chapter-quiz",title:c.title[locale]}))}/>;
}

