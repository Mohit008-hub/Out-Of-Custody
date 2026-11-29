import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  ArrowLeft,
  Check,
  Gavel,
  LockKeyhole,
  MousePointerClick,
  Move,
  RotateCcw,
  Scale,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { CITY_NAMES, travelMinutes } from "@/game/cities";
import type { DropTarget } from "@/game/drag";
import { canMoveEvidence } from "@/game/domino";
import { evaluateSlotPlacementRisk } from "@/game/feedback";
import { CATEGORY_IMAGE, CATEGORY_LABEL } from "@/game/images";
import { clock, dayName, duration, mmss, stamp } from "@/game/time";
import type { CaseFile, CityId, DominoState } from "@/game/types";
import { blockStart, crimeBlock, slotName } from "@/game/validate";
import { cn } from "@/lib/utils";

import { EvidenceCard, timeText } from "./EvidenceCard";
import { EvidenceWeb } from "./EvidenceWeb";
import { GameButton } from "./GameButton";

export const MAX_HINTS = 2;
const NO_CARD_IDS: string[] = [];

interface Props {
  c: CaseFile;
  slots: (string | null)[];
  setSlots: (s: (string | null)[]) => void;
  onPlace: (id: string, slot: number, next: (string | null)[]) => void;
  domino: DominoState;
  secondsLeft: number;
  hintsUsed: number;
  onHint: () => string | null;
  onSubmit: () => void;
  onExit: () => void;
  muted: boolean;
  onToggleMute: () => void;
}

function seededOrder<T extends { id: string }>(items: T[], seed: string): T[] {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const rand = () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const current = out[i];
    const target = out[j];
    if (current && target) {
      out[i] = target;
      out[j] = current;
    }
  }
  return out;
}

