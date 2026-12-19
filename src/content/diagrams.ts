type Step = [fr: string, en: string, detailFr: string, detailEn: string];
export const diagrams: Record<string, Step[]> = {
  "llm-fundamentals/architecture/layers-of-understanding":[
    ["Flux entrant","Incoming stream","La ligne du token apporte son état courant à la couche.","The token row carries its current state into the layer."],
    ["Attention","Attention","Les positions visibles contribuent à la mise à jour de la ligne.","Visible positions contribute to the row update."],
    ["MLP et résidu","MLP and residual","Le MLP traite la ligne et ajoute une deuxième mise à jour sans changer sa largeur.","The MLP processes the row and adds another update without changing width."],
  ],
  "llm-fundamentals/architecture/gpt-2-from-scratch":[
    ["B × T","B × T","Les entrées sont des identifiants pour B séquences de T positions.","Inputs are IDs for B sequences of T positions."],
    ["B × T × D","B × T × D","Les embeddings et les blocs calculent un vecteur d’état par position.","Embeddings and blocks compute one hidden state per position."],
    ["B × T × V","B × T × V","La projection calcule un score par token du vocabulaire et par position.","Projection computes one score per vocabulary token and position."],
  ],
  "llm-fundamentals/pre-training/overview":[
    ["Corpus","Corpus","Un marqueur de fin sépare les documents assemblés.","An end marker separates packed documents."],
    ["Cibles décalées","Shifted targets","Pour [A, B, C], le préfixe A prédit B et le préfixe A, B prédit C.","For [A, B, C], prefix A predicts B and prefix A, B predicts C."],
    ["Validation","Validation","Un lot séparé mesure la perte sans modifier le modèle.","A held-out batch measures loss without changing the model."],
  ],
  "llm-fundamentals/pre-training/training-objectives-and-architectural-details":[
    ["Préfixe","Prefix","L’entrée « 2 + 2 = » reste visible. La cible « 4 » est réservée à la perte.","The input “2 + 2 =” is visible. Target “4” is reserved for loss."],
    ["Probabilité","Probability","Supposons que la tête attribue 0,25 au token cible.","Suppose the head assigns 0.25 probability to the target token."],
    ["Perte","Loss","La perte vaut −ln(0,25), soit environ 1,386 nat.","The loss is −ln(0.25), about 1.386 nats."],
  ],
  "llm-fundamentals/pre-training/scaling-laws-and-optimization":[
    ["1 × 12","1 × 12","En unités arbitraires, le couple N = 1, D = 12 coûte 12 unités.","In arbitrary units, the pair N = 1, D = 12 costs 12 units."],
    ["2 × 6","2 × 6","Deux fois plus de paramètres et deux fois moins de tokens gardent le budget à 12.","Twice the parameters and half the tokens hold budget at 12."],
    ["3 × 4","3 × 4","Ce troisième couple coûte également 12. Il faut mesurer les pertes pour les départager.","The third pair also costs 12. Measure losses to distinguish these allocations."],
  ],
  "llm-fundamentals/pre-training/training-data-engineering":[
    ["Provenance","Provenance","Conservez l’origine et les autorisations avant de composer le mélange.","Keep origin and usage permissions before building the mixture."],
    ["Quasi-doublons","Near duplicates","Deux variantes d’une même page peuvent passer un hachage exact. Comparez aussi les similarités.","Two variants of one page can evade exact hashing. Compare similarity too."],
    ["Lots séparés","Separate splits","Écartez les chevauchements avant l’évaluation et comparez les domaines individuellement.","Remove overlap before evaluation and compare individual domains."],
  ],
  "llm-fundamentals/pre-training/training-infrastructure-and-systems":[
    ["Lots locaux","Local batches","Chaque accélérateur calcule un gradient sur des exemples locaux.","Each accelerator computes a gradient for local examples."],
    ["Réduction","Reduction","Le groupe agrège les gradients. La moyenne suppose ici des tailles de lots égales.","The group aggregates gradients. Averaging here assumes equal batch sizes."],
    ["Mise à jour","Update","Les répliques appliquent la même mise à jour à leurs poids.","Replicas apply the same update to their weights."],
  ],
  "llm-fundamentals/pre-training/advanced-pretraining-objectives":[
    ["État à t","State at t","On part d’un état qui a lu seulement les positions jusqu’à t.","Start from a state that has read positions only through t."],
    ["Cible t+1","Target t+1","La première tête prédit le prochain token.","The first head predicts the next token."],
    ["Cible t+2","Target t+2","La seconde tête prédit à deux pas, seulement si cette cible existe.","The second head predicts two steps ahead, only when that target exists."],
  ],
  "llm-fundamentals/pre-training/evaluation-during-pretraining":[
    ["0,5 · 0,125","0.5 · 0.125","Supposons que le modèle attribue ces deux probabilités à deux cibles.","Suppose the model assigns these two probabilities to two targets."],
    ["Entropie croisée","Cross-entropy","La moyenne de −ln(0,5) et −ln(0,125) vaut ln(4).","The mean of −ln(0.5) and −ln(0.125) is ln(4)."],
    ["Perplexité 4","Perplexity 4","Exponentiez la perte moyenne en nats pour obtenir 4.","Exponentiate mean loss in nats to obtain 4."],
  ],
  "llm-fundamentals/pre-training/case-study-llama-3":[
    ["32 requêtes","32 queries","Dans cet exemple de GQA, chaque requête est projetée par sa propre tête.","In this GQA example, every query is projected by its own head."],
    ["8 groupes","8 groups","Chaque groupe de quatre têtes Q utilise une tête commune pour K et V.","Each group of four Q heads shares one head for K and V."],
    ["8 entrées K/V","8 K/V entries","Pour chaque position, le cache stocke huit vecteurs de clés et huit vecteurs de valeurs.","Per position, the cache stores eight key vectors and eight value vectors."],
  ],
  "llm-fundamentals/post-training/overview":[
    ["Démonstration","Demonstration","Une sortie d’exemple montre à quoi ressemble le format souhaité.","An example response shows the desired output format."],
    ["Préférence","Preference","Un jugement compare deux réponses dans le même contexte.","A judgment compares two answers in the same context."],
    ["Vérification","Verification","Une règle calcule une récompense à partir de la réponse produite.","A rule computes a reward from the generated response."],
  ],
  "llm-fundamentals/post-training/supervised-fine-tuning":[
    ["Consigne","Instruction","« Classe 7 comme pair ou impair » est un contexte visible.","“Classify 7 as even or odd” is visible context."],
    ["Réponse","Response","« Impair » est la démonstration attendue.","“Odd” is the target demonstration."],
    ["Masque de perte","Loss mask","Dans ce cas, les tokens de la consigne ont un poids de perte nul.","Here, instruction tokens have zero loss weight."],
  ],
  "llm-fundamentals/post-training/preference-optimization":[
    ["Paire","Pair","Deux sorties partagent la même consigne. L’annotation en préfère une.","Two outputs share one prompt. The annotation prefers one."],
    ["Écarts","Margins","Calculez deux écarts préféré–rejeté, un pour le modèle et un pour la référence.","Compute two preferred–rejected margins, one for the model and one for the reference."],
    ["Sigmoïde","Sigmoid","Si les écarts sont égaux, leur différence est zéro et la probabilité est 0,5.","If the margins are equal, their difference is zero and probability is 0.5."],
  ],
  "llm-fundamentals/post-training/tools-and-safety-tuning":[
    ["Demande","Request","L’utilisateur demande la température d’une ville à une date donnée.","The user asks for temperature in a named city on a given date."],
    ["Appel","Call","Le modèle propose un appel structuré, que l’application valide avant exécution.","The model proposes a structured call, which the application validates before running."],
    ["Résultat","Result","La réponse utilise la donnée retournée ou communique l’erreur de l’outil.","The response uses the returned measurement or communicates the tool error."],
  ],
  "llm-fundamentals/post-training/case-study-on-tulu-3":[
    ["SFT","SFT","Les démonstrations supervisées enseignent un comportement de réponse.","Supervised demonstrations teach a response behavior."],
    ["Préférences","Preferences","Les paires comparent des sorties pour la même instruction.","Pairs compare outputs for the same instruction."],
    ["RLVR","RLVR","Un vérificateur explicite fournit un retour sur certaines tâches.","An explicit verifier supplies feedback on certain tasks."],
  ],
  "advanced/distillation/distillation":[
    ["Logits","Logits","Prenez les logits [2, 0]. Le premier score dépasse le second de 2.","Take logits [2, 0]. The first score exceeds the second by 2."],
    ["T = 2","T = 2","La division par la température donne [1, 0].","Dividing by the temperature yields [1, 0]."],
    ["Cibles souples","Soft targets","Après softmax, le premier poids passe d’environ 0,881 à 0,731.","After softmax, the first weight falls from about 0.881 to 0.731."],
  ],
  "advanced/lora/lora":[
    ["W · 100 × 100","W · 100 × 100","La matrice de base contient 10 000 coefficients figés.","The base matrix contains 10,000 frozen coefficients."],
    ["A · 4 × 100","A · 4 × 100","A projette l’entrée vers quatre coordonnées entraînables par ligne de projection.","A projects the input down to four intermediate coordinates."],
    ["B · 100 × 4","B · 100 × 4","B revient à 100 sorties. A et B ajoutent ensemble 800 paramètres.","B projects back to 100 outputs. Together A and B add 800 parameters."],
  ],
  "advanced/mixture-of-experts/mixture-of-experts-moe":[
    ["Routeur","Router","Pour un token, les scores de trois experts sont 0,2, 0,7 et 0,1.","For one token, the scores of three experts are 0.2, 0.7, and 0.1."],
    ["Top-2","Top-2","Le routeur sélectionne les experts 2 et 1, par ordre de score.","The router selects experts 2 and 1 in score order."],
    ["Agrégation","Aggregation","Les sorties des experts sélectionnés sont pondérées puis additionnées.","Selected expert outputs are weighted and summed."],
  ],
  "advanced/reinforcement-learning/reinforcement-learning-fundamentals":[
    ["État","State","L’agent atteint un embranchement et compare deux actions.","The agent reaches a fork and compares two actions."],
    ["Action A","Action A","Le chemin court rapporte 1 immédiatement.","The short path pays 1 immediately."],
    ["Action B","Action B","Le chemin long rapporte 0 puis 3. Avec γ = 0,5, le retour vaut 1,5.","The long path pays 0 then 3. With γ = 0.5, return is 1.5."],
  ],
  "advanced/reinforcement-learning/rlhf":[
    ["Comparaison","Comparison","Un évaluateur préfère la réponse B à la réponse A.","A reviewer prefers response B to response A."],
    ["Récompense","Reward","L’entraînement du juge augmente le score relatif de B.","Training the judge increases the relative score of B."],
    ["Politique","Policy","La politique optimise ce score avec une pénalité liée à la référence.","The policy optimizes the score with a reference-based penalty."],
  ],
  "vlm/foundations/introduction":[
    ["224 × 224","224 × 224","L’encodeur reçoit une image carrée redimensionnée.","The encoder receives a resized square image."],
    ["14 × 14","14 × 14","Des patches de 16 pixels occupent une grille de 14 unités par côté.","16-pixel patches fill a grid of 14 units per side."],
    ["196 patches","196 patches","Chaque cellule est projetée en vecteur et reçoit une information de position.","Each cell is projected into a vector and receives positional information."],
  ],
};
