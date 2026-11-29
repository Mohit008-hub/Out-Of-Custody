import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useEffect, useState } from "react";

import room from "@/assets/bg-evidence-room.jpg";
import { CASES, getCase } from "@/game/cases";
import {
  setMusicMuted,
  setMusicTension,
  startMusic,
  stopMusic,
  tensionFor,
} from "@/game/music";
import { setMuted as setSoundMuted, sfx } from "@/game/sound";
import type { Verdict } from "@/game/types";
import { hintFor, rankFor, scoreFor, validateAlibi } from "@/game/validate";

import { Board, MAX_HINTS } from "./Board";
import { Briefing } from "./Briefing";
import { Interrogation } from "./Interrogation";
import { ResultScreen, type Outcome } from "./ResultScreen";
import { TitleScreen } from "./TitleScreen";

type Phase = "title" | "briefing" | "board" | "interrogation" | "result";

const TIME_LIMIT = 300;
const HINT_COST = 30;
const BEST_KEY = "out-of-custody:best:v1";

function loadBest(): Record<string, number> {
  try {
    const raw = window.localStorage.getItem(BEST_KEY);
    return raw ? (JSON.parse(raw) as Record<string, number>) : {};
  } catch {
    return {};
  }
}

export function Game() {
  const [phase, setPhase] = useState<Phase>("title");
  const [caseId, setCaseId] = useState<string>(CASES[0]!.id);
  const [slots, setSlots] = useState<(string | null)[]>([]);
  const [secondsLeft, setSecondsLeft] = useState(TIME_LIMIT);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [best, setBest] = useState<Record<string, number>>({});
  const [muted, setMuted] = useState(false);

  const c = getCase(caseId) ?? CASES[0]!;

  useEffect(() => setBest(loadBest()), []);
  useEffect(() => {
    setSoundMuted(muted);
    setMusicMuted(muted);
  }, [muted]);

  // Browsers only let audio start after a gesture, so the score waits for one.
  useEffect(() => {
    const kick = () => startMusic();
    window.addEventListener("pointerdown", kick, { once: true });
    window.addEventListener("keydown", kick, { once: true });
    return () => {
      window.removeEventListener("pointerdown", kick);
      window.removeEventListener("keydown", kick);
      stopMusic();
    };
  }, []);

  const startCase = (id: string) => {
    const next = getCase(id);
    if (!next) return;
    setCaseId(id);
    setSlots(Array.from({ length: next.slots }, () => null));
    setSecondsLeft(TIME_LIMIT);
    setHintsUsed(0);
    setVerdict(null);
    setOutcome(null);
    setPhase("briefing");
  };

  const finish = useCallback(
    (v: Verdict | null, timeout: boolean) => {
      const won = !timeout && !!v?.ok;
      const score = won ? scoreFor(secondsLeft, hintsUsed) : 0;
      const prev = best[caseId];
      const newBest = won && (prev === undefined || score > prev);
      if (newBest) {
        const nextBest = { ...best, [caseId]: score };
        setBest(nextBest);
        try {
          window.localStorage.setItem(BEST_KEY, JSON.stringify(nextBest));
        } catch {
          /* storage unavailable */
        }
      }
      setOutcome({
        won,
        timeout,
        flaw: v?.flaw ?? null,
        score,
        rank: rankFor(score),
        secondsLeft,
        hintsUsed,
        best: prev ?? null,
        newBest,
      });
      setPhase("result");
    },
    [best, caseId, hintsUsed, secondsLeft],
  );

  // Countdown runs only while the board is open.
  useEffect(() => {
    if (phase !== "board") return;
    const id = window.setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearInterval(id);
  }, [phase]);

  // The score follows the story: calm on the title, tight under the clock.
  useEffect(() => {
    const t =
      phase === "board"
        ? Math.max(0.15, tensionFor(secondsLeft))
        : phase === "briefing"
          ? 0.22
          : phase === "interrogation"
            ? 0.85
            : phase === "result"
              ? outcome?.won
                ? 0.05
                : 0.55
              : 0.12;
    setMusicTension(t);
  }, [phase, secondsLeft, outcome]);

  useEffect(() => {
    if (phase !== "board") return;
    if (secondsLeft === 0) {
      sfx.flaw();
      finish(null, true);
    } else if (secondsLeft <= 15) sfx.heartbeat();
    else if (secondsLeft <= 60) sfx.tick();
  }, [secondsLeft, phase, finish]);

  const setBoard = (next: (string | null)[]) => {
    const added = next.filter(Boolean).length > slots.filter(Boolean).length;
    if (added) sfx.place();
    else sfx.remove();
    setSlots(next);
  };

  const onHint = () => {
    if (hintsUsed >= MAX_HINTS) return null;
    sfx.hint();
    setHintsUsed((h) => h + 1);
    setSecondsLeft((s) => Math.max(0, s - HINT_COST));
    return hintFor(c, slots);
  };

  const onSubmit = () => {
    setVerdict(validateAlibi(c, slots));
    setPhase("interrogation");
  };

  const idx = CASES.findIndex((x) => x.id === caseId);
  const nextCase = CASES[idx + 1];

  return (
    <main className="relative min-h-screen overflow-x-clip text-foreground">
      <div className="pointer-events-none fixed inset-0 -z-10">
        <img
          src={room}
          alt=""
          className="size-full object-cover opacity-60"
          width={1920}
          height={1088}
        />
        <div className="room-bg absolute inset-0" />
        <div className="vignette absolute inset-0" />
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={phase + caseId}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35 }}
        >
          {phase === "title" && (
            <TitleScreen
              best={best}
              onPick={startCase}
              muted={muted}
              onToggleMute={() => setMuted((m) => !m)}
            />
          )}
          {phase === "briefing" && (
            <Briefing c={c} onBegin={() => setPhase("board")} onBack={() => setPhase("title")} />
          )}
          {phase === "board" && (
            <Board
              c={c}
              slots={slots}
              setSlots={setBoard}
              secondsLeft={secondsLeft}
              hintsUsed={hintsUsed}
              onHint={onHint}
              onSubmit={onSubmit}
              onExit={() => setPhase("title")}
              muted={muted}
              onToggleMute={() => setMuted((m) => !m)}
            />
          )}
          {phase === "interrogation" && verdict && (
            <Interrogation
              c={c}
              slots={slots}
              verdict={verdict}
              onDone={() => finish(verdict, false)}
            />
          )}
          {phase === "result" && outcome && (
            <ResultScreen
              c={c}
              outcome={outcome}
              hasNext={!!nextCase}
              onRetry={() => startCase(caseId)}
              onNext={() => nextCase && startCase(nextCase.id)}
              onCases={() => setPhase("title")}
            />
          )}
        </motion.div>
      </AnimatePresence>
    </main>
  );
}
