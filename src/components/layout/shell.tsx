"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Bookmark, Boxes, ChevronRight, CircleHelp, Command, GraduationCap, Layers3, Menu, Moon, ScanLine, Search, Sun, X } from "lucide-react";
import type { navigation, searchIndex } from "@/lib/catalog";
import type { Locale } from "@/lib/types";
import { tr } from "@/lib/locale";
import { useProgress } from "@/lib/progress";

const icons = {layers:Layers3,boxes:Boxes,scan:ScanLine};
const brandTitle = "Intuitive AI";
const normalize = (value:string) => value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

function Theme({locale}:{locale:Locale}) {
  const [light,setLight] = useState<boolean|null>(null);
  useEffect(() => {
    const sync = () => {
      const isLight = document.documentElement.dataset.theme === "light";
      setLight(isLight);
    };
    const observer=new MutationObserver(sync);
    observer.observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});
    observer.takeRecords();
    const raf=requestAnimationFrame(sync);
    return ()=>{ observer.disconnect(); cancelAnimationFrame(raf); };
  },[]);
  function switchTheme() {
    const next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem("intuitive-ai-theme",next); } catch {}
  }
  return <button className="icon-button" onClick={switchTheme} aria-label={tr(locale,"Changer de thème","Toggle theme")} title={tr(locale,"Changer de thème","Toggle theme")}>{light ? <Sun size={18}/> : <Moon size={18}/>}</button>;
}

