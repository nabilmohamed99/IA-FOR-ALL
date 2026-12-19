import { chapter } from "./authoring";
type Pair = [string, string];
type Topic = [title: Pair, first: Pair, second: Pair];
export type Compact = [slug: string, title: Pair, intro: Pair, first: Topic, second: Topic, takeaway: Pair, prompt: Pair, answers: [Pair, Pair, Pair], explanation: Pair, formula?: string, reference?: [string, string]];
export function compact(course: string, section: string, rows: Compact[]) {
  return chapter(course, section, rows.map(([slug, title, intro, a, b, takeaway, prompt, answers, explain, formula, ref], index) => {
    const correct = index % answers.length;
    const ordered = [...answers.slice(1, correct + 1), answers[0], ...answers.slice(correct + 1)];
    return ({
    slug, title, intro, minutes: 8,
    objectives: [[a[0][0], b[0][0]], [a[0][1], b[0][1]]],
    topics: [a,b].map(([title, first, second], i) => ({
      id: i ? "application" : "principle", title,
      text: [[first[0],second[0]], [first[1],second[1]]],
      formula: i ? undefined : formula,
    })),
    takeaway,
    exercises:[{
      prompt, answers:[ordered.map((v)=>v[0]),ordered.map((v)=>v[1])],
      correct:[correct], explain, review:b[0], kind:"reasoning",
    }],
    references: ref ? [{label:ref[0],url:ref[1]}] : undefined,
  });
  }));
}
