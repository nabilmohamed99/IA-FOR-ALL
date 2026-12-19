import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { BookOpen, Check, ChevronRight, Clock3, FileQuestion, ListTree } from "lucide-react";
import { chapters, courses, lessonHref, lessons } from "@/lib/catalog";
import { tr } from "@/lib/locale";
import { isLocale, type Locale, type Lesson } from "@/lib/types";
import { privateLessonTitles, privatePage } from "@/lib/private";
import { ChapterProgress, LessonCards } from "@/components/layout/course-cards";
import { BookmarkButton, CompleteButton, Reading } from "@/components/lessons/lesson-tools";
import { Code, MathText } from "@/components/lessons/render";
import { FullContent } from "@/components/lessons/full-content";
import { Quiz } from "@/components/quizzes/quiz";
import { diagrams } from "@/content/diagrams";
import { ProcessDiagram } from "@/components/visualizations/process";
import { Lab } from "@/components/visualizations/lab";

type Props={params:Promise<{locale:string;path:string[]}>};
type Course=(typeof courses)[number];
type Chapter=(typeof chapters)[number];

export async function generateStaticParams() {
  const quizzes=await Promise.all(chapters.filter(item=>item.quiz).map(async(item)=>{
    const id=`${item.course}/${item.id}/chapter-quiz`;
    if(item.lessons.length||(await privatePage(id,"en"))?.page.kind==="quiz") return {path:id.split("/")};
    return null;
  }));
  return [
    ...courses.map((item)=>({path:[item.id]})),
    ...chapters.map((item)=>({path:[item.course,item.id]})),
    ...quizzes.filter((item)=>item!==null),
    ...lessons.map((item)=>({path:item.id.split("/")})),
  ];
}

export async function generateMetadata({params}:Props):Promise<Metadata> {
  const {locale,path}=await params;
  if(!isLocale(locale)) return {};
  const lesson=lessons.find((item)=>item.id===path.join("/"));
  const chapter=chapters.find((item)=>item.course===path[0]&&item.id===path[1]);
  const course=courses.find((item)=>item.id===path[0]);
  const titles=lesson?await privateLessonTitles(locale):null;
  return {title:(lesson?titles?.[lesson.id]:undefined)??lesson?.text[locale].title??chapter?.title[locale]??course?.title[locale]};
}

function Breadcrumbs({locale,course,chapter,title}:{locale:Locale;course:Course;chapter?:Chapter;title?:string}) {
  return <nav className="breadcrumbs" aria-label={tr(locale,"Fil d’Ariane","Breadcrumb")}>
    <Link href={`/${locale}`}>{tr(locale,"Parcours","Courses")}</Link><ChevronRight size={13}/>
    {chapter?<Link href={lessonHref(locale,course.id)}>{course.title[locale]}</Link>:<span aria-current="page">{course.title[locale]}</span>}
    {chapter&&<><ChevronRight size={13}/>{title?<Link href={lessonHref(locale,course.id+"/"+chapter.id)}>{chapter.title[locale]}</Link>:<span aria-current="page">{chapter.title[locale]}</span>}</>}
    {title&&<><ChevronRight size={13}/><span aria-current="page">{title}</span></>}
  </nav>;
}

function CoursePage({locale,course}:{locale:Locale;course:Course}) {
  const list=chapters.filter((c)=>c.course===course.id);
  const t=(fr:string,en:string)=>tr(locale,fr,en);
  return <div className="wrap directory">
    <Breadcrumbs locale={locale} course={course}/>
    <header className="page-heading"><p className="eyebrow">{t("Parcours","Learning path")}</p><h1>{course.title[locale]}</h1><p>{course.description[locale]}</p>
      <ChapterProgress locale={locale} ids={list.flatMap((chapter)=>chapter.lessons.map((lesson)=>lesson.id))}/></header>
    <h2>{t("Chapitres","Chapters")}</h2>
    <div className="chapter-cards">{list.map((c)=><Link key={c.id} className="chapter-card" href={lessonHref(locale,course.id+"/"+c.id)}>
      <span className="lesson-card-icon"><ListTree size={21}/></span><div><h3>{c.title[locale]}</h3><p>{c.lessons.length? t(`${c.lessons.length} leçon${c.lessons.length>1?"s":""}`,`${c.lessons.length} lesson${c.lessons.length>1?"s":""}`) : t("Capture de la leçon manquante","Lesson capture missing")}</p></div>
      {c.lessons.length>0&&<ChapterProgress locale={locale} ids={c.lessons.map((item)=>item.id)}/>}<ChevronRight size={17}/>
    </Link>)}</div>
  </div>;
}

