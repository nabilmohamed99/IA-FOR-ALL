import { architecture } from "@/content/architecture";
import { transformerLessons } from "@/content/transformer";
import { pretraining } from "@/content/pretraining";
import { posttraining } from "@/content/posttraining";
import { advanced, vision } from "@/content/advanced";
import type { Locale, Localized } from "./types";
import archive from "@/content/archive-audit.json";

export { archive };
export const courses = [
  { id:"llm-fundamentals", icon:"layers", tone:"mint", title:{fr:"Fondamentaux des LLM",en:"LLM Fundamentals"},
    description:{fr:"Du premier token à l’entraînement complet d’un modèle de langage.",en:"From the first token to training a language model."}},
  { id:"advanced", icon:"boxes", tone:"iris", title:{fr:"IA avancée",en:"Advanced AI"},
    description:{fr:"Explorez les méthodes d’adaptation et les architectures à grande échelle.",en:"Explore model adaptation methods and architectures at scale."}},
  { id:"vlm", icon:"scan", tone:"peach", title:{fr:"Modèles vision-langage",en:"Vision-Language Models"},
    description:{fr:"Découvrez comment un modèle relie et interprète images et texte.",en:"See how a model connects and interprets images and text."}},
] as const;
const translated: Record<string, Localized<string>> = {
  architecture:{fr:"Architecture",en:"Architecture"},
  "pre-training":{fr:"Pré-entraînement",en:"Pre-training"},
  "post-training":{fr:"Post-entraînement",en:"Post-training"},
  distillation:{fr:"Distillation",en:"Distillation"},
  "linear-attention":{fr:"Attention linéaire",en:"Linear attention"},
  lora:{fr:"LoRA",en:"LoRA"},
  "mixture-of-experts":{fr:"Mélange d’experts",en:"Mixture of experts"},
  optimizers:{fr:"Optimiseurs",en:"Optimizers"},
  "reinforcement-learning":{fr:"Apprentissage par renforcement",en:"Reinforcement learning"},
  foundations:{fr:"Fondations",en:"Foundations"},
};
export const lessons = [...architecture, ...transformerLessons, ...pretraining, ...posttraining, ...advanced, ...vision];
export const chapters = archive.chapters.map((c) => ({ ...c,
  title: translated[c.id] ?? {fr:c.chapter,en:c.chapter},
  lessons:lessons.filter((lesson)=>lesson.course === c.course && lesson.chapter === c.id),
}));
export function lessonHref(locale: Locale, id: string) {
  return `/${locale}/courses/${id}`;
}
export function chapterHref(locale: Locale, course: string, chapter: string) {
  return lessonHref(locale, `${course}/${chapter}`);
}
export function navigation(locale: Locale, titles?:Readonly<Record<string,string>>|null) {
  return courses.map((course) => ({ id:course.id, title:course.title[locale], icon:course.icon,
    chapters:chapters.filter((chapter)=>chapter.course===course.id).map((chapter)=>({
      id:chapter.id, title:chapter.title[locale],
      lessons:chapter.lessons.map((lesson)=>({ id:lesson.id, title:titles?.[lesson.id]??lesson.text[locale].title })),
    })),
  }));
}

export function searchIndex(locale: Locale, titles?:Readonly<Record<string,string>>|null) {
  return lessons.map((lesson) => {
    const { title, intro, objectives, sections, takeaway } = lesson.text[locale];
    const chapter = chapters.find((c) => c.course === lesson.course && c.id === lesson.chapter);
    const course = courses.find((c) => c.id === lesson.course);
    return { id:lesson.id, title:titles?.[lesson.id]??title, context:[course?.title[locale], chapter?.title[locale]].filter(Boolean).join(" / "),
      keywords:[title,intro, ...objectives, ...sections.flatMap((s)=>[s.title,...s.paragraphs]), takeaway].join(" ") };
  });
}