export function Board({
  c,
  slots,
  setSlots,
  onPlace,
  domino,
  secondsLeft,
  hintsUsed,
  onHint,
  onSubmit,
  onExit,
  muted,
  onToggleMute,
}: Props) {
  const cards = useMemo(() => seededOrder(c.evidence, c.id), [c]);
  const byId = useMemo(() => new Map(c.evidence.map((e) => [e.id, e])), [c]);
  const [selectedId, setSelectedId] = useState<string | null>(cards[0]?.id ?? null);
  const [armed, setArmed] = useState<string | null>(null);
  const [hover, setHover] = useState<DropTarget>(null);
  const [dragging, setDragging] = useState(false);
  const [hint, setHint] = useState<string | null>(null);
  const [visibleChainStep, setVisibleChainStep] = useState(0);
  const [inspectSlot, setInspectSlot] = useState<number | null>(null);

  const selected = selectedId ? (byId.get(selectedId) ?? null) : null;
  const filled = slots.filter(Boolean).length;
  const seizedCount = Object.values(domino.cardStatus).filter((status) => status === "seized").length;
  const crimeIdx = crimeBlock(c);
  const latestChain = domino.dominoHistory[domino.dominoHistory.length - 1];
  const chainAffectedIds = latestChain?.affectedCardIds ?? NO_CARD_IDS;
  const placedCards = slots.map((id) => (id ? (byId.get(id) ?? null) : null));
  const chronological = (() => {
    const seq = placedCards.filter((e): e is NonNullable<typeof e> => e !== null);
    return seq.length >= 2 && seq.every((e, i) => {
      if (i === 0) return true;
      const previous = seq[i - 1];
      return previous ? e.time >= previous.time : false;
    });
  })();
  const low = secondsLeft <= 60;

  useEffect(() => {
    if (!latestChain) {
      setVisibleChainStep(0);
      return;
    }
    setVisibleChainStep(1);
    const second = window.setTimeout(() => setVisibleChainStep(2), 300);
    const third = window.setTimeout(() => setVisibleChainStep(3), 600);
    return () => {
      window.clearTimeout(second);
      window.clearTimeout(third);
    };
  }, [latestChain?.id]);

  const place = (id: string, target: DropTarget) => {
    if (!target || domino.cardStatus[id] === "seized") return;
    const from = slots.indexOf(id);
    if (!canMoveEvidence(domino, from >= 0 ? from : null, target.kind === "slot" ? target.index : null, domino.cardStatus[id] ?? "normal")) return;
    const next = [...slots];
    if (target.kind === "bank") {
      if (from >= 0) next[from] = null;
      if (from < 0) return;
      setSlots(next);
    } else {
      const occupant = next[target.index] ?? null;
      if (occupant === id) return;
      if (from >= 0) next[from] = occupant;
      next[target.index] = id;
      onPlace(id, target.index, next);
    }
    setArmed(null);
  };

  const tapCard = (id: string) => {
    setSelectedId(id);
    setArmed((a) => (a === id ? null : id));
  };

  const tapSlot = (i: number) => {
    setInspectSlot(i);
    if (armed) {
      place(armed, { kind: "slot", index: i });
      return;
    }
    const id = slots[i];
    if (id) {
      setSelectedId(id);
      setArmed(id);
    }
  };

  const askLawyer = () => {
    const h = onHint();
    if (h) setHint(h);
  };

  const cities = useMemo(() => {
    const set = new Set<CityId>([c.crime.city, ...c.evidence.map((e) => e.city)]);
    return [...set];
  }, [c]);
  const routes = useMemo(() => {
    const out: { a: CityId; b: CityId; m: number }[] = [];
    for (let i = 0; i < cities.length; i++)
      for (let j = i + 1; j < cities.length; j++) {
        const a = cities[i];
        const b = cities[j];
        if (!a || !b) continue;
        out.push({ a, b, m: travelMinutes(a, b) });
      }
    return out.sort((x, y) => x.m - y.m);
  }, [cities]);

  const objectives = [
    {
      label: "Account for every hour",
      sub: `${filled} of ${c.slots} blocks filled`,
      done: filled === c.slots,
    },
    {
      label: "Keep the clock moving",
      sub: "Earliest to latest, left to right",
      done: chronological,
    },
    {
      label: "Cover the crime",
      sub: `${c.crime.what}, ${stamp(c.crime.time)}`,
      done: Boolean(slots[crimeIdx]),
    },
    { label: "Survive the interrogation", sub: "No contradictions anywhere", done: false },
  ];
  const activeObjective = objectives.findIndex((o) => !o.done);
  const speedLabel = domino.timerMultiplier === 0.85
    ? "0.85× SLOW"
    : domino.timerMultiplier > 1
      ? `${domino.timerMultiplier}× SPEED`
      : `${domino.timerMultiplier}×`;
  const activeModifier = domino.suspicion >= 75
    ? "Inspector Lockdown"
    : domino.suspicion >= 50
      ? "High Scrutiny"
      : domino.blindspot
        ? "Inspector Blindspot"
        : "Standard protocol";
  const suspicionTone = domino.suspicion >= 75
    ? "bg-danger"
    : domino.suspicion >= 50
      ? "bg-gold"
      : "bg-corroborated";
  const activeFeedbackCardId =
    armed ??
    (inspectSlot !== null ? slots[inspectSlot] ?? null : null) ??
    selectedId;
  const activeFeedbackSlot = useMemo(() => {
    if (hover?.kind === "slot") return hover.index;
    if (inspectSlot !== null) return inspectSlot;
    if (activeFeedbackCardId) {
      const idx = slots.indexOf(activeFeedbackCardId);
      if (idx >= 0) return idx;
    }
    return Math.max(0, slots.findIndex((item) => !item));
  }, [hover, inspectSlot, activeFeedbackCardId, slots]);
  const livePlacementInsight = useMemo(() => {
    if (!activeFeedbackCardId) return null;
    return evaluateSlotPlacementRisk(c, slots, activeFeedbackSlot, activeFeedbackCardId, domino);
  }, [activeFeedbackCardId, c, slots, activeFeedbackSlot, domino]);

  return (
    <div className="relative flex min-h-screen flex-col lg:h-screen lg:min-h-[760px]">
      {/* Top bar */}
      <header className="relative grid grid-cols-[1fr_auto_1fr] items-center gap-4 px-4 pt-3 lg:px-8">
        <button
          onClick={onExit}
          className="flex items-center gap-2 justify-self-start text-xs uppercase tracking-[0.2em] text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-4" /> Case files
        </button>
        <div className="flex flex-col items-center">
          <div className="flex items-center gap-3">
            <span className="h-px w-10 bg-gradient-to-l from-gold to-transparent sm:w-20" />
            <span
              className={cn(
                "text-[10px] uppercase tracking-[0.35em] sm:text-[11px]",
                low ? "text-danger" : "text-muted-foreground",
              )}
            >
              Interrogation In:
            </span>
            <span className="h-px w-10 bg-gradient-to-r from-gold to-transparent sm:w-20" />
          </div>
          <div
            className={cn(
              "font-mono text-4xl font-semibold leading-tight tabular-nums",
              low ? "glow-danger animate-pulse-danger" : "glow-gold",
            )}
            role="timer"
            aria-live="off"
          >
            {mmss(secondsLeft)}
          </div>
          <div className="mt-1 flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
            <span className="text-[9px] uppercase tracking-[0.18em] text-muted-foreground">Inspector suspicion</span>
            <div
              role="meter"
              aria-label="Inspector suspicion"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={domino.suspicion}
              className="h-1.5 w-16 overflow-hidden rounded-full bg-muted"
            >
              <div className={`h-full transition-[width] duration-300 ${suspicionTone}`} style={{ width: `${domino.suspicion}%` }} />
            </div>
            <span className="font-mono text-[10px] tabular-nums">{domino.suspicion}%</span>
            <span className="border border-border px-1.5 py-0.5 font-mono text-[9px] text-gold">{speedLabel}</span>
          </div>
          <div className="mt-0.5 flex items-center justify-center gap-1 text-[9px] uppercase tracking-wider text-muted-foreground">
            <Activity className="size-3" /> {activeModifier}
          </div>
        </div>
        <AnimatePresence>
          {hint && (
            <motion.button
              key={hint}
              onClick={() => setHint(null)}
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="panel box-glow-ice fixed left-1/2 top-4 z-50 lg:top-[92px] w-[min(92vw,520px)] -translate-x-1/2 p-4 text-left"
              aria-label="Dismiss lawyer's advice"
            >
              <span className="flex items-center gap-2 text-[10px] uppercase tracking-[0.3em] text-ice">
                <Scale className="size-3.5" /> Your lawyer whispers
              </span>
              <span className="mt-1.5 block text-sm italic leading-relaxed text-foreground">
                "{hint}"
              </span>
            </motion.button>
          )}
        </AnimatePresence>
        <button
          onClick={onToggleMute}
          className="justify-self-end text-muted-foreground transition-colors hover:text-foreground"
          aria-label={muted ? "Turn sound on" : "Turn sound off"}
        >
          {muted ? <VolumeX className="size-5" /> : <Volume2 className="size-5" />}
        </button>
      </header>

      <section className="mx-4 mt-3 border border-border bg-background/80 px-3 py-2 lg:mx-8" aria-label="Domino chain reaction">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-corroborated">
            Domino Protocol // Chain Reaction
          </div>
          {livePlacementInsight && (
            <div
              className={cn(
                "flex items-center gap-2 border px-2 py-0.5 font-mono text-[10px]",
                livePlacementInsight.severity === "invalid" && "border-danger/60 bg-danger/10 text-danger",
                livePlacementInsight.severity === "caution" && "border-gold/60 bg-gold/10 text-gold",
                livePlacementInsight.severity === "safe" && "border-corroborated/50 bg-corroborated/10 text-corroborated",
              )}
              aria-live="polite"
            >
              <span className="uppercase">{slotName(activeFeedbackSlot)} · {livePlacementInsight.headline}</span>
              <span className="hidden text-foreground/90 xl:inline">— {livePlacementInsight.reason}</span>
            </div>
          )}
          <div className="hidden font-mono text-[9px] uppercase text-muted-foreground sm:block">
            Run log · {domino.dominoHistory.length}/3
          </div>
        </div>
        {livePlacementInsight && (
          <p className="mt-1 text-[11px] leading-snug text-muted-foreground xl:hidden" aria-live="polite">
            <span className="font-mono uppercase text-foreground">{slotName(activeFeedbackSlot)} ({livePlacementInsight.headline}): </span>
            {livePlacementInsight.reason}
          </p>
        )}
        {latestChain ? (
          <ol className="mt-2 grid gap-1.5 sm:grid-cols-3" aria-live="polite">
            {latestChain.steps.map((step, index) => (
              <motion.li
                key={`${latestChain.id}-${index}`}
                initial={{ opacity: 0.25, y: 3 }}
                animate={{ opacity: visibleChainStep > index ? 1 : 0.25, y: visibleChainStep > index ? 0 : 3 }}
                className="flex min-w-0 items-start gap-2 border-l border-corroborated/40 pl-2"
              >
                <span className="shrink-0 font-mono text-[10px] text-gold">0{index + 1}</span>
                <span className="text-[10px] leading-snug text-foreground">{step}</span>
              </motion.li>
            ))}
          </ol>
        ) : (
          <div className="mt-1 text-[10px] text-muted-foreground" aria-live="polite">
            Awaiting the first evidence placement.
          </div>
        )}
      </section>

      <div className="grid flex-1 gap-6 px-4 pt-2 lg:min-h-0 lg:grid-cols-[240px_minmax(0,1fr)_290px] lg:px-8">
        {/* Left: case + objectives + counsel */}
        <aside className="flex flex-col lg:min-h-0 lg:overflow-y-auto lg:pr-1">
          <div className="text-[11px] uppercase tracking-[0.3em] text-muted-foreground">
            Case {c.number}
          </div>
          <h1 className="mt-1 font-display text-2xl font-medium uppercase leading-[1.1] tracking-wide text-foreground xl:text-[28px]">
            {c.title}
          </h1>
          <div className="gold-rule mt-3 w-24" />
          <p className="mt-3 text-[13px] leading-relaxed text-muted-foreground">{c.summary}</p>

          <div className="mt-5 flex items-center gap-2 text-[11px] uppercase tracking-[0.25em] text-foreground">
            <Gavel className="size-3.5 text-gold" /> Objectives
          </div>
          <ul className="mt-3 space-y-1">
            {objectives.map((o, i) => (
              <li
                key={o.label}
                className={cn(
                  "flex items-start gap-3 px-3 py-1.5 transition-colors",
                  i === activeObjective && "bg-gradient-to-r from-gold-soft to-transparent",
                )}
              >
                <span
                  className={cn(
                    "mt-0.5 flex size-5 shrink-0 diamond items-center justify-center border",
                    o.done
                      ? "border-gold bg-gold-soft"
                      : i === activeObjective
                        ? "border-gold"
                        : "border-muted-foreground/50",
                  )}
                >
                  {o.done && <Check className="size-3 -rotate-45 text-gold" />}
                </span>
                <span>
                  <span
                    className={cn(
                      "block text-sm",
                      i === activeObjective || o.done ? "text-gold" : "text-foreground",
                    )}
                  >
                    {o.label}
                  </span>
                  <span className="block text-xs text-muted-foreground">{o.sub}</span>
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-5 lg:mt-auto lg:pb-2">
            <div className="text-[11px] uppercase tracking-[0.3em] text-muted-foreground">
              Counsel
            </div>
            <button
              onClick={askLawyer}
              disabled={hintsUsed >= MAX_HINTS}
              className="group mt-2 flex w-full items-center gap-4 text-left disabled:opacity-50"
              aria-label={`Ask your lawyer for a hint. ${MAX_HINTS - hintsUsed} left, costs 30 seconds.`}
            >
              <span className="relative size-20 shrink-0 rounded-full">
                <svg viewBox="0 0 100 100" className="absolute inset-0 size-full -rotate-90">
                  <circle
                    cx="50"
                    cy="50"
                    r="46"
                    fill="none"
                    stroke="var(--color-border)"
                    strokeWidth="1"
                  />
                  {Array.from({ length: MAX_HINTS }, (_, i) => (
                    <circle
                      key={i}
                      cx="50"
                      cy="50"
                      r="46"
                      fill="none"
                      stroke={i < MAX_HINTS - hintsUsed ? "var(--ice)" : "var(--color-border)"}
                      strokeWidth="3"
                      strokeDasharray={`${289 / MAX_HINTS - 8} 289`}
                      strokeDashoffset={-(i * 289) / MAX_HINTS}
                      style={
                        i < MAX_HINTS - hintsUsed
                          ? { filter: "drop-shadow(0 0 4px var(--ice))" }
                          : undefined
                      }
                    />
                  ))}
                </svg>
                <span className="absolute inset-2 flex items-center justify-center rounded-full border border-border bg-gradient-to-b from-secondary to-background transition-colors group-hover:border-ice/50">
                  <Scale className="size-6 text-ice glow-ice" />
                </span>
              </span>
              <span>
                <span className="block font-display text-sm uppercase tracking-[0.15em] text-foreground group-hover:text-ice">
                  Call your lawyer
                </span>
                <span className="mt-0.5 block font-mono text-[11px] text-muted-foreground">
                  {MAX_HINTS - hintsUsed} left · costs 0:30
                </span>
              </span>
            </button>
          </div>
        </aside>

        {/* Center: evidence web */}
        <section aria-label="Evidence bank" className="min-w-0">
          <div className="mb-2 flex items-center justify-between">
            <div className="text-[11px] uppercase tracking-[0.3em] text-muted-foreground">
              Evidence Bank
            </div>
            <div className="text-[11px] text-muted-foreground">
              {c.evidence.length - filled - seizedCount} available · {seizedCount} seized
            </div>
          </div>
          <EvidenceWeb
            cards={cards}
            slots={slots}
            selectedId={selectedId}
            bankHover={dragging && hover?.kind === "bank"}
            cardStatus={domino.cardStatus}
            hintedId={domino.blindspotHintId}
            chainSourceId={latestChain?.cardId ?? null}
            chainAffectedIds={chainAffectedIds}
            chainId={latestChain?.id ?? ""}
            onSelect={tapCard}
            onDrop={place}
            onHover={setHover}
            onDragState={(d) => {
              setDragging(d);
              if (d) setArmed(null);
            }}
          />
        </section>

        {/* Right: detail panel */}
        <aside className="panel flex flex-col p-4 lg:min-h-0 lg:overflow-y-auto">
          {selected ? (
            <>
              <div className="text-[11px] uppercase tracking-[0.3em] text-muted-foreground">
                Evidence · {CATEGORY_LABEL[selected.category]}
              </div>
              <h2 className="mt-1.5 font-display text-lg uppercase leading-tight tracking-wide">
                {selected.title}
              </h2>
              <div className="photo-frame mt-3 rotate-[0.6deg]">
                <img
                  src={CATEGORY_IMAGE[selected.category]}
                  alt={CATEGORY_LABEL[selected.category]}
                  className="aspect-[16/10] w-full object-cover"
                  width={992}
                  height={672}
                />
              </div>
              <div className="mt-3 font-mono text-xs text-ice">
                {timeText(selected)} · {CITY_NAMES[selected.city]}
              </div>
              <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">
                {selected.detail}
              </p>
              <div className="mt-3">
                {slots.includes(selected.id) ? (
                  <GameButton
                    variant="outline"
                    size="sm"
                    className="w-full"
                    onClick={() => place(selected.id, { kind: "bank" })}
                    disabled={domino.lockedSlots.includes(slots.indexOf(selected.id))}
                  >
                    Pull from timeline
                  </GameButton>
                ) : (
                  <GameButton
                    variant={armed === selected.id ? "gold" : "outline"}
                    size="sm"
                    className="w-full"
                    onClick={() => setArmed((a) => (a === selected.id ? null : selected.id))}
                    disabled={domino.cardStatus[selected.id] === "seized"}
                  >
                    {armed === selected.id ? "Now pick a block below" : "Place on timeline"}
                  </GameButton>
                )}
              </div>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">
              Select a piece of evidence to examine it.
            </p>
          )}

          <div className="mt-4 border-t border-border pt-3">
            <div className="text-[11px] uppercase tracking-[0.3em] text-muted-foreground">
              Road Times · No flights on record
            </div>
            <ul className="mt-2 grid grid-cols-1 gap-0.5 font-mono text-[11px]">
              {routes.map((r) => (
                <li
                  key={`${r.a}-${r.b}`}
                  className="flex justify-between gap-2 text-muted-foreground"
                >
                  <span>
                    {CITY_NAMES[r.a]} ↔ {CITY_NAMES[r.b]}
                  </span>
                  <span className="text-foreground">{duration(r.m)}</span>
                </li>
              ))}
            </ul>
            <div className="mt-3 text-[11px] text-danger">
              Crime scene: {c.crime.place}, {CITY_NAMES[c.crime.city]}
            </div>
          </div>
        </aside>
      </div>

      <div className="sticky bottom-0 z-30 mt-4 lg:static">
        {/* Timeline */}
        <section
          aria-label="Alibi timeline"
          className="border-t border-border bg-background/85 px-4 pb-2 pt-3 backdrop-blur-md lg:bg-background/60 lg:px-8"
        >
          <div className="flex items-center justify-between">
            <div className="text-[11px] uppercase tracking-[0.3em] text-muted-foreground">
              Alibi Timeline · 48 hours
            </div>
            {armed && (
              <div className="text-[11px] text-gold">
                Tap a block to file "{byId.get(armed)?.title}"
              </div>
            )}
          </div>
          <div className="-mx-4 overflow-x-auto px-4 pb-1 lg:mx-0 lg:overflow-visible lg:px-0">
            <div
              className="mt-2 grid min-w-[720px] gap-3 lg:min-w-0"
              style={{ gridTemplateColumns: `repeat(${c.slots}, minmax(0, 1fr))` }}
            >
              {slots.map((id, i) => {
                const e = id ? (byId.get(id) ?? null) : null;
                const isHover = hover?.kind === "slot" && hover.index === i;
                const isCrime = i === crimeIdx;
                const isLocked = domino.lockedSlots.includes(i);
                return (
                  <div key={i} className="flex flex-col items-center">
                    <div
                      className={cn(
                        "mb-1.5 font-mono text-[10.5px]",
                        isCrime ? "text-danger" : "text-muted-foreground",
                      )}
                    >
                      {dayName(blockStart(c, i))} {clock(blockStart(c, i))}
                    </div>
                    <div
                      data-drop={`slot-${i}`}
                      onClick={() => tapSlot(i)}
                      className={cn(
                        "relative h-[112px] w-full cursor-pointer border transition-all duration-150",
                        e ? "border-border" : "border-dashed border-border/80 bg-card/30",
                        isLocked && "border-danger/60",
                        isHover && "box-glow-gold bg-gold-soft",
                        !isHover && armed && !e && "border-gold/60",
                        isCrime && !isHover && "border-danger/50",
                      )}
                    >
                      {e ? (
                        <div className="h-full" onClick={(ev) => ev.stopPropagation()}>
                          <EvidenceCard
                            e={e}
                            variant="slot"
                            selected={selectedId === e.id}
                            status={domino.cardStatus[e.id] ?? "normal"}
                            inspectorHint={domino.blindspotHintId === e.id}
                            disabled={isLocked}
                            onSelect={() => {
                              if (armed && armed !== e.id) {
                                place(armed, { kind: "slot", index: i });
                                return;
                              }
                              tapCard(e.id);
                            }}
                            onDrop={(t) => place(e.id, t)}
                            onHover={setHover}
                            onDragState={setDragging}
                          />
                          {isLocked ? (
                            <span className="absolute right-1 top-1 z-20 flex items-center gap-1 bg-background/90 px-1.5 py-1 text-[8px] uppercase text-danger" aria-label={`${slotName(i)} locked by Inspector`}>
                              <LockKeyhole className="size-3" /> Locked
                            </span>
                          ) : (
                            <GameButton
                              variant="ghost"
                              size="sm"
                              onClick={(ev) => {
                                ev.stopPropagation();
                                place(e.id, { kind: "bank" });
                              }}
                              className="absolute right-1 top-1 z-20 size-7 min-h-7 p-0 text-muted-foreground"
                              aria-label={`Remove ${e.title} from ${slotName(i)}`}
                            >
                              <X className="size-3" />
                            </GameButton>
                          )}
                        </div>
                      ) : (
                        <div className="flex h-full flex-col items-center justify-center p-2 text-center">
                          <div className="font-display text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
                            {slotName(i)}
                          </div>
                          <div className="mt-1 text-[10px] text-muted-foreground/70">
                            Drop evidence
                          </div>
                          {isCrime && (
                            <div className="mt-2 text-[10px] uppercase tracking-wider text-danger">
                              Crime window
                            </div>
                          )}
                          {isLocked && <LockKeyhole className="mt-2 size-4 text-danger" aria-label="Locked by Inspector" />}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
            {/* Gold rail with markers */}
            <div className="relative mt-2 h-4 min-w-[720px] lg:min-w-0">
              <div className="absolute inset-x-0 top-1/2 h-px bg-gradient-to-r from-transparent via-gold/60 to-transparent" />
              <div
                className="absolute inset-0 grid"
                style={{ gridTemplateColumns: `repeat(${c.slots}, minmax(0, 1fr))` }}
              >
                {slots.map((id, i) => (
                  <div key={i} className="flex items-center justify-center">
                    <span
                      className={cn(
                        "size-2.5 diamond border",
                        i === crimeIdx
                          ? "border-danger bg-danger/40"
                          : id
                            ? "border-gold bg-gold shadow-[0_0_10px_var(--gold)]"
                            : "border-muted-foreground/60 bg-background",
                      )}
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Control bar */}
        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-background px-4 py-2 lg:bg-background/80 lg:px-8">
          <GameButton
            variant="ghost"
            size="sm"
            onClick={() => setSlots(slots.map((id, index) => domino.lockedSlots.includes(index) ? id : null))}
            disabled={!slots.some((id, index) => Boolean(id) && !domino.lockedSlots.includes(index))}
          >
            <RotateCcw className="size-3.5" /> Clear board
          </GameButton>
          <div className="hidden items-center gap-6 text-[11px] uppercase tracking-[0.2em] text-muted-foreground md:flex">
            <span className="flex items-center gap-2">
              <Move className="size-4 text-foreground" /> Drag · File
            </span>
            <span className="flex items-center gap-2">
              <MousePointerClick className="size-4 text-foreground" /> Click · Examine
            </span>
            <span className="flex items-center gap-2">
              <X className="size-4 text-foreground" /> Remove
            </span>
          </div>
          <GameButton onClick={onSubmit} disabled={filled === 0}>
            <span className="size-2 diamond bg-primary-foreground" /> Submit Alibi
          </GameButton>
        </footer>
      </div>
    </div>
  );
}