async function ChapterPage({locale,course,chapter}:{locale:Locale;course:Course;chapter:Chapter}) {
  const t=(fr:string,en:string)=>tr(locale,fr,en);
  const quizId=`${course.id}/${chapter.id}/chapter-quiz`;
  const [titles,capturedQuiz]=await Promise.all([
    privateLessonTitles(locale),
    chapter.quiz&&!chapter.lessons.length?privatePage(quizId,locale):null,
  ]);
  return <div className="wrap directory">
    <Breadcrumbs locale={locale} course={course} chapter={chapter}/>
    <header className="page-heading"><p className="eyebrow">{t("Chapitre","Chapter")}</p><h1>{chapter.title[locale]}</h1>
      {chapter.lessons.length>0&&<ChapterProgress locale={locale} ids={chapter.lessons.map((item)=>item.id)}/>}
    </header>
    {chapter.lessons.length ? <><h2>{t("Leçons","Lessons")}</h2><LessonCards locale={locale} cards={chapter.lessons.map((lesson)=>({id:lesson.id,title:titles?.[lesson.id]??lesson.text[locale].title,intro:lesson.text[locale].intro,minutes:lesson.minutes}))}/></>
      : <div className="empty"><BookOpen size={26}/><h2>{t("Leçon indisponible","Lesson unavailable")}</h2><p>{t("La leçon apparaît dans l’inventaire, mais sa capture manque.","The inventory lists this lesson, but its capture is missing.")}</p><Link href={`/${locale}/diagnostic`}>{t("Voir le diagnostic","View content status")}</Link></div>}
    {chapter.quiz&&(chapter.lessons.length>0||capturedQuiz?.page.kind==="quiz")&&<Link className="chapter-quiz-link" href={lessonHref(locale,quizId)}><FileQuestion size={22}/><div><h3>{t("Quiz du chapitre","Chapter quiz")}</h3><p>{chapter.lessons.length?t("Vérifiez les notions des leçons de ce chapitre.","Check your understanding of the lessons in this chapter."):t("Consultez la question disponible du quiz d’origine.","Read the available question from the original quiz.")}</p></div><ChevronRight size={18}/></Link>}
  </div>;
}