export function Shell({children,locale,nav,search}:{children:ReactNode;locale:Locale;nav:ReturnType<typeof navigation>;search:ReturnType<typeof searchIndex>}) {
  const pathname=usePathname().replace(/\/$/,"")||"/";
  const router=useRouter();
  const base=`/${locale}`;
  const otherLocale=locale==="fr"?"en":"fr";
  const alternate=pathname.replace(/^\/(fr|en)(?=\/|$)/,`/${otherLocale}`);
  const t=(fr:string,en:string)=>tr(locale,fr,en);
  const modal=useRef<HTMLDialogElement>(null);
  const searchInput=useRef<HTMLInputElement>(null);
  const [query,setQuery]=useState("");
  const [drawer,setDrawer]=useState(false);
  const {completed}=useProgress();
  const words=normalize(query).trim().split(/\s+/).filter(Boolean);
  const results=words.length ? search.map((item)=>{
    const heading=normalize(item.title);
    const context=normalize(item.context);
    const content=normalize(item.keywords);
    const rank=words.reduce((score,word)=>score+(heading.includes(word)?8:context.includes(word)?3:content.includes(word)?1:-100),0);
    return {item,rank};
  }).filter((match)=>match.rank>0).sort((a,b)=>b.rank-a.rank).slice(0,10).map((m)=>m.item) : search.slice(0,5);

  function openSearch() {
    if (modal.current?.open) return;
    modal.current?.showModal();
    searchInput.current?.focus();
  }
  useEffect(()=>{
    const onKey = (event:KeyboardEvent)=>{
      if ((event.ctrlKey||event.metaKey) && event.key.toLowerCase()==="k") {
        event.preventDefault();
        openSearch();
      }
    };
    document.addEventListener("keydown",onKey);
    return ()=>document.removeEventListener("keydown",onKey);
  },[]);

  return <>
    <a href="#main" className="skip-link">{t("Aller au contenu","Skip to content")}</a>
    <header className="topbar">
      <div className="top-brand">
        <button className="icon-button mobile-menu" aria-label={t("Menu des cours","Course menu")} aria-expanded={drawer} aria-controls="main-navigation" onClick={()=>setDrawer(!drawer)}>{drawer?<X size={20}/>:<Menu size={20}/>}</button>
        <Link className="brand" href={base} onClick={()=>setDrawer(false)}><span className="brand-mark"><Layers3 size={20} strokeWidth={2.2}/></span><span>{brandTitle}<span className="brand-dot">.</span></span></Link>
      </div>
      <div className="top-actions">
        <button className="search-trigger" onClick={openSearch} aria-label={t("Rechercher","Search")}><Search size={17}/><span>{t("Rechercher une leçon…","Search lessons…")}</span><kbd><Command size={12}/> K</kbd></button>
        <nav aria-label={t("Langue","Language")} className="language">
          {(["fr","en"] as const).map((lang)=>lang===locale ? <span key={lang} aria-current="true">{lang.toUpperCase()}</span> : <Link key={lang} href={alternate} hrefLang={lang} aria-label={lang==="fr"?"Français":"English"} onClick={(event)=>{
            setDrawer(false);
            if(window.location.hash && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
              event.preventDefault();
              router.push(alternate+window.location.hash);
            }
          }}>{lang.toUpperCase()}</Link>)}
        </nav>
        <Theme locale={locale}/>
      </div>
    </header>
    {drawer && <button className="scrim" aria-label={t("Fermer le menu","Close menu")} onClick={()=>setDrawer(false)}/>}
    <div className="app-grid">
      <aside className={`rail ${drawer?"rail-open":""}`} id="main-navigation">
        <nav aria-label={t("Navigation principale","Main navigation")}>
          <Link href={base} className="rail-link" aria-current={pathname===base?"page":undefined} onClick={()=>setDrawer(false)}><GraduationCap size={18}/>{t("Vue d’ensemble","Overview")}</Link>
          <Link href={base+"/progress"} className="rail-link" aria-current={pathname===base+"/progress"?"page":undefined} onClick={()=>setDrawer(false)}><Bookmark size={18}/>{t("Mon apprentissage","My learning")}</Link>
          <div className="rail-label">{t("Parcours","Courses")}</div>
          {nav.map((course)=>{
            const Icon=icons[course.icon];
            const courseUrl=base+"/courses/"+course.id;
            const here=pathname.startsWith(courseUrl);
            return <details className="nav-course" key={course.id+pathname} open={here || (pathname===base&&course.id==="llm-fundamentals")}>
              <summary><Icon size={17}/><span>{course.title}</span><ChevronRight size={15} className="disclosure"/></summary>
              <div className="nav-children">
                <Link className="nested-link course-index" href={courseUrl} aria-current={pathname===courseUrl?"page":undefined} onClick={()=>setDrawer(false)}>{t("Plan du cours","Course outline")}</Link>
                {course.chapters.map((chapter)=>{
                  const chapterUrl=courseUrl+"/"+chapter.id;
                  return <details className="nav-chapter" key={chapter.id} open={pathname.startsWith(chapterUrl)}>
                    <summary><span>{chapter.title}</span><ChevronRight size={13} className="disclosure"/></summary>
                    <div className="nav-children">
                      <Link className="nested-link" href={chapterUrl} aria-current={pathname===chapterUrl?"page":undefined} onClick={()=>setDrawer(false)}>{t("Leçons et quiz","Lessons and quiz")}</Link>
                      {chapter.lessons.map((lesson)=><Link key={lesson.id} href={base+"/courses/"+lesson.id} aria-current={pathname===base+"/courses/"+lesson.id?"page":undefined} className="nested-link" onClick={()=>setDrawer(false)}>
                        <span className={completed.includes(lesson.id)?"nav-point done":"nav-point"}/>{lesson.title}</Link>)}
                    </div>
                  </details>;
                })}
              </div>
            </details>;
          })}
          <div className="rail-bottom">
            <Link href={base+"/diagnostic"} className="rail-link" aria-current={pathname===base+"/diagnostic"?"page":undefined} onClick={()=>setDrawer(false)}><CircleHelp size={17}/>{t("État des contenus","Content status")}</Link>
          </div>
        </nav>
      </aside>
      <main id="main">{children}</main>
    </div>
    <dialog className="search-dialog" ref={modal} onClose={()=>setQuery("")}
      onClick={(event)=>{if(event.target===event.currentTarget) modal.current?.close();}}>
      <div className="search-field"><Search size={21}/><input ref={searchInput} aria-label={t("Rechercher une leçon","Search lessons")} placeholder={t("Rechercher par titre ou notion…","Search by title or topic…")} value={query} onChange={(event)=>setQuery(event.target.value)} onKeyDown={(event)=>{
        if(event.key==="ArrowDown") {event.preventDefault();modal.current?.querySelector<HTMLElement>(".search-results a")?.focus();}
      }}/><button className="icon-button" aria-label={t("Fermer la recherche","Close search")} onClick={()=>modal.current?.close()}><X size={20}/></button></div>
      <div className="search-results"><p className="eyebrow">{words.length?t("Résultats","Results"):t("Premières leçons","First lessons")}</p>
        {results.length ? results.map((item)=><Link key={item.id} href={base+"/courses/"+item.id} onClick={()=>modal.current?.close()}><strong>{item.title}</strong><small>{item.context}</small></Link>) : <p className="muted">{t("Aucune leçon trouvée.","No lessons found.")}</p>}
      </div>
    </dialog>
  </>;
}

