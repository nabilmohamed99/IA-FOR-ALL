"use client";
import { useSyncExternalStore } from "react";

export type Attempt = { cursor:number; choices:Record<string,number[]>; submitted:string[] };
export type Progress = { completed:string[]; bookmarks:string[]; last:string | null; quizzes:Record<string,Attempt> };
const key = "intuitive-ai-progress-v1";
const empty: Progress = { completed:[], bookmarks:[], last:null, quizzes:{} };
const fallback = JSON.stringify(empty);
let memory = fallback;
let cachedRaw = fallback;
let cached = empty;
const listeners = new Set<() => void>();

function snapshot() {
  let raw: string;
  try { raw = localStorage.getItem(key) ?? memory; } catch { raw = memory; }
  if (raw === cachedRaw) return cached;
  cachedRaw = raw;
  try {
    const value = JSON.parse(raw) as Partial<Progress>;
    cached = {
      completed:Array.isArray(value.completed) ? value.completed : [],
      bookmarks:Array.isArray(value.bookmarks) ? value.bookmarks : [],
      last:typeof value.last === "string" ? value.last : null,
      quizzes:value.quizzes && typeof value.quizzes === "object" ? value.quizzes : {},
    };
  } catch { cached = empty; }
  return cached;
}

function storageChanged(event: StorageEvent) {
  if (event.key !== key && event.key !== null) return;
  memory = event.newValue ?? fallback;
  listeners.forEach((listener)=>listener());
}

function subscribe(listener:()=>void) {
  if (!listeners.size) window.addEventListener("storage", storageChanged);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (!listeners.size) window.removeEventListener("storage", storageChanged);
  };
}

export function useProgress() {
  return useSyncExternalStore(subscribe,snapshot,()=>empty);
}
export function changeProgress(update:(state:Progress)=>Progress) {
  const current=snapshot();
  const next=update(current);
  if (current===next) return;
  memory=JSON.stringify(next);
  try { localStorage.setItem(key,memory); } catch { /* Retain changes in memory. */ }
  listeners.forEach((listener)=>listener());
}

export function toggle(ids:string[], id:string) {
  return ids.includes(id) ? ids.filter((entry)=>entry!==id) : [...ids,id];
}

