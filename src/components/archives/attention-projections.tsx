"use client";
import { tr } from "@/lib/locale";
import type { Locale } from "@/lib/types";
import { transpose, worked, type AttentionExample } from "./attention-math";
import { NumberGrid, Options, Playback, usePlayer } from "./figure-ui";

export const sentence=["The","cat","sat","on","the","mat"];
export type ProjectionKind="input"|"query"|"key"|"value"|"scores";

export function Projection({kind,locale,example}:{kind:ProjectionKind;locale:Locale;example:AttentionExample}) {
  const t=(fr:string,en:string)=>tr(locale,fr,en);
  const data=worked(example);
  const input=kind==="input";
  const scores=kind==="scores";
  const keys=kind==="key";
  const values=kind==="value";
  const count=input?4:scores?9:6;
  const player=usePlayer(count);
  const {step}=player;
  const rows=sentence.slice(0,3);
  const row=Math.floor(step/(scores?3:2));
  const column=step%(scores?3:2);
  const left=scores?data.query:example.input;
  const right=scores?transpose(data.key):keys?example.key:values?example.value:example.query;
  const result=scores?data.scores:keys?data.key:values?data.value:data.query;
  const leftName=scores?"Q":"X";
  const rightName=scores?"Kᵀ":keys?"Wₖ":values?"Wᵥ":"Wᵩ";
  const resultName=scores?"S":keys?"K":values?"V":"Q";
  const number=new Intl.NumberFormat(locale,{maximumFractionDigits:6});

  return <>
    {input ? <>
      <Options label={t("Étape","Step")} options={[t("Token","Token"),t("Position","Position"),t("Somme","Sum"),t("Matrice X","Matrix X")]} selected={step} onChange={player.select}/>
      <div className="matrix-grid">
        <NumberGrid label={t("Embedding de sat","Embedding of sat")} values={[example.token]} locale={locale}/>
        {step>=1&&<NumberGrid label={t("Vecteur de position","Position vector")} values={[example.position]} locale={locale}/>}
        {step>=2&&<NumberGrid label="xₛₐₜ" values={[example.input[2]]} locale={locale}/>}
        {step>=3&&<NumberGrid label="X" values={example.input} locale={locale} row={2} rowLabels={rows}/>}
      </div>
      <p className="lab-note">{t("Le token sat occupe la position 2. Additionnez les quatre composantes de l’embedding et du vecteur de position.","The token sat is at position 2. Add the four embedding and position vector components.")}</p>
    </> : <>
      <Options label={t("Ligne de départ","Source row")} options={rows} selected={row} onChange={(r)=>player.select(r*(scores?3:2)+column)}/>
      <div className="matrix-grid">
        <NumberGrid label={leftName} values={left} locale={locale} row={row} rowLabels={rows}/>
        <NumberGrid label={rightName} values={right} locale={locale} column={column} columnLabels={scores?rows:undefined}/>
        <NumberGrid label={resultName} values={result} locale={locale} row={row} column={column} rowLabels={rows} digits={6}/>
      </div>
      <p className="lab-note">{leftName} × {rightName} · {left[row].map((a,i)=>`${number.format(a)} × ${number.format(right[i][column])}`).join(" + ")} = <strong data-testid="projection-result">{number.format(result[row][column])}</strong></p>
    </>}
    <Playback player={player} count={count} locale={locale}/>
  </>;
}

