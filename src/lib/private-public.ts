import type * as Private from "./private";
import { publishedCourse } from "./course-data";

export const privateEnabled:typeof Private.privateEnabled=()=>false;
export const privatePage:typeof Private.privatePage=publishedCourse.page;
export const privateFigures:typeof Private.privateFigures=publishedCourse.figures;
export const privateLessonTitles:typeof Private.privateLessonTitles=publishedCourse.lessonTitles;
export const privateAttentionExample:typeof Private.privateAttentionExample=publishedCourse.attentionExample;
export const privateMedia:typeof Private.privateMedia=async()=>null;
