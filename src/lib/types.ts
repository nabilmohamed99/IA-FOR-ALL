export type Locale = "fr" | "en";
export type Localized<T> = Record<Locale, T>;
export const locales = ["fr", "en"] as const;
export function isLocale(value: string): value is Locale {
  return value === "fr" || value === "en";
}
export type LabId = "network" | "tokens" | "embeddings" | "position" | "attention";

export type Section = {
  id: string;
  title: string;
  paragraphs: string[];
  formula?: string;
  code?: string;
  lab?: LabId;
};

export type Question = {
  id: string;
  kind: "single" | "multiple" | "reasoning" | "code";
  prompt: string;
  choices: string[];
  correct: number[];
  explanation: string;
  review: string;
  code?: string;
};

export type LessonText = {
  title: string;
  intro: string;
  objectives: string[];
  sections: Section[];
  takeaway: string;
  questions: Question[];
};

export type Lesson = {
  id: string;
  course: string;
  chapter: string;
  slug: string;
  minutes: number;
  text: Localized<LessonText>;
  references?: { label: string; url: string }[];
};

export type ArchiveInline = { text: string; kind?: "math" | "code" | "strong" | "em" | "link"; href?: string; lessonId?: string };
export type ArchiveBlock =
  | { kind: "paragraph" | "quote"; parts: ArchiveInline[] }
  | { kind: "heading"; id: string; title: string; level: number }
  | { kind: "math" | "code"; value: string; language?: string }
  | { kind: "image"; asset: string | null; alt: string; localizedAsset?:string; animated?:boolean }
  | { kind: "embed"; title: string; index?: number }
  | { kind: "list"; ordered: boolean; start: number; items: ArchiveBlock[][] }
  | { kind: "table"; rows: ArchiveInline[][][]; header: boolean }
  | { kind: "quiz"; expected: number; prompt: string; choices: string[] };
export type ArchivePage = {
  id: string;
  title: string;
  kind: "lesson" | "quiz";
  blocks: ArchiveBlock[];
};

