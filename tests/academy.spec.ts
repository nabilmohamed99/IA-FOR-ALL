import { expect, test } from "@playwright/test";

const architecture="/courses/llm-fundamentals/architecture";
const attention="/fr"+architecture+"/attention";

test("navigation, search, language and theme persist", async({page})=>{
  const errors:string[]=[];
  page.on("pageerror",(error)=>errors.push(error.message));
  await page.goto("/fr");
  await expect(page.getByRole("heading",{level:1})).toContainText("Comprendre l’IA");
  await page.getByRole("button",{name:"Rechercher",exact:true}).click();
  await page.getByRole("textbox",{name:"Rechercher une leçon"}).fill("tokenisation");
  await page.getByRole("dialog").getByRole("link",{name:/^Tokenisation/}).click();
  await expect(page.getByRole("heading",{level:1})).toHaveText("Tokenisation");
  await page.getByRole("link",{name:"English",exact:true}).click();
  await expect(page.locator("html")).toHaveAttribute("lang","en");
  await expect(page.getByRole("heading",{level:1})).toHaveText("Tokenization");
  await page.getByRole("button",{name:"Toggle theme"}).click();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme","light");
  await expect(page.locator(".shiki code")).toBeVisible();
  expect(errors).toEqual([]);
});

test("token IDs follow input and tokenizer choice", async({page})=>{
  await page.goto("/fr"+architecture+"/tokenization");
  const lab=page.getByTestId("lab-tokens");
  await lab.getByRole("textbox",{name:"Texte à encoder"}).fill("café");
  await expect(lab.locator(".token")).toHaveCount(1);
  await expect(lab.locator(".token small")).toHaveText("267");
  await lab.getByText("Octets UTF‑8",{exact:true}).click();
  await expect(lab.locator(".token")).toHaveCount(5);
  await expect(lab.getByTestId("decoded")).toContainText("café");
});

test("attention, embedding, position and network computations respond", async({page})=>{
  await page.goto(attention);
  await expect(page.locator(".katex").first()).toBeVisible();
  const lab=page.getByTestId("lab-attention");
  await lab.getByRole("button",{name:"Suivant",exact:true}).click();
  await expect(lab.getByRole("table")).toHaveCount(3);
  await lab.getByRole("button",{name:/Softmax/}).click();
  const key=lab.getByRole("row").nth(1).getByRole("cell").nth(1);
  await expect(key).toHaveText("0,00");
  await lab.getByRole("checkbox",{name:"Masque causal"}).uncheck();
  await expect(key).not.toHaveText("0,00");
  await lab.getByRole("button",{name:"Lancer"}).click();
  await expect(lab.getByRole("table",{name:"Contributions"})).toBeVisible();
  await lab.getByRole("button",{name:"Mettre en pause"}).click();
  await page.goto("/en"+architecture+"/the-embedding-layer");
  const embedding=page.getByTestId("lab-embeddings");
  await embedding.getByRole("combobox").selectOption("3");
  await expect(embedding.getByText("Undefined")).toBeVisible();
  await page.goto("/en"+architecture+"/positional-encoding");
  const position=page.getByTestId("lab-position");
  await position.getByRole("slider",{name:"Position",exact:true}).press("Home");
  await expect(position.locator(".metrics strong").first()).toHaveText("0.000");
  await page.goto("/en"+architecture+"/introduction");
  const network=page.getByTestId("lab-network");
  const loss=await network.getByTestId("network-loss").textContent();
  await network.getByRole("button",{name:"Apply one gradient step"}).click();
  await expect.poll(async()=>Number(await network.getByTestId("network-loss").textContent())).toBeLessThan(Number(loss));
});

test("quiz resumes, grades multiple answers, and saves lesson progress", async({page})=>{
  await page.goto(attention);
  await page.getByRole("button",{name:"Ajouter aux favoris"}).click();
  await page.getByRole("radio",{name:"4 × 4",exact:true}).check();
  await page.getByRole("button",{name:"Vérifier ma réponse"}).click();
  await expect(page.getByRole("status")).toContainText("Bonne réponse");
  await page.getByRole("button",{name:"Question suivante"}).click();
  await page.getByRole("checkbox",{name:"Masquer le futur avant le softmax"}).check();
  await page.reload();
  await expect(page.getByRole("checkbox",{name:"Masquer le futur avant le softmax"})).toBeChecked();
  await page.getByRole("checkbox",{name:"Normaliser chaque ligne"}).check();
  await page.getByRole("button",{name:"Vérifier ma réponse"}).click();
  await page.getByRole("button",{name:"Voir mon score"}).click();
  await expect(page.locator(".quiz-score")).toHaveText("2 / 2");
  await page.getByRole("button",{name:"Marquer comme terminée"}).click();
  await page.getByRole("link",{name:"Mon apprentissage"}).click();
  await expect(page.getByRole("main")).toContainText("1 / 26 leçons terminées");
  await expect(page.getByRole("link",{name:"Reprendre · Self-attention"})).toBeVisible();
  await expect(page.getByRole("main").getByRole("link",{name:/^Self-attention/})).toHaveCount(2);
});

test("mobile navigation opens and known gaps lead to diagnostic", async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto("/fr");
  await page.getByRole("button",{name:"Menu des cours"}).click();
  const nav=page.getByRole("navigation",{name:"Navigation principale"});
  await nav.getByText("IA avancée",{exact:true}).click();
  await nav.getByText("Attention linéaire",{exact:true}).click();
  await nav.getByRole("link",{name:"Leçons et quiz"}).click();
  await expect(page.getByRole("heading",{name:"Leçon indisponible"})).toBeVisible();
  await page.getByRole("link",{name:"Voir le diagnostic"}).click();
  await expect(page.getByRole("heading",{level:1})).toHaveText("État des contenus");
  expect(await page.locator("body").evaluate((element)=>element.scrollWidth)).toBeLessThanOrEqual(390);
});

test("all published routes and original assets resolve, private endpoints are closed", async({request})=>{
  const {lessons,courses,chapters}=await import("../src/lib/catalog");
  for(const locale of ["fr","en"]){
    const paths=[
      ...courses.map((item)=>item.id),
      ...chapters.map((item)=>item.course+"/"+item.id),
      ...chapters.filter((item)=>item.quiz&&item.lessons.length).map((item)=>item.course+"/"+item.id+"/chapter-quiz"),
      ...lessons.map((item)=>item.id),
    ];
    for(const offset of [0,15,30,45]){
      await Promise.all(paths.slice(offset,offset+15).map(async (path)=>{
        expect((await request.get(`/${locale}/courses/${path}`)).status(),path).toBe(200);
      }));
    }
    expect((await request.get(`/${locale}/archives`)).status()).toBe(404);
  }
  expect((await request.get("/api/private-media/"+"0".repeat(64)+".png")).status()).toBe(404);
  expect((await request.get("/icon.svg")).status()).toBe(200);
});

