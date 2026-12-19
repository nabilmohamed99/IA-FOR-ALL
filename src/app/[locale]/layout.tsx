import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { Shell } from "@/components/layout/shell";
import { navigation, searchIndex } from "@/lib/catalog";
import { isLocale, locales } from "@/lib/types";
import { privateEnabled, privateLessonTitles } from "@/lib/private";
import { tr } from "@/lib/locale";
import "katex/dist/katex.min.css";
import "../globals.css";

export function generateStaticParams() {
  return locales.map((locale)=>({ locale }));
}

export async function generateMetadata({params}:{params:Promise<{locale:string}>}):Promise<Metadata> {
  const {locale}=await params;
  if (!isLocale(locale)) return {};
  return {
    icons:{icon:`${process.env.NEXT_PUBLIC_BASE_PATH??""}/icon.svg`},
    title:{ default:"Intuitive AI", template:"%s · Intuitive AI"},
    description:tr(locale,"Formation interactive aux modèles d’intelligence artificielle.","Interactive learning for artificial intelligence models."),
    robots:privateEnabled() ? {index:false,follow:false} : undefined,
  };
}

const readTheme = `try{const mode=localStorage.getItem("intuitive-ai-theme");document.documentElement.dataset.theme=mode==="light"?"light":"dark"}catch{}`;

export default async function Layout({children,params}:{children:ReactNode;params:Promise<{locale:string}>}) {
  const {locale}=await params;
  if (!isLocale(locale)) notFound();
  const titles=await privateLessonTitles(locale);
  return <html lang={locale} data-theme="dark" suppressHydrationWarning>
    <head><script dangerouslySetInnerHTML={{__html:readTheme}} /></head>
    <body><Shell locale={locale} nav={navigation(locale,titles)} search={searchIndex(locale,titles)}>{children}</Shell></body>
  </html>;
}
