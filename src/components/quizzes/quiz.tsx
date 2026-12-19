"use client";
import { useId } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { CheckCircle2, RotateCcw, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { changeProgress, useProgress, type Attempt } from "@/lib/progress";
import { tr } from "@/lib/locale";
import type { Locale, Question } from "@/lib/types";

const blank:Attempt={cursor:0,choices:{},submitted:[]};
function success(question:Question, chosen:number[]) {
  return chosen.length===question.correct.length && chosen.every((answer)=>question.correct.includes(answer));
}

export function Quiz({id, questions,locale}:{id:string;questions:Question[];locale:Locale}) {
  const group=useId();
  const state=useProgress();
  const stored=state.quizzes[id];
  const attempt=stored && Number.isInteger(stored.cursor) && stored.cursor>=0 && stored.choices && Array.isArray(stored.submitted) ? stored : blank;
  const t=(fr:string,en:string)=>tr(locale,fr,en);
  const reduced=useReducedMotion();
  const cursor=Math.min(attempt.cursor,questions.length);
  const question=questions[cursor];
  const results=questions.filter((q)=>!success(q,attempt.choices[q.id]??[]));

  function update(next:Attempt) {
    changeProgress((current)=>({...current,quizzes:{...current.quizzes,[id]:next}}));
  }
  if (!questions.length) return null;
  if (!question) return <div className="quiz-box quiz-results">
    <CheckCircle2 size={26} className="accent"/>
    <h3>{t("Résultat du quiz","Quiz result")}</h3>
    <p className="quiz-score">{questions.length-results.length}<small> / {questions.length}</small></p>
    {results.length ? <><p>{t("Notions à revoir","Topics to revisit")}</p><ul>{Array.from(new Set(results.map((q)=>q.review))).map((topic)=><li key={topic}>{topic}</li>)}</ul></> : <p>{t("Toutes les réponses sont correctes.","All answers are correct.")}</p>}
    <Button onClick={()=>update(blank)}><RotateCcw size={16}/>{t("Recommencer le quiz","Restart quiz")}</Button>
  </div>;
  const chosen=attempt.choices[question.id]??[];
  const checked=attempt.submitted.includes(question.id);
  const multi=question.kind==="multiple";
  const instructions={
    multiple:t("Plusieurs réponses possibles","Multiple answers possible"),
    single:t("Une réponse","One answer"),
    code:t("Lecture de code","Code reading"),
    reasoning:t("Raisonnement","Reasoning"),
  };
  return <div className="quiz-box">
    <div className="quiz-header"><span>{t("Question","Question")} {cursor+1} / {questions.length}</span><span>{instructions[question.kind]}</span></div>
    <progress className="quiz-progress" max={questions.length} value={cursor+(checked?1:0)} aria-label={t("Avancement du quiz","Quiz progress")}/>
    <AnimatePresence mode="wait" initial={false}>
      <motion.div key={question.id} initial={reduced?false:{opacity:0,y:6}} animate={{opacity:1,y:0}} exit={reduced?undefined:{opacity:0,y:-4}} transition={{duration:reduced?0:.14}}>
        <fieldset>
          <legend>{question.prompt}</legend>
          {question.code&&<pre className="quiz-code"><code>{question.code}</code></pre>}
          <div className="choices">{question.choices.map((choice,index)=>{
            const active=chosen.includes(index);
            const correct=checked&&question.correct.includes(index);
            const incorrect=checked&&active&&!correct;
            return <label key={index} className={`choice ${active?"selected":""} ${correct?"correct":""} ${incorrect?"incorrect":""}`}>
              <input name={group} type={multi?"checkbox":"radio"} checked={active} disabled={checked} onChange={()=>{
                const next=multi?(active?chosen.filter((i)=>i!==index):[...chosen,index]):[index];
                update({...attempt,choices:{...attempt.choices,[question.id]:next}});
              }}/>
              <span>{choice}</span>{correct&&<CheckCircle2 size={17}/>} {incorrect&&<XCircle size={17}/>}
            </label>;
          })}</div>
        </fieldset>
        {checked&&<div className={`quiz-feedback ${success(question,chosen)?"good":"review"}`} role="status"><strong>{success(question,chosen)?t("Bonne réponse","Correct"):t("Réponse à revoir","Review this answer")}</strong><p>{question.explanation}</p></div>}
        <div className="quiz-actions">
          {checked
            ? <Button variant="primary" onClick={()=>update({...attempt,cursor:cursor+1})}>{cursor===questions.length-1?t("Voir mon score","See my score"):t("Question suivante","Next question")}</Button>
            : <Button variant="primary" disabled={!chosen.length} onClick={()=>update({...attempt,submitted:[...attempt.submitted,question.id]})}>{t("Vérifier ma réponse","Check my answer")}</Button>}
          {cursor>0&&<Button variant="ghost" onClick={()=>update({...attempt,cursor:cursor-1})}>{t("Question précédente","Previous question")}</Button>}
        </div>
      </motion.div>
    </AnimatePresence>
  </div>;
}

