# IA For All · Intuitive AI

**Comprendre l’intelligence artificielle, une notion à la fois.**

L’objectif de cette plateforme est de rendre les mécanismes de l’intelligence artificielle accessibles à tous. Le parcours associe explications, formules, exercices et démonstrations interactives pour comprendre comment les modèles apprennent, interprètent des données et génèrent des réponses.

Le site s’adresse aux étudiants, aux développeurs et à toutes les personnes curieuses de découvrir ou d’approfondir les fondements de l’IA. Les leçons sont disponibles en français et en anglais.

[Accéder à IA For All sur GitHub Pages](https://nabilmohamed99.github.io/IA-FOR-ALL/)

## Au programme

- Fondamentaux des LLM, dont la tokenisation, les embeddings, les Transformers, l’attention et l’entraînement.
- IA avancée, dont la distillation, LoRA, le mélange d’experts (MoE) et l’apprentissage par renforcement.
- Modèles vision-langage et rapprochement des représentations d’images et de texte.

La plateforme publique propose les 26 leçons complètes disponibles, leurs traductions françaises, les 9 pages de quiz disponibles, les démonstrations interactives, les ressources visuelles, une recherche par notion, des favoris et un suivi de progression.

## Démarrer

Node.js 22 ou 24 est requis. Python 3.12 ou ultérieur sert uniquement à importer les archives.

```bash
git clone https://github.com/nabilmohamed99/IA-FOR-ALL.git
cd IA-FOR-ALL
npm ci
npm run dev
```

Ouvrir [http://127.0.0.1:3000/fr](http://127.0.0.1:3000/fr). Le sélecteur de langue conserve la leçon courante. La progression, les favoris, le thème et les réponses aux quiz sont conservés dans le navigateur. Les deux langues partagent les mêmes identifiants.

```powershell
npm run check
npm run build
npm run start
```

Les scripts utilisent Webpack pour le développement et la compilation, après un échec de lancement du processus PostCSS avec Turbopack dans l’environnement Windows utilisé pour la vérification.

## Contenus pédagogiques

Le parcours complet reprend les contenus pédagogiques disponibles d’[Intuitive AI Academy](https://www.intuitiveai.academy/), avec autorisation de publication. La plateforme associe le texte anglais, sa traduction française, les visualisations et les interactions reconstituées. Les références scientifiques et les exemples de code sont conservés.

La page [État des contenus](http://127.0.0.1:3000/fr/diagnostic) expose l’inventaire public et les écarts. Le fichier `src/content/archive-audit.json` contient les compteurs et les états par capture. L’audit a recensé 1 144 fichiers, 3 cours, 10 chapitres, 26 leçons et 9 pages de quiz. Le menu d’origine annonce 28 leçons. Les captures de la leçon d’attention linéaire et de celle sur les optimiseurs sont absentes. L’inventaire source indique qu’il n’a pas été achevé.

Les neuf captures de quiz contiennent neuf questions visibles sur 55 annoncées. L’import conserve le texte et les choix visibles. Les corrections d’origine et les questions suivantes sont indisponibles.

L’extraction a compté 514 titres de section, 1 350 expressions LaTeX, 99 blocs de code et 160 emplacements de visualisation. Elle a récupéré les 100 occurrences d’images, soit 99 fichiers uniques. Les sept SVG animés de l’introduction aux modèles vision-langage conservent leurs animations et disposent de libellés français. La vidéo du chapitre MoE est accessible depuis sa miniature et son lien d’origine. Le diagnostic public décrit la couverture des captures source, qui sont en anglais.

## Parcours complet en local

```powershell
npm run dev
```

Ouvrir [Intuitive AI](http://127.0.0.1:3000/fr). Avec les contenus importés, les pages du parcours reprennent les leçons et les quiz disponibles dans l’ordre de la source. La leçon [Attention](http://127.0.0.1:3000/fr/courses/llm-fundamentals/architecture/attention) présente une traduction française révisée et les calculs interactifs aux emplacements du cours. Les autres leçons utilisent une traduction automatique. Le choix FR/EN conserve la leçon et l’ancre de section. Le développement écoute sur `127.0.0.1`.

Pour prévisualiser les fichiers de cours publiés depuis le même dossier, utiliser `npm run dev -- --public`.

L’importateur Python utilise la bibliothèque standard. Il regroupe les variantes HTML et MHTML par leçon, privilégie le DOM complet, associe les médias aux parties MIME et génère des blocs JSON et des fichiers MDX sous `.private`. Les fichiers originaux sont lus dans le dossier parent. Un autre dossier se sélectionne avec `--source`. L’option `--public-audit` actualise les métadonnées du diagnostic publiable. Le lecteur exécute les interactions reconstruites dans React. Les autres éléments affichent leur état capturé lorsque cet état est disponible.

```powershell
python scripts/import-content.py
python scripts/capture-figures.py
npm install --prefix .private/translator @huggingface/transformers@3.8.1
node scripts/preload-translation.mjs
node scripts/translate-archives.mjs
python scripts/validate-archives.py
```

Le préchargement télécharge les poids publics du modèle anglais-français. Ensuite, la traduction traite le texte sur l’ordinateur, sans connexion. Elle reprend les blocs et conserve les formules, codes, liens et références de médias. Le validateur compare les fichiers français à la version anglaise, contrôle les éléments protégés et régénère les exports MDX. Les fichiers déjà traités sont réutilisés tant que leur source n’a pas changé.

- `.private/manifest.json` contient les états et les compteurs par page.
- `.private/details.json` inventorie les fichiers, les titres, les médias absents, les interactions et les erreurs source.
- `.private/mdx/en/` et `.private/mdx/fr/` contiennent les exports anglais et français. `.private/mdx/fr/missing.json` indique les pages dépourvues de traduction validée.
- `.private/figures/` recense les états visuels récupérés.

## Ajouter une leçon et la vérifier

Les textes et questions sont dans `src/content`, avec des types dans `src/lib/types.ts`. Les routes, le catalogue latéral et les résultats de recherche se construisent à partir des identifiants de leçons. Une leçon possède des sections correspondantes dans les deux langues. Les laboratoires calculent leurs résultats dans le navigateur. L’interface de progression est centralisée dans `src/lib/progress.ts`.

```powershell
npm run check
npm run build
npx playwright install chromium
npm test
```

Pour utiliser Chrome déjà installé sur Windows, sélectionner le canal avec `$env:PLAYWRIGHT_CHANNEL = 'chrome'` avant `npm test`. La suite démarre le build sur le port 3104. GitHub Actions exécute les validations, la compilation et les tests Chromium.

## Hébergement GitHub Pages

Le workflow GitHub Actions compile et publie la plateforme statique après chaque push sur `main`. Le site utilise GitHub Actions comme source du déploiement Pages.

```bash
npm run build:pages
```

Les fichiers statiques sont générés dans `out/`. Le site en ligne et le lecteur local utilisent les mêmes blocs de cours, traductions et visualisations interactives. Les fichiers pédagogiques sélectionnés pour la publication sont dans `course-data/` et `public/course-media/`. Les archives HTML et MHTML brutes, les outils de traduction locaux et les fichiers de travail restent dans `.private` ou dans le dossier de sources.

Après une modification autorisée des contenus locaux, les commandes suivantes actualisent l’édition publique.

```bash
python scripts/validate-archives.py --complete
python scripts/prepare-public-course.py
npm run build:pages
```

