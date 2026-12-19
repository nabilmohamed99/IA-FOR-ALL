import { notFound, redirect } from "next/navigation";
import { lessonHref } from "@/lib/catalog";
import { privateEnabled } from "@/lib/private";
import { isLocale } from "@/lib/types";

export const dynamic="force-dynamic";

export default async function LegacyLessonLink({params}:{params:Promise<{locale:string;path?:string[]}>}) {
  const {locale,path}=await params;
  if (!isLocale(locale)||!privateEnabled()) notFound();
  if (!path?.length) redirect(`/${locale}`);
  if (path.length!==3||!path.every((slug)=>/^[a-z0-9-]+$/.test(slug))) notFound();
  redirect(lessonHref(locale,path.join("/")));
}
