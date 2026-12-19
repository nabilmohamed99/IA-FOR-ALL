"use client";
import { FlaskConical } from "lucide-react";
import { tr } from "@/lib/locale";
import type { Locale } from "@/lib/types";
import { replayNames, type ReplayId } from "./replay-names";
import { BinaryPosition, PositionCircle, PositionPairs, ScaledPosition } from "./position-replays";
import { PositionShift } from "./position-shift";
import { Activations, CharacterCodes, OneHot, WordSplit } from "./language-replays";
import { BreakEven, GradientClip, HashProbability, Perplexity } from "./training-replays";
import { EmbeddingLookup, LowRank, TokenSequence, ToolLoop, VisionFlow } from "./model-replays";
import { CoinConvergence, FeedbackLoop, HistoryGrowth, PairwiseFit, RewardLoss } from "./reinforcement-replays";
import { EffectiveBatch, InstructionMask, MemoryBudget, QuantizedAdapter, Schedule } from "./systems-replays";
import { MovieForward, MovieTraining } from "./movie-replays";
import { FigureBody } from "./figure-ui";

const replays:Record<ReplayId,(props:{locale:Locale})=>React.ReactNode> = {
  movie_forward:MovieForward,
  training_loop:MovieTraining,
  pe_binary:BinaryPosition,
  pe_scaled:ScaledPosition,
  sin_circle:PositionCircle,
  pe_sin_dials:PositionPairs,
  pe_sin_heatmap:({locale})=><PositionPairs locale={locale} heatmap/>,
  sinusoidal_shift:({locale})=><PositionShift locale={locale} method="sinusoidal"/>,
  rope_shift:({locale})=><PositionShift locale={locale} method="rope"/>,
  ascii_codes:CharacterCodes,
  word_split:WordSplit,
  one_hot:OneHot,
  token_lookup:({locale})=><TokenSequence locale={locale} kind="lookup"/>,
  detokenize:({locale})=><TokenSequence locale={locale} kind="decode"/>,
  text_to_ids:({locale})=><TokenSequence locale={locale} kind="gpt"/>,
  wordpiece_split:({locale})=><TokenSequence locale={locale} kind="wordpiece"/>,
  embed_lookup:EmbeddingLookup,
  onehot_product:({locale})=><EmbeddingLookup locale={locale} onehot/>,
  gelu_curve:({locale})=><Activations locale={locale} includeSilu={false}/>,
  fig_activations:({locale})=><Activations locale={locale} includeSilu/>,
  perplexity:Perplexity,
  fig_gradclip:GradientClip,
  fig_breakeven:BreakEven,
  fig_lshcurve:HashProbability,
  fig_effbatch:EffectiveBatch,
  memory_budget:MemoryBudget,
  lr_schedule:Schedule,
  lora_rank_steps:LowRank,
  qlora_training_steps:QuantizedAdapter,
  fig_instmask:InstructionMask,
  fig_toolloop:ToolLoop,
  vlm_overview:VisionFlow,
  "law-of-large-numbers":CoinConvergence,
  "the-core-feedback-loop":FeedbackLoop,
  "markov-property-issues":HistoryGrowth,
  "bradley-terry-and-mle":PairwiseFit,
  "reward-model-loss":RewardLoss,
};

export function ReplayFigure({id,locale,caption}:{id:ReplayId;locale:Locale;caption:string}) {
  const Replay=replays[id];
  const [fr,en]=replayNames[id];
  return <figure className="lab archive-figure" data-testid={id}>
    <div className="lab-heading"><span className="lab-heading-icon"><FlaskConical size={18}/></span><h3>{tr(locale,fr,en)}</h3></div>
    <FigureBody label={tr(locale,fr,en)}><Replay locale={locale}/></FigureBody><figcaption>{caption}</figcaption>
  </figure>;
}

