import katex from "katex";
import { codeToHtml } from "shiki";
import type { Locale } from "@/lib/types";

export function MathText({value,block=false}:{value:string;block?:boolean}) {
  const html=katex.renderToString(value,{throwOnError:false,displayMode:block,strict:"ignore",trust:false});
  return block ? <div className="formula" dangerouslySetInnerHTML={{__html:html}}/> :
    <span dangerouslySetInnerHTML={{__html:html}}/>;
}

const langs:Record<string,string>={py:"python",python:"python",js:"javascript",javascript:"javascript",ts:"typescript",typescript:"typescript",bash:"bash",shell:"bash",json:"json",text:"text",plaintext:"text"};
export async function Code({value, language="python", locale}:{value:string;language?:string;locale:Locale}) {
  const lang=langs[language]??"text";
  const html=await codeToHtml(value,{lang,themes:{light:"github-light",dark:"github-dark"},defaultColor:false});
  return <div className="code-panel"><div className="code-caption">{lang==="text"?(locale==="fr"?"Extrait":"Snippet"):lang}</div><div dangerouslySetInnerHTML={{__html:html}}/></div>;
}

