import { AnimatePresence, motion } from "framer-motion";
import { FastForward } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import inspector from "@/assets/inspector.jpg";
import { CATEGORY_IMAGE } from "@/game/images";
import { sfx } from "@/game/sound";
import type { CaseFile, DominoState, Verdict } from "@/game/types";
import { summarizeFlawCause } from "@/game/feedback";
import { slotName } from "@/game/validate";
import { cn } from "@/lib/utils";

import { GameButton } from "./GameButton";
import { Typewriter } from "./Typewriter";

interface Props {
  c: CaseFile;
  slots: (string | null)[];
  verdict: Verdict;
  domino: DominoState;
  onDone: () => void;
}

interface Line {
  text: string;
  slot: number | null;
  kind: "intro" | "ok" | "flaw" | "domino" | "outro";
}

export function Interrogation({ c, slots, verdict, domino, onDone }: Props) {
  const script = useMemo<Line[]>(() => {
    const out: Line[] = [
      {
        text: "Sit. Let's walk through your weekend, block by block. Slowly.",
        slot: null,
        kind: "intro",
      },
    ];
    verdict.lines.forEach((text, i) => out.push({ text, slot: i, kind: "ok" }));
    const locked = domino.lockedSlots.map(slotName);
    const cardNames = (status: "scrutinized" | "compromised" | "seized") =>
      c.evidence
        .filter((card) => domino.cardStatus[card.id] === status)
        .map((card) => card.title);
    const summarize = (names: string[]) =>
      `${names.slice(0, 2).join(", ")}${names.length > 2 ? ` and ${names.length - 2} more` : ""}`;
    const cardCount = (count: number) => `${count} card${count === 1 ? "" : "s"}`;
    if (locked.length > 0) {
      out.push({ text: `The Domino Protocol locked ${locked.join(", ")}.`, slot: null, kind: "domino" });
    }
    const scrutinized = cardNames("scrutinized");
    if (scrutinized.length > 0) {
      out.push({
        text: `The Inspector left ${cardCount(scrutinized.length)} scrutinized: ${summarize(scrutinized)}.`,
        slot: null,
        kind: "domino",
      });
    }
    const compromised = cardNames("compromised");
    if (compromised.length > 0) {
      out.push({
        text: `The Inspector compromised ${cardCount(compromised.length)}: ${summarize(compromised)}.`,
        slot: null,
        kind: "domino",
      });
    }
    const seized = cardNames("seized");
    if (seized.length > 0) {
      out.push({
        text: `The Inspector seized ${cardCount(seized.length)}: ${summarize(seized)}.`,
        slot: null,
        kind: "domino",
      });
    }
    if (verdict.flaw)
      out.push({ text: verdict.flaw.message, slot: verdict.flaw.slot, kind: "flaw" });
    else
      out.push({
        text: "...Every hour accounted for. Get out of my station before I change my mind.",
        slot: null,
        kind: "outro",
      });
    return out;
  }, [c, domino, verdict]);

  const [step, setStep] = useState(0);
  const [stamps, setStamps] = useState<Record<number, "ok" | "flaw">>({});
  const [skip, setSkip] = useState(false);
  const [flash, setFlash] = useState(false);
  const [finished, setFinished] = useState(false);
  const byId = useMemo(() => new Map(c.evidence.map((e) => [e.id, e])), [c]);
  const line = script[step] ?? { text: "The record is complete.", slot: null, kind: "outro" as const };

  const lineDone = () => {
    if (line.kind === "ok" && line.slot !== null) {
      const slot = line.slot;
      setStamps((s) => ({ ...s, [slot]: "ok" }));
      sfx.stamp();
    }
    if (line.kind === "flaw") {
      if (line.slot !== null) {
        const slot = line.slot;
        setStamps((s) => ({ ...s, [slot]: "flaw" }));
      }
      sfx.flaw();
      setFlash(true);
    }
    if (line.kind === "outro") sfx.win();
    if (step < script.length - 1) {
      window.setTimeout(() => setStep((v) => v + 1), skip ? 60 : line.kind === "intro" ? 700 : 380);
    } else {
      setFinished(true);
    }
  };

  useEffect(() => {
    if (!finished) return;
    const id = window.setTimeout(onDone, skip ? 400 : 1800);
    return () => window.clearTimeout(id);
  }, [finished, onDone, skip]);

  const flawSlot = verdict.flaw?.slot ?? -1;
  const flawCause = useMemo(
    () => (verdict.flaw ? summarizeFlawCause(c, slots, verdict.flaw) : null),
    [c, slots, verdict.flaw],
  );

  return (
    <div
      className={cn(
        "relative flex min-h-screen flex-col items-center justify-center px-4 py-10",
        flash && "animate-shake",
      )}
    >
      <AnimatePresence>
        {flash && (
          <motion.div
            className="pointer-events-none fixed inset-0 z-40 bg-danger/25"
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 1, 0.35] }}
            transition={{ duration: 0.7 }}
          />
        )}
      </AnimatePresence>

      <div className="w-full max-w-5xl">
        <div className="text-center text-[11px] uppercase tracking-[0.35em] text-muted-foreground">
          Interrogation Room 3 · Case {c.number}
        </div>

        <div className="mt-6 grid items-center gap-8 md:grid-cols-[260px_1fr]">
          <div className="photo-frame mx-auto w-56 -rotate-1 md:w-full">
            <img
              src={inspector}
              alt="Inspector Gaitonde"
              className="aspect-square w-full object-cover"
              width={816}
              height={816}
            />
            <div className="mt-2 text-center font-display text-sm uppercase tracking-[0.2em] text-primary-foreground">
              Insp. Gaitonde
            </div>
          </div>

          <div className="panel min-h-[200px] p-6">
            <div
              className={cn(
                "text-[11px] uppercase tracking-[0.3em]",
                line.kind === "flaw" ? "text-danger" : "text-gold",
              )}
            >
              {line.kind === "flaw"
                ? "Contradiction"
                : line.slot !== null
                  ? slotName(line.slot)
                  : "Inspector"}
            </div>
            <p
              className={cn(
                "mt-3 text-lg leading-relaxed sm:text-xl",
                line.kind === "flaw" && "text-danger",
              )}
            >
              <Typewriter
                key={step}
                text={line.text}
                speed={line.kind === "ok" ? 12 : 20}
                skip={skip}
                onDone={lineDone}
              />
            </p>
            {flawCause && (step >= script.length - 2 || skip) && (
              <div className="mt-4 border-t border-border/80 pt-3 text-xs" aria-label="Rule breakdown">
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-wider text-danger">
                  <span>{flawCause.codeLabel}</span>
                  <span>{flawCause.title}</span>
                </div>
                <p className="mt-1.5 text-muted-foreground">
                  <span className="font-semibold text-foreground">Why this failed: </span>
                  {flawCause.explanation}
                </p>
                <p className="mt-1 text-ice">
                  <span className="font-semibold">How to fix: </span>
                  {flawCause.fixTip}
                </p>
              </div>
            )}
          </div>
        </div>

        <div
          className="mt-8 grid gap-2"
          style={{ gridTemplateColumns: `repeat(${c.slots}, minmax(0, 1fr))` }}
        >
          {slots.map((id, i) => {
            const e = id ? byId.get(id) : undefined;
            const st = stamps[i];
            return (
              <div
                key={i}
                className={cn(
                  "relative h-24 overflow-hidden border bg-card/60",
                  st === "flaw"
                    ? "box-glow-danger"
                    : st === "ok"
                      ? "border-gold/60"
                      : "border-border",
                  line.slot === i && !st && "box-glow-ice",
                )}
              >
                {e ? (
                  <>
                    <img
                      src={CATEGORY_IMAGE[e.category]}
                      alt=""
                      className="absolute inset-0 size-full object-cover opacity-30"
                    />
                    <div className="relative p-1.5 font-display text-[10px] uppercase leading-tight sm:text-[11px]">
                      {e.title}
                    </div>
                  </>
                ) : (
                  <div className="flex h-full items-center justify-center text-[10px] uppercase text-muted-foreground">
                    Empty
                  </div>
                )}
                <AnimatePresence>
                  {st && (
                    <motion.div
                      initial={{ scale: 2.4, opacity: 0, rotate: -18 }}
                      animate={{ scale: 1, opacity: 1, rotate: -12 }}
                      transition={{ type: "spring", stiffness: 420, damping: 18 }}
                      className={cn(
                        "absolute inset-x-1 top-1/2 -translate-y-1/2 border-2 py-0.5 text-center font-display text-[9px] font-bold uppercase tracking-widest sm:text-[11px]",
                        st === "ok"
                          ? "border-gold text-gold"
                          : "border-danger bg-background/70 text-danger",
                      )}
                    >
                      {st === "ok" ? "Verified" : "Flaw"}
                    </motion.div>
                  )}
                </AnimatePresence>
                {i === flawSlot && st === "flaw" && (
                  <div className="absolute inset-0 bg-danger/10" />
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-6 flex justify-center">
          {!finished ? (
            <GameButton variant="ghost" size="sm" onClick={() => setSkip(true)}>
              <FastForward className="size-4" /> Skip
            </GameButton>
          ) : (
            <GameButton variant="outline" size="sm" onClick={onDone}>
              Hear the verdict
            </GameButton>
          )}
        </div>
      </div>
    </div>
  );
}
