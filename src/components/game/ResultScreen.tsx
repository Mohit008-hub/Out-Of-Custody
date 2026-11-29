import { motion } from "framer-motion";

import type { CaseFile, Flaw } from "@/game/types";
import { mmss } from "@/game/time";
import { slotName } from "@/game/validate";
import { cn } from "@/lib/utils";

import { GameButton } from "./GameButton";

export interface Outcome {
  won: boolean;
  timeout: boolean;
  flaw: Flaw | null;
  score: number;
  rank: string;
  secondsLeft: number;
  hintsUsed: number;
  best: number | null;
  newBest: boolean;
}

interface Props {
  c: CaseFile;
  outcome: Outcome;
  hasNext: boolean;
  onRetry: () => void;
  onNext: () => void;
  onCases: () => void;
}

export function ResultScreen({ c, outcome, hasNext, onRetry, onNext, onCases }: Props) {
  const { won } = outcome;
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-4 py-12 text-center">
      <motion.div
        className={cn(
          "pointer-events-none absolute inset-0",
          won ? "bg-gold-soft" : "bg-danger/15",
        )}
        initial={{ opacity: 1 }}
        animate={{ opacity: 0.25 }}
        transition={{ duration: 1.6 }}
      />
      <motion.div
        initial={{ opacity: 0, letterSpacing: "0.6em" }}
        animate={{ opacity: 1, letterSpacing: "0.35em" }}
        transition={{ duration: 1.2 }}
        className="relative text-[11px] uppercase text-muted-foreground"
      >
        Case {c.number} · {c.title}
      </motion.div>

      <motion.h1
        initial={{ opacity: 0, scale: 1.3, filter: "blur(10px)" }}
        animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
        transition={{ duration: 0.9, delay: 0.2 }}
        className={cn(
          "relative mt-6 font-display text-5xl font-semibold uppercase leading-none tracking-wide sm:text-7xl",
          won ? "glow-gold" : "glow-danger",
        )}
      >
        {won ? "Alibi Accepted" : "Contradiction Found"}
      </motion.h1>
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.9 }}
        className="relative mt-5 flex items-center gap-4"
      >
        <span className={cn("h-px w-16", won ? "bg-gold" : "bg-danger")} />
        <span
          className={cn(
            "font-display text-xl uppercase tracking-[0.4em] sm:text-2xl",
            won ? "text-foreground" : "text-danger",
          )}
        >
          {won ? "Suspect Released" : "Arrested"}
        </span>
        <span className={cn("h-px w-16", won ? "bg-gold" : "bg-danger")} />
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.3 }}
        className="relative mt-10 w-full max-w-xl"
      >
        {won ? (
          <div className="panel grid grid-cols-3 divide-x divide-border p-5">
            <div>
              <div className="text-[10px] uppercase tracking-[0.25em] text-muted-foreground">
                Score
              </div>
              <div className="mt-1 font-mono text-3xl glow-gold">{outcome.score}</div>
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-[0.25em] text-muted-foreground">
                Rank
              </div>
              <div className="mt-2 font-display text-lg uppercase">{outcome.rank}</div>
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-[0.25em] text-muted-foreground">
                Time left
              </div>
              <div className="mt-1 font-mono text-3xl">{mmss(outcome.secondsLeft)}</div>
            </div>
            <div className="col-span-3 mt-4 border-t border-border pt-3 text-xs text-muted-foreground">
              {outcome.newBest
                ? "New best for this case."
                : outcome.best !== null
                  ? `Best: ${outcome.best}`
                  : ""}
              {outcome.hintsUsed > 0 && ` · Lawyer called ${outcome.hintsUsed}×`}
            </div>
          </div>
        ) : (
          <div className="panel box-glow-danger p-6 text-left">
            <div className="text-[11px] uppercase tracking-[0.3em] text-danger">
              {outcome.timeout ? "Time's up" : `Flaw in ${slotName(outcome.flaw?.slot ?? 0)}`}
            </div>
            <p className="mt-3 text-lg leading-relaxed">
              {outcome.timeout
                ? "The door opens. Your story is still in pieces on the table, and the inspector doesn't wait for anyone."
                : outcome.flaw?.message}
            </p>
          </div>
        )}
      </motion.div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.7 }}
        className="relative mt-10 flex flex-wrap justify-center gap-3"
      >
        {won && hasNext && <GameButton onClick={onNext}>Next case</GameButton>}
        <GameButton variant={won ? "outline" : "gold"} onClick={onRetry}>
          {won ? "Play again" : "Rebuild alibi"}
        </GameButton>
        <GameButton variant="ghost" onClick={onCases}>
          Case files
        </GameButton>
      </motion.div>
    </div>
  );
}
