"use client";
import { useEffect, useState } from "react";
import { Bookmark, Check, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { changeProgress, toggle, useProgress } from "@/lib/progress";
import type { Locale } from "@/lib/types";
import { tr } from "@/lib/locale";

export function Reading({id,locale}:{id:string;locale:Locale}) {
  const [read,setRead]=useState(0);
  useEffect(()=>{
    changeProgress((current)=>current.last===id?current:{...current,last:id});
    function onScroll() {
      const article=document.getElementById("lesson-article");
      if(!article) return;
      const bounds=article.getBoundingClientRect();
      const total=Math.max(1,bounds.height-window.innerHeight+140);
      setRead(Math.round(Math.max(0,Math.min(1,(110-bounds.top)/total))*100));
    }
    const observer=new ResizeObserver(onScroll);
    const article=document.getElementById("lesson-article");
    if(article) observer.observe(article);
    window.addEventListener("scroll",onScroll,{passive:true});
    window.addEventListener("resize",onScroll);
    onScroll();
    return ()=>{
      observer.disconnect();
      window.removeEventListener("scroll",onScroll);
      window.removeEventListener("resize",onScroll);
    };
  },[id]);
  return <progress className="read-progress" max={100} value={read} aria-label={tr(locale,"Progression de lecture","Reading progress")}/>;
}

export function BookmarkButton({id,locale}:{id:string;locale:Locale}) {
  const {bookmarks}=useProgress();
  const active=bookmarks.includes(id);
  return <Button aria-pressed={active} onClick={()=>changeProgress((current)=>({...current,bookmarks:toggle(current.bookmarks,id)}))}><Bookmark size={17} fill={active?"currentColor":"none"}/>{active?tr(locale,"Dans les favoris","Bookmarked"):tr(locale,"Ajouter aux favoris","Bookmark")}</Button>;
}

export function CompleteButton({id,locale}:{id:string;locale:Locale}) {
  const {completed}=useProgress();
  const active=completed.includes(id);
  return <Button variant={active?"outline":"primary"} aria-pressed={active} onClick={()=>changeProgress((current)=>({...current,completed:toggle(current.completed,id)}))}>
    {active?<CheckCircle2 size={18}/>:<Check size={18}/>}
    {active?tr(locale,"Leçon terminée","Lesson completed"):tr(locale,"Marquer comme terminée","Mark complete")}
  </Button>;
}

