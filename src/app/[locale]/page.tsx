import Link from "next/link";
import { notFound } from "next/navigation";
import { Binary, ChevronRight, CircleDot, Cpu, FlaskConical, Network, Waypoints } from "lucide-react";
import { HomeDiagram } from "@/components/layout/home-diagram";
import { CourseCards, Resume } from "@/components/layout/course-cards";
import { chapters, courses, lessonHref, lessons } from "@/lib/catalog";
import { privateLessonTitles } from "@/lib/private";
import { tr } from "@/lib/locale";
import { isLocale } from "@/lib/types";

const labs = [
  ["tokenization","token-lab",Binary,"Tokenisation","Tokenization"],
  ["the-embedding-layer","geometry",Waypoints,"Embeddings","Embeddings"],
  ["positional-encoding","wave",CircleDot,"Encodage positionnel","Positional encoding"],
  ["attention","weights",Network,"Self-attention","Self-attention"],
  ["introduction","learning",Cpu,"Réseau de neurones","Neural network"],
] as const;

export default async function Home({params}:{params:Promise<{locale:string}>}) {
  const {locale}=await params;
  if(!isLocale(locale)) notFound();
  const t=(fr:string,en:string)=>tr(locale,fr,en);
  const cards=courses.map((course)=>({...course,title:course.title[locale],description:course.description[locale],
    chapterCount:chapters.filter((chapter)=>chapter.course===course.id).length,
    lessonIds:lessons.filter((lesson)=>lesson.course===course.id).map((lesson)=>lesson.id),
  }));
  const titles=await privateLessonTitles(locale);
  const known=lessons.map((lesson)=>({id:lesson.id,title:titles?.[lesson.id]??lesson.text[locale].title}));
  return <div className="wrap home">
    <section className="hero">
      <div className="hero-copy">
        <p className="eyebrow"><span className="status-dot"/>{t("Formation interactive","Interactive learning")}</p>
        <h1>{t("Comprendre l’IA","Understand AI")} <span>{t("de l’intérieur.","from the inside.")}</span></h1>
        <p>{t("Explorez les modèles de langage pas à pas. Manipulez les concepts, observez les résultats et vérifiez votre compréhension.","Explore language models step by step. Experiment with concepts, see what changes, and check what you’ve learned.")}</p>
        <div className="hero-actions"><Resume locale={locale} first={known[0].id} title={known[0].title} known={known}/><Link className="button button-hero" href="#labs"><FlaskConical size={17}/>{t("Voir les laboratoires","Explore the labs")}</Link></div>
      </div>
      <HomeDiagram/>
    </section>
    <section id="courses" className="home-section">
      <div className="section-heading"><div><h2>{t("Les parcours","Learning paths")}</h2><p>{t("Trois parcours, de l’architecture des LLM au multimodal.","Three paths, from LLM architecture to multimodal AI.")}</p></div><span className="section-count">{lessons.length} {t("leçons","lessons")}</span></div>
      <CourseCards locale={locale} cards={cards}/>
    </section>
    <section id="labs" className="home-section">
      <div className="section-heading"><div><h2>{t("Laboratoires interactifs","Interactive labs")}</h2><p>{t("Modifiez une entrée et suivez le calcul.","Change an input and follow the computation.")}</p></div></div>
      <div className="lab-links">{labs.map(([slug,section,Icon,fr,en])=><Link key={slug} href={lessonHref(locale,"llm-fundamentals/architecture/"+slug)+"#"+section}><span className="lab-link-icon"><Icon size={20}/></span><strong>{t(fr,en)}</strong><ChevronRight size={17}/></Link>)}</div>
    </section>
  </div>;
}