async function LessonPage({locale,course,chapter,lesson}:{locale:Locale;course:Course;chapter:Chapter;lesson:Lesson}) {
  const t=(fr:string,en:string)=>tr(locale,fr,en);
  const text=lesson.text[locale];
  const [edition,titles]=await Promise.all([privatePage(lesson.id,locale),privateLessonTitles(locale)]);
  const full=edition?.page.kind==="lesson"?edition:null;
  const title=full?.page.title??text.title;
  const related=lessons.filter((item)=>item.course===course.id);
  const i=related.indexOf(lesson);
  const previous=related[i-1];
  const next=related[i+1];
  const diagram=full?null:diagrams[lesson.id]?.map(([fr,en,descriptionFr,descriptionEn])=>({label:t(fr,en),detail:t(descriptionFr,descriptionEn)}));
  const sections=full?full.page.blocks.filter((block)=>block.kind==="heading"):
    [{id:"objectives",title:t("Objectifs","Objectives")},...text.sections,{id:"summary",title:t("À retenir","Takeaways")}];
  const headings=full?sections:[...sections,{id:"quiz",title:t("Quiz","Quiz")}];
  return <div className="wrap lesson-wrap">
    <Reading id={lesson.id} locale={locale}/>
    <Breadcrumbs locale={locale} course={course} chapter={chapter} title={title}/>
    <div className="lesson-layout">
      <article className="lesson-article" id="lesson-article">
        <header className="lesson-header">
          <div className="lesson-meta"><span className="eyebrow">{t("Leçon","Lesson")}</span>{!full&&<span><Clock3 size={15}/> {lesson.minutes} min</span>}</div>
          <h1 lang={full?.language}>{title}</h1>
          {!full&&<p>{text.intro}</p>}
          {full&&locale==="fr"&&full.language==="en"&&<p>Le texte original est disponible en anglais.</p>}
          <BookmarkButton id={lesson.id} locale={locale}/>
        </header>
        <details className="mobile-toc"><summary>{t("Dans cette leçon","In this lesson")}</summary><nav>{headings.map((item)=><a key={item.id} href={`#${item.id}`}>{item.title}</a>)}</nav></details>
        {full?<FullContent page={full.page} language={full.language} locale={locale}/>:<>
        <section id="objectives" className="objectives"><h2>{t("Objectifs d’apprentissage","Learning objectives")}</h2><ul>{text.objectives.map((objective)=><li key={objective}><Check size={17}/>{objective}</li>)}</ul></section>
        {text.sections.map((section)=><section key={section.id} id={section.id} className="lesson-section">
          <h2>{section.title}</h2>
          {section.paragraphs.map((paragraph)=><p key={paragraph}>{paragraph}</p>)}
          {section.formula&&<MathText value={section.formula} block/>}
          {section.code&&<Code value={section.code} locale={locale}/>}
          {section.lab&&<Lab id={section.lab} locale={locale}/>}
        </section>)}
        {diagram&&<ProcessDiagram key={lesson.id} locale={locale} steps={diagram}/>}
        <section id="summary" className="objectives"><h2>{t("À retenir","Takeaways")}</h2><p>{text.takeaway}</p></section>
        {lesson.references?.length ? <section className="lesson-section reading-references"><h2>{t("Références","References")}</h2><ul>{lesson.references.map((ref)=><li key={ref.url}><a href={ref.url} rel="noreferrer" target="_blank">{ref.label}</a></li>)}</ul></section>:null}
        <section id="quiz" className="lesson-section"><h2>{t("Vérifiez votre compréhension","Check your understanding")}</h2><Quiz key={lesson.id} id={lesson.id} questions={text.questions} locale={locale}/></section>
        </>}
        <div className="lesson-complete"><CompleteButton id={lesson.id} locale={locale}/></div>
        <nav className="lesson-neighbors" aria-label={t("Leçons voisines","Neighboring lessons")}>
          {previous&&<Link href={lessonHref(locale,previous.id)}><small>{t("Leçon précédente","Previous lesson")}</small><strong>{titles?.[previous.id]??previous.text[locale].title}</strong></Link>}
          {next ? <Link href={lessonHref(locale,next.id)}><small>{t("Leçon suivante","Next lesson")}</small><strong>{titles?.[next.id]??next.text[locale].title}</strong></Link> :
            <Link href={lessonHref(locale,course.id)}><small>{t("Parcours","Course")}</small><strong>{t("Retour au plan du cours","Back to course outline")}</strong></Link>}
        </nav>
      </article>
      <aside className="toc" aria-label={t("Dans cette leçon","In this lesson")}><p className="eyebrow">{t("Dans cette leçon","In this lesson")}</p><nav>{headings.map((item)=><a key={item.id} href={`#${item.id}`}>{item.title}</a>)}</nav></aside>
    </div>
  </div>;
}

export default async function CatalogPage({params}:Props) {
  const {locale,path}=await params;
  if(!isLocale(locale)||path.length>3) notFound();
  const course=courses.find((item)=>item.id===path[0]);
  if(!course) notFound();
  if(path.length===1) return <CoursePage locale={locale} course={course}/>;
  const chapter=chapters.find((item)=>item.course===course.id&&item.id===path[1]);
  if(!chapter) notFound();
  if(path.length===2) return <ChapterPage locale={locale} course={course} chapter={chapter}/>;
  if(path[2]==="chapter-quiz"&&chapter.quiz) {
    const id=path.join("/");
    const edition=await privatePage(id,locale);
    const source=edition?.page.kind==="quiz"?edition:null;
    const title=source?.page.title??tr(locale,"Quiz du chapitre","Chapter quiz");
    const questions=source?[]:chapter.lessons.flatMap((item)=>item.text[locale].questions.map((q)=>({...q,id:item.slug+"-"+q.id})));
    if (!questions.length&&!source) notFound();
    return <div className="wrap directory"><Breadcrumbs locale={locale} course={course} chapter={chapter} title={title}/>
      <header className="page-heading"><p className="eyebrow">{chapter.title[locale]}</p><h1 lang={source?.language}>{title}</h1></header>
      {source?<FullContent page={source.page} language={source.language} locale={locale}/>:
        <section><Quiz id={id} questions={questions} locale={locale}/></section>}
    </div>;
  }
  const lesson=chapter.lessons.find((item)=>item.slug===path[2]);
  if(!lesson) notFound();
  return <LessonPage locale={locale} course={course} chapter={chapter} lesson={lesson}/>;
}

