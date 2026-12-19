import assert from "node:assert/strict";
import katex from "katex";
import { diagrams } from "../src/content/diagrams";
import { archive, chapters, courses, lessons } from "../src/lib/catalog";
import { locales } from "../src/lib/types";

assert.equal(new Set(lessons.map((lesson)=>lesson.id)).size,lessons.length,"Duplicate lessons");
const sources=archive.pages.filter((entry)=>entry.kind==="lesson"&&(entry.status==="imported"||entry.status==="partial"));
assert.deepEqual(lessons.map((lesson)=>lesson.id).sort(),sources.map((item)=>item.id).sort(),"Public curriculum and captured lesson IDs differ");

function text(value:string) {assert(value.trim().length>0,"Missing localized text");}
for(const lesson of lessons) {
  assert(courses.some((course)=>course.id===lesson.course),"Unknown course");
  assert(chapters.some((chapter)=>chapter.course===lesson.course&&chapter.id===lesson.chapter),"Unknown chapter");
  assert(lesson.text.fr.sections.some((s)=>s.lab)||diagrams[lesson.id]?.length>=2,"Missing interactive diagram");
  const signature=(locale:"fr"|"en")=>lesson.text[locale].sections.map((s)=>[s.id,s.lab??null]);
  assert.deepEqual(signature("fr"),signature("en"),"Localized sections differ");
  assert.deepEqual(lesson.text.fr.questions.map((q)=>q.id),lesson.text.en.questions.map((q)=>q.id),"Localized quiz IDs differ");
  for(const locale of locales) {
    const content=lesson.text[locale];
    [content.title,content.intro,content.takeaway,...content.objectives].forEach(text);
    assert(content.sections.length>=2&&content.questions.length>0,lesson.id);
    assert.equal(new Set(content.sections.map((section)=>section.id)).size,content.sections.length);
    for(const section of content.sections) {
      text(section.title);
      assert(section.paragraphs.length>0,lesson.id);
      section.paragraphs.forEach(text);
      if(section.formula) katex.renderToString(section.formula,{throwOnError:true,strict:"ignore"});
    }
    for(const q of content.questions) {
      [q.prompt,q.explanation,q.review,...q.choices].forEach(text);
      assert(q.correct.length>0&&q.choices.length>=2,lesson.id);
      assert.equal(new Set(q.correct).size,q.correct.length,lesson.id);
      assert(q.correct.every((answer)=>Number.isInteger(answer)&&answer>=0&&answer<q.choices.length),lesson.id);
      assert.equal(q.kind==="multiple",q.correct.length>1,lesson.id);
    }
  }
}
assert.equal(archive.totals.imported,sources.length);
for(const chapter of archive.missing) {
  assert(chapter.expected>chapter.available);
  assert(chapters.some((c)=>c.id===chapter.chapter&&c.course===chapter.course));
}
console.log(`${lessons.length} lessons validated in FR and EN. ${archive.missing.length} source gaps documented.`);

