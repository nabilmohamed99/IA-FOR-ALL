import Link from "next/link";
import { notFound } from "next/navigation";
import { diagrams } from "@/content/diagrams";
import { archive, chapters, chapterHref, lessons } from "@/lib/catalog";
import { tr } from "@/lib/locale";
import { isLocale } from "@/lib/types";

export default async function Diagnostic({params}:{params:Promise<{locale:string}>}) {
  const {locale}=await params;
  if(!isLocale(locale)) notFound();
  const t=(fr:string,en:string)=>tr(locale,fr,en);
  const summary=archive.totals;
  const labs=lessons.flatMap((lesson)=>lesson.text[locale].sections.filter((section)=>section.lab)).length;
  const stats=[
    [summary.courses,t("Cours détectés","Courses found")],
    [summary.chapters,t("Chapitres détectés","Chapters found")],
    [summary.lessons,t("Leçons découvertes","Lessons discovered")],
    [summary.imported,t("Leçons importées en privé","Lessons imported privately")],
    [lessons.length,t("Leçons originales FR/EN","Original FR/EN lessons")],
    [summary.quizzes,t("Captures de quiz partielles","Partial quiz captures")],
    [summary.uniqueImages,t("Images locales uniques","Unique local images")],
    [labs,t("Laboratoires originaux","Original labs")],
    [Object.keys(diagrams).length,t("Exemples visuels guidés","Guided visual examples")],
    [summary.incomplete,t("Captures avec limites","Captures with limitations")],
    [summary.missingTranslations,t("Captures source sans version FR","Source captures without a French version")],
    [summary.errors,t("Erreurs de lecture","Read errors")],
  ] as const;
  return <div className="wrap directory diagnostic">
    <header className="page-heading"><p className="eyebrow">{t("Diagnostic","Diagnostics")}</p><h1>{t("État des contenus","Content status")}</h1><p>{t("Inventaire des sources archivées et couverture du parcours bilingue.","Archive inventory and bilingual curriculum coverage.")}</p></header>
    <div className="audit-stats">{stats.map(([value,label])=><div key={label}><strong>{value}</strong><small>{label}</small></div>)}</div>
    <h2 className="mb-3">{t("Écarts détectés","Known gaps")}</h2>
    <ul className="audit-issues">
      {archive.missing.map((item)=>{
        const name=chapters.find((c)=>c.course===item.course&&c.id===item.chapter)?.title[locale]??item.chapter;
        return <li key={item.course+item.chapter}><Link href={chapterHref(locale,item.course,item.chapter)}>{name}</Link> · {item.available}/{item.expected} {t("leçon capturée. L’inventaire signale une navigation vers une autre page.","lesson captured. The inventory reports that capture navigated to another page.")}</li>;
      })}
      {!archive.inventoryFinished&&<li>{t("L’inventaire source a été interrompu. Le nombre attendu s’appuie sur les chapitres recensés.","The source inventory was interrupted. Expected totals come from the chapters it found.")}</li>}
      <li>{t("Les sources sont en anglais. Le parcours complet propose une version française et reprend la première question disponible de chaque quiz d’origine.","The source material is in English. The full course provides a French version and includes the first available question from each original quiz.")}</li>
      <li>{archive.totals.embeds} {t("emplacements interactifs recensés dans les sources. Les leçons affichent les interactions reconstruites et les états visuels récupérés.","interactive slots found in the source material. Lessons show reconstructed interactions and recovered visual states.")}</li>
      {archive.pages.some((p)=>p.images>p.imagesRecovered)&&<li>{archive.pages.reduce((n,p)=>n+p.images-p.imagesRecovered,0)} {t("images introuvables. Les emplacements concernés sont signalés en lecture privée.","images could not be recovered. Private reading labels the affected locations.")}</li>}
    </ul>
    <h2 className="mb-3">{t("Captures recensées","Archived captures")}</h2>
    <div className="table-scroll"><table className="audit-table">
      <thead><tr><th>{t("Page source","Source page")}</th><th>{t("État","Status")}</th><th>{t("Sections","Sections")}</th><th>{t("Formules","Formulas")}</th><th>{t("Code","Code")}</th><th>{t("Images","Images")}</th><th>{t("Interactions","Interactions")}</th></tr></thead>
      <tbody>{archive.pages.map((entry)=>{
        const publicLesson=lessons.find((lesson)=>lesson.id===entry.id);
        const name=publicLesson?.text[locale].title ?? (entry.kind==="quiz"?t("Quiz du chapitre","Chapter quiz"):entry.title);
        return <tr key={entry.id}><td>{name}{entry.kind==="quiz"&&<small className="block muted">{chapters.find((c)=>c.course===entry.course&&c.id===entry.chapter)?.title[locale]}</small>}</td>
          <td>{entry.status==="imported"?t("Importée","Imported"):entry.status==="partial"?(entry.kind==="quiz"?`${entry.questionsCaptured}/${entry.questionsExpected}`+" "+t("questions","questions"):t("Partielle","Partial")):t("À vérifier","Needs review")}</td>
          <td>{entry.headings}</td><td>{entry.formulas}</td><td>{entry.code}</td><td>{entry.imagesRecovered}/{entry.images}</td><td>{entry.embeds}</td></tr>;
      })}</tbody>
    </table></div>
  </div>;
}

