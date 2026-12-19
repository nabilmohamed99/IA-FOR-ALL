import { createCourseReader, publishedCourse } from "./course-data";

export type { ArchiveFigureState } from "./course-data";

const root=process.env.ACADEMY_PRIVATE_ROOT;

export function privateEnabled() {
  return Boolean(root)&&process.env.NODE_ENV==="development"&&process.env.ACADEMY_PRIVATE==="1"
    &&!process.env.VERCEL&&!process.env.CI;
}

const reader=privateEnabled()&&root?createCourseReader(root):publishedCourse;

export const privatePage=reader.page;
export const privateFigures=reader.figures;
export const privateAttentionExample=reader.attentionExample;
export const privateLessonTitles=reader.lessonTitles;
export const privateMedia=async(name:string)=>privateEnabled()?reader.media(name):null;
