type Step = [fr: string, en: string, detailFr: string, detailEn: string];

export const guidedScenes = {
  fig_aiterms:[
    ["IA","AI","L’intelligence artificielle englobe les programmes conçus pour accomplir des tâches dites intelligentes.","Artificial intelligence includes programs built to carry out tasks considered intelligent."],
    ["Apprentissage automatique","Machine learning","Dans ce sous-ensemble, les comportements sont ajustés à partir de données.","In this subset, behavior is fitted using data."],
    ["Apprentissage profond","Deep learning","Les réseaux profonds apprennent des transformations composées de plusieurs couches.","Deep networks learn transformations composed of multiple layers."],
  ],
  fig_gptinput:[
    ["Tokens","Tokens","Le texte est découpé en unités identifiées par le vocabulaire du modèle.","Text is segmented into units identified by the model vocabulary."],
    ["Embeddings","Embeddings","La table convertit chaque identifiant de token en vecteur.","The table converts each token ID into a vector."],
    ["Positions","Positions","GPT-1 ajoute un vecteur appris pour la position de chaque token.","GPT-1 adds a learned vector for each token position."],
    ["Décodeur","Decoder","La matrice des sommes alimente les blocs d’attention causale.","The matrix of sums enters the causal attention blocks."],
  ],
  fig_bankvectors:[
    ["Un seul identifiant","One ID","Le mot anglais « bank » renvoie à la même ligne d’embedding dans les deux phrases.","The English word “bank” selects the same embedding row in both sentences."],
    ["Indice financier","Financial cue","Une occurrence entourée d’un contexte monétaire peut acquérir une représentation contextualisée particulière.","An occurrence surrounded by financial context can acquire a particular contextual representation."],
    ["Indice de rivière","River cue","Le même vecteur initial peut évoluer différemment en présence d’indices sur la rive.","The same initial vector can change differently with cues about a river bank."],
  ],
  fig_spanencdec:[
    ["Corrompre l’entrée","Corrupt input","Remplacez les passages masqués par des marqueurs de sentinelle.","Replace hidden spans with sentinel markers."],
    ["Encoder","Encode","L’encodeur lit toute l’entrée corrompue.","The encoder reads the entire corrupted input."],
    ["Décoder","Decode","Le décodeur génère les passages supprimés, séparés par leurs marqueurs.","The decoder generates the removed spans, separated by their markers."],
  ],
  fig_t5spans:[
    ["Tâche → texte","Task → text","Traduc­tion, résumé et classification peuvent être formulés comme une entrée et une sortie textuelles.","Translation, summarization, and classification can be written as a text input and a text output."],
    ["Passages masqués","Masked spans","Pendant le pré-entraînement, des marqueurs remplacent les segments à reconstruire.","During pre-training, markers replace the spans to reconstruct."],
    ["Sortie cible","Target output","Le décodeur prédit les segments manquants dans l’ordre des sentinelles.","The decoder predicts the missing spans in sentinel order."],
  ],
  fig_ddp:[
    ["Répliquer le modèle","Replicate the model","Les huit répliques partent des mêmes poids.","All eight replicas start from the same weights."],
    ["Lots locaux","Local batches","Chaque accélérateur traite un sous-lot et calcule les gradients correspondants.","Each accelerator processes one sub-batch and computes its gradients."],
    ["All-reduce","All-reduce","Les gradients des répliques sont agrégés et redistribués.","Replica gradients are aggregated and redistributed."],
    ["Mettre à jour","Update","Chaque réplique applique la même mise à jour aux mêmes poids.","Each replica applies the same update to the same weights."],
  ],
  fig_ckpt:[
    ["Propagation","Forward pass","Le calcul traverse les 12 couches et conserve des activations à certains points de contrôle.","The computation passes through 12 layers and retains activations at selected checkpoints."],
    ["Recalcul local","Local recomputation","Pendant la rétropropagation, repartez d’une activation conservée pour reconstruire les couches intermédiaires.","During backward, start from a retained activation and reconstruct intermediate layers."],
    ["Gradients","Gradients","Les activations recalculées suffisent à propager le gradient dans le segment.","Recomputed activations are enough to propagate the gradient through that segment."],
  ],
  fig_packing:[
    ["Documents","Documents","Trois documents de longueurs différentes sont disponibles.","Three documents of different lengths are available."],
    ["Longueur fixe","Fixed length","Assemblez-les dans des séquences de huit tokens et conservez leurs frontières.","Pack them into eight-token sequences and retain their boundaries."],
    ["Masques","Masks","Les marqueurs et le masque déterminent les positions de remplissage, les cibles valides et la visibilité entre documents.","Markers and masking determine padding, valid targets, and cross-document visibility."],
  ],
  fig_selfinstruct:[
    ["1 · Consigne","1 · Instruction","Le modèle propose une nouvelle consigne à partir d’un réservoir initial de 175 tâches.","The model proposes a new instruction using the initial pool of 175 tasks."],
    ["2 · Type de tâche","2 · Task type","Identifiez si la nouvelle tâche relève de la classification.","Identify whether the new task is a classification task."],
    ["3 · Exemples","3 · Instances","En classification, choisissez une étiquette avant d’écrire l’entrée. Pour les autres tâches, produisez l’entrée puis la réponse.","For classification, choose a label before writing its input. For other tasks, produce the input and then the response."],
    ["4 · Filtrage","4 · Filtering","Écartez les cas invalides ou trop proches des tâches existantes et ajoutez les cas acceptés au réservoir.","Remove invalid or overly similar cases and add accepted cases to the pool."],
  ],
  fig_tulupipeline:[
    ["Consignes","Prompts","Rassemblez des consignes couvrant les compétences visées, puis éliminez les cas qui contaminent les évaluations.","Collect prompts covering target skills, then remove cases that contaminate evaluations."],
    ["SFT","SFT","Mélangez des démonstrations supervisées pour ajuster le modèle de base.","Mix supervised demonstrations to tune the base model."],
    ["DPO","DPO","Apprenez à partir de préférences sur les sorties du modèle courant et d’autres modèles.","Learn from preferences over outputs from the current model and other models."],
    ["RLVR","RLVR","Affinez les tâches munies de récompenses vérifiables et mesurez l’effet sur de nouvelles évaluations.","Optimize tasks with verifiable rewards and measure the effect on unseen evaluations."],
  ],
  fig_tuluprefs:[
    ["Consignes","Prompts","Sélectionnez des consignes de SFT, des consignes réservées et de nouvelles sources.","Select SFT prompts, unused prompts, and new sources."],
    ["Réponses","Responses","Générez quatre réponses par consigne, avec des modèles off-policy et, selon le lot, le modèle SFT courant.","Generate four responses per prompt using off-policy models and, for some batches, the current SFT model."],
    ["Notes","Ratings","Évaluez les réponses sur l’utilité, le suivi des consignes, la véracité et l’honnêteté.","Rate answers on helpfulness, instruction following, truthfulness, and honesty."],
    ["Paire","Pair","Associez la réponse avec la meilleure moyenne à une réponse moins bien notée.","Pair the response with the highest mean rating with a lower-rated one."],
  ],
  fig_olmoflow:[
    ["Base","Base","La base reçoit successivement pré-entraînement, entraînement intermédiaire et extension du contexte.","The base goes through pre-training, midtraining, and context extension."],
    ["Think","Think","La branche de raisonnement applique SFT, DPO puis RLVR.","The reasoning branch applies SFT, DPO, and then RLVR."],
    ["Instruct","Instruct","La branche de suivi de consignes applique un SFT, un DPO et un RLVR propres à cet objectif.","The instruction branch uses SFT, DPO, and RLVR targeted to instruction following."],
    ["RL-Zero","RL-Zero","La branche distincte optimise des récompenses vérifiables à partir de la base.","A separate branch optimizes verifiable rewards from the base."],
  ],
  fig_llamaarch:[
    ["Entrée","Input","Le tokenizer et la table d’embeddings produisent une matrice d’entrée.","Tokenizer and embeddings produce the input matrix."],
    ["Blocs","Blocks","Les blocs combinent RMSNorm, attention à requêtes groupées et réseau feed-forward SwiGLU.","Blocks combine RMSNorm, grouped-query attention, and a SwiGLU feed-forward network."],
    ["Position","Position","La rotation RoPE agit sur les requêtes et les clés dans les blocs.","RoPE rotations act on queries and keys in the blocks."],
    ["Sortie","Output","La projection finale produit un score par token du vocabulaire.","The final projection produces a score for every vocabulary token."],
  ],
} satisfies Record<string, Step[]>;

export type GuidedSceneId=keyof typeof guidedScenes;
export function isGuidedScene(id:string):id is GuidedSceneId {return Object.hasOwn(guidedScenes,id);}

