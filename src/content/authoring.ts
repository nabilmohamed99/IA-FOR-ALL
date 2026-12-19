import type { LabId, Lesson, Localized, Question, Section } from "@/lib/types";

type Pair = [fr: string, en: string];
type Text = [fr: string[], en: string[]];
type Topic = { id: string; title: Pair; text: Text; formula?: string; code?: string; lab?: LabId };
type Exercise = { prompt: Pair; answers: Text; correct: number[]; explain: Pair; review: Pair; kind?: Question["kind"]; code?: string };
type Draft = {
  slug: string;
  minutes: number;
  title: Pair;
  intro: Pair;
  objectives: Text;
  topics: Topic[];
  takeaway: Pair;
  exercises: Exercise[];
  references?: Lesson["references"];
};

export function chapter(course: string, chapter: string, drafts: Draft[]): Lesson[] {
  return drafts.map(({ slug, minutes, title, intro, objectives, topics, takeaway, exercises, references }) => {
    const text = Object.fromEntries((["fr", "en"] as const).map((locale, i) => {
      const sections: Section[] = topics.map(({ id, title, text, ...extras }) =>
        ({ id, title: title[i], paragraphs: text[i], ...extras }));
      const questions: Question[] = exercises.map(({ prompt, answers, correct, explain, review, kind, code }, q) =>
        ({ id: `q-${q + 1}`, kind: kind ?? (correct.length > 1 ? "multiple" : "single"),
           prompt: prompt[i], choices: answers[i], correct, explanation: explain[i], review: review[i], code }));
      return [locale, { title: title[i], intro: intro[i], objectives: objectives[i], sections, takeaway: takeaway[i], questions }];
    })) as Localized<Lesson["text"]["fr"]>;
    return { id: [course, chapter, slug].join("/"), course, chapter, slug, minutes, text, references };
  });
}

