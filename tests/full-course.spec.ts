import { expect, test } from "@playwright/test";
import { existsSync } from "node:fs";

const fullCourseAvailable=Boolean(process.env.ACADEMY_TEST_LOCAL_URL)||existsSync("course-data/manifest.json");

test("parcours complet · l’accueil ouvre les leçons et leurs visualisations", async({page})=>{
  test.skip(!fullCourseAvailable, "Parcours complet requis");
  test.setTimeout(90_000);
  await page.goto("/fr",{waitUntil:"domcontentloaded"});
  await page.getByRole("link",{name:"Commencer à apprendre",exact:true}).click();
  await expect(page).toHaveURL(/\/courses\/llm-fundamentals\/architecture\/introduction$/,{timeout:30_000});
  await expect(page.getByTestId("full-lesson-content")).toBeVisible();
  await expect(page.getByTestId("movie_forward")).toBeAttached();
  await expect(page.getByTestId("training_loop")).toBeAttached();
  const recoveredVisual=page.locator(".archive-snapshot img").first();
  await recoveredVisual.scrollIntoViewIfNeeded();
  await expect(recoveredVisual).toBeVisible();
  await expect.poll(()=>recoveredVisual.evaluate((image:HTMLImageElement)=>image.naturalWidth),{timeout:20_000}).toBeGreaterThan(0);

  await page.goto("/fr",{waitUntil:"domcontentloaded"});
  await page.getByRole("main").getByRole("link",{name:"Self-attention",exact:true}).click();
  await expect(page).toHaveURL(/\/courses\/llm-fundamentals\/architecture\/attention#weights$/,{timeout:30_000});
  await expect(page.locator("#weights").getByTestId("attn_flow")).toBeVisible();
});

test("parcours complet · Attention, langues et calculs", async({page})=>{
  test.skip(!fullCourseAvailable, "Parcours complet requis");
  test.setTimeout(180_000);
  const errors:string[]=[];
  page.on("pageerror",(error)=>errors.push(error.message));
  const chapter="/courses/llm-fundamentals/architecture";
  const path=chapter+"/attention";
  await page.goto("/fr"+chapter,{waitUntil:"domcontentloaded"});
  const card=page.getByRole("main").getByRole("link",{name:/^Attention(?:\s|$)/});
  await expect(card).toHaveAttribute("href","/fr"+path);
  await card.click();
  await expect(page).toHaveURL(new RegExp("/fr"+path+"$"),{timeout:45_000});
  const article=page.getByTestId("full-lesson-content");
  await expect(article).toHaveAttribute("lang","fr",{timeout:20_000});
  await expect(page.getByRole("heading",{level:1})).toHaveText("Attention");
  await expect(page.getByRole("heading",{name:"Construire la requête",exact:true})).toBeVisible();
  await expect(page.locator(".toc a")).toHaveCount(20);
  await expect(article.locator("a[href='/fr/courses/llm-fundamentals/architecture/introduction#following-one-training-example']")).toBeAttached();
  await expect(page.locator("#quiz")).toHaveCount(0);
  await expect(page.getByRole("navigation",{name:"Navigation principale"}).getByRole("link",{name:"Archives privées"})).toHaveCount(0);
  await expect(article.locator(".archive-figure")).toHaveCount(11);
  await expect(article.locator(".katex-display")).toHaveCount(24);

  const scores=page.getByTestId("attn_scores");
  await expect(scores.getByRole("button",{name:"sat",exact:true})).toBeEnabled({timeout:45_000});
  await scores.getByRole("button",{name:"sat",exact:true}).click();
  await expect(scores.getByTestId("projection-result")).toHaveText("0,1142");
  await scores.getByRole("button",{name:"Suivant",exact:true}).click();
  await expect(scores.getByTestId("projection-result")).toHaveText("0,11545");

  const mask=page.getByTestId("attn_mask");
  await expect(mask).toContainText("21/36");
  await mask.getByRole("button",{name:"Désactivé"}).click();
  await expect(mask).toContainText("36/36");

  const blend=page.getByTestId("attn_blend");
  await expect(blend.getByTestId("archived-attention-blend")).toHaveText("[0,299 · 0,341]");
  await blend.getByRole("button",{name:"−1, 2, 0"}).click();
  await expect(blend.getByText("84,4 %")).toBeVisible();

  const cache=page.getByTestId("kv_cache");
  await cache.getByRole("button",{name:"Token suivant"}).click();
  await expect(cache.getByText("48",{exact:true})).toBeVisible();
  const sharing=page.getByTestId("attn_kv_sharing");
  await sharing.getByRole("button",{name:"GQA"}).click();
  await expect(sharing).toContainText("4 vecteurs par token");

  await page.getByRole("link",{name:"English",exact:true}).click();
  await expect(page).toHaveURL(new RegExp("/en"+path+"$"),{timeout:45_000});
  await expect(article).toHaveAttribute("lang","en");
  await expect(article).toContainText("Creating the Query");
  expect(errors).toEqual([]);
});

test("parcours complet · RoPE et addition sinusoïdale", async({page})=>{
  test.skip(!fullCourseAvailable, "Parcours complet requis");
  test.setTimeout(90_000);
  await page.goto("/fr/courses/llm-fundamentals/pre-training/training-objectives-and-architectural-details#rope",{waitUntil:"domcontentloaded"});
  const sinusoidal=page.getByTestId("sinusoidal_shift");
  const rope=page.getByTestId("rope_shift");
  await expect(sinusoidal.getByTestId("position-score")).toHaveText("5,524");
  await expect(rope.getByTestId("position-score")).toHaveText("0,810");
  await sinusoidal.getByRole("button",{name:"+1",exact:true}).click();
  await rope.getByRole("button",{name:"+1",exact:true}).click();
  await expect(sinusoidal.getByTestId("position-score")).toHaveText("4,577");
  await expect(rope.getByTestId("position-score")).toHaveText("0,810");
  await expect(rope).toContainText("m = 9");
});

test("parcours complet · les SVG animés et la vidéo d’origine sont accessibles",async({page})=>{
  test.skip(!fullCourseAvailable,"Parcours complet requis");
  test.setTimeout(120_000);
  const intro="/courses/vlm/foundations/introduction";
  const sourceFiles:string[]=[];
  for(const language of ["fr","en"]) {
    await page.goto(`/${language}${intro}`,{waitUntil:"domcontentloaded"});
    const figures=page.getByTestId("course-animated-image");
    await expect(figures).toHaveCount(7);
    const graphic=figures.first().locator("img");
    sourceFiles.push((await graphic.getAttribute("src"))??"");
    await figures.first().getByRole("button",{name:language==="fr"?"Rejouer l’animation":"Replay animation"}).click();
    await expect(graphic).toHaveAttribute("src",/\.svg\?replay=1$/);
    await expect.poll(()=>graphic.evaluate((image:HTMLImageElement)=>image.naturalWidth),{timeout:20_000}).toBeGreaterThan(0);
  }
  expect(sourceFiles[0]).not.toEqual(sourceFiles[1]);
  await page.goto("/fr/courses/advanced/mixture-of-experts/mixture-of-experts-moe",{waitUntil:"domcontentloaded"});
  await expect(page.getByTestId("course-video").getByRole("link",{name:"Voir la vidéo sur YouTube"}))
    .toHaveAttribute("href","https://www.youtube.com/watch?v=48GRiu-TMmg");
});

test("parcours complet · les quiz disponibles des deux chapitres incomplets sont accessibles", async({page})=>{
  test.skip(!fullCourseAvailable,"Parcours complet requis");
  for(const locale of ["fr","en"]) {
    for(const chapter of ["linear-attention","optimizers"]) {
      await page.goto(`/${locale}/courses/advanced/${chapter}/chapter-quiz`);
      await expect(page.getByTestId("full-lesson-content")).toHaveAttribute("lang",locale);
      await expect(page.getByTestId("full-lesson-content").locator(".archive-notice")).toBeVisible();
    }
  }
});
