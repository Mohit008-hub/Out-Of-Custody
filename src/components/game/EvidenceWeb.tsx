import { motion } from "framer-motion";
import { useEffect, useMemo, useRef, useState } from "react";

import type { DropTarget } from "@/game/drag";
import type { CardStatus, Evidence } from "@/game/types";
import { slotName } from "@/game/validate";
import { cn } from "@/lib/utils";

import { EvidenceCard } from "./EvidenceCard";

interface Props {
  cards: Evidence[];
  slots: (string | null)[];
  selectedId: string | null;
  bankHover: boolean;
  cardStatus: Record<string, CardStatus>;
  hintedId: string | null;
  chainSourceId: string | null;
  chainAffectedIds: string[];
  chainId: string;
  onSelect: (id: string) => void;
  onDrop: (id: string, target: DropTarget) => void;
  onHover: (target: DropTarget) => void;
  onDragState: (dragging: boolean) => void;
}

interface Line {
  key: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  hot: boolean;
}

interface PulseLine {
  key: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  status: CardStatus;
}

export function EvidenceWeb({
  cards,
  slots,
  selectedId,
  bankHover,
  cardStatus,
  hintedId,
  chainSourceId,
  chainAffectedIds,
  chainId,
  onSelect,
  onDrop,
  onHover,
  onDragState,
}: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [lines, setLines] = useState<Line[]>([]);
  const [pulseLines, setPulseLines] = useState<PulseLine[]>([]);
  const inBank = useMemo(() => cards.filter((card) => !slots.includes(card.id)), [cards, slots]);

  const pairs = useMemo(() => {
    const out: [string, string][] = [];
    const byCity = new Map<string, Evidence[]>();
    for (const card of [...inBank].sort((a, b) => a.time - b.time)) {
      const list = byCity.get(card.city) ?? [];
      list.push(card);
      byCity.set(card.city, list);
    }
    for (const list of byCity.values()) {
      for (let i = 1; i < list.length; i++) {
        const previous = list[i - 1];
        const current = list[i];
        if (previous && current) out.push([previous.id, current.id]);
      }
    }
    return out;
  }, [inBank]);

  useEffect(() => {
    const element = box.current;
    if (!element) return;
    const measure = () => {
      const bounds = element.getBoundingClientRect();
      const position = (id: string) => {
        const node = element.querySelector<HTMLElement>(`[data-slot-for="${id}"]`);
        if (!node) return null;
        const rect = node.getBoundingClientRect();
        return { x: rect.left - bounds.left + rect.width / 2, y: rect.top - bounds.top + rect.height / 2 };
      };
      const next: Line[] = [];
      for (const [a, b] of pairs) {
        const start = position(a);
        const end = position(b);
        if (!start || !end) continue;
        next.push({
          key: `${a}-${b}`,
          x1: start.x,
          y1: start.y,
          x2: end.x,
          y2: end.y,
          hot: a === selectedId || b === selectedId,
        });
      }
      setLines(next);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [pairs, selectedId]);

  useEffect(() => {
    if (!chainSourceId || !chainId || chainAffectedIds.length === 0) {
      setPulseLines([]);
      return;
    }
    let active = true;
    const measure = () => {
      const source = document.querySelector<HTMLElement>(`[data-card-id="${chainSourceId}"]`);
      const sourceRect = source?.getBoundingClientRect();
      if (!sourceRect) {
        setPulseLines([]);
        return;
      }
      const next: PulseLine[] = [];
      for (const id of chainAffectedIds) {
        if (id === chainSourceId) continue;
        const target = document.querySelector<HTMLElement>(`[data-card-id="${id}"]`);
        const targetRect = target?.getBoundingClientRect();
        if (!targetRect) continue;
        next.push({
          key: `${chainId}:${id}`,
          x1: sourceRect.left + sourceRect.width / 2,
          y1: sourceRect.top + sourceRect.height / 2,
          x2: targetRect.left + targetRect.width / 2,
          y2: targetRect.top + targetRect.height / 2,
          status: cardStatus[id] ?? "normal",
        });
      }
      if (active) setPulseLines(next);
    };
    measure();
    window.addEventListener("scroll", measure, true);
    window.addEventListener("resize", measure);
    const observer = box.current ? new ResizeObserver(measure) : null;
    if (box.current) observer?.observe(box.current);
    const timeout = window.setTimeout(() => setPulseLines([]), 1100);
    return () => {
      active = false;
      window.removeEventListener("scroll", measure, true);
      window.removeEventListener("resize", measure);
      observer?.disconnect();
      window.clearTimeout(timeout);
    };
  }, [cardStatus, chainAffectedIds, chainId, chainSourceId]);

  const strokeFor = (status: CardStatus) => {
    if (status === "corroborated") return "var(--corroborated)";
    if (status === "compromised" || status === "seized") return "var(--danger)";
    return "var(--gold)";
  };

  return (
    <div
      ref={box}
      data-drop="bank"
      className={cn(
        "relative rounded-sm border border-transparent p-1 transition-colors",
        bankHover && "border-ice/40 bg-ice/5",
      )}
    >
      <svg className="pointer-events-none absolute inset-0 size-full" aria-hidden>
        {lines.map((line) => (
          <g key={line.key}>
            <line
              x1={line.x1}
              y1={line.y1}
              x2={line.x2}
              y2={line.y2}
              stroke={line.hot ? "var(--gold)" : "var(--ice)"}
              strokeOpacity={line.hot ? 0.9 : 0.28}
              strokeWidth={line.hot ? 1.6 : 1}
              style={line.hot ? { filter: "drop-shadow(0 0 4px var(--gold))" } : undefined}
            />
          </g>
        ))}
      </svg>
      <div className="relative grid grid-cols-2 gap-x-5 gap-y-4 sm:grid-cols-3 xl:grid-cols-4">
        {cards.map((evidence) => {
          const placedAt = slots.indexOf(evidence.id);
          return (
            <div
              key={evidence.id}
              data-slot-for={placedAt < 0 ? evidence.id : undefined}
              className="min-h-[96px]"
            >
              {placedAt < 0 ? (
                <EvidenceCard
                  e={evidence}
                  variant="web"
                  selected={selectedId === evidence.id}
                  status={cardStatus[evidence.id] ?? "normal"}
                  inspectorHint={hintedId === evidence.id}
                  onSelect={() => onSelect(evidence.id)}
                  onDrop={(target) => onDrop(evidence.id, target)}
                  onHover={onHover}
                  onDragState={onDragState}
                />
              ) : (
                <div className="flex h-full min-h-[96px] flex-col items-center justify-center border border-dashed border-border/70 text-center">
                  <div className="font-display text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                    Filed
                  </div>
                  <div className="mt-1 font-mono text-[11px] text-gold/80">
                    {slotName(placedAt)}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
      <svg className="pointer-events-none fixed inset-0 z-[70] size-full overflow-visible" aria-hidden>
        {pulseLines.map((line) => (
          <motion.line
            key={line.key}
            x1={line.x1}
            y1={line.y1}
            x2={line.x2}
            y2={line.y2}
            stroke={strokeFor(line.status)}
            strokeLinecap="round"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: [0.2, 1, 0.15], strokeWidth: [1, 3, 1] }}
            transition={{ duration: 0.9, ease: "easeOut" }}
          />
        ))}
      </svg>
    </div>
  );
}