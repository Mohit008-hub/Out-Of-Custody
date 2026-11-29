import { useEffect, useMemo, useRef, useState } from "react";

import type { DropTarget } from "@/game/drag";
import type { Evidence } from "@/game/types";
import { slotName } from "@/game/validate";
import { cn } from "@/lib/utils";

import { EvidenceCard } from "./EvidenceCard";

interface Props {
  cards: Evidence[];
  slots: (string | null)[];
  selectedId: string | null;
  bankHover: boolean;
  onSelect: (id: string) => void;
  onDrop: (id: string, t: DropTarget) => void;
  onHover: (t: DropTarget) => void;
  onDragState: (d: boolean) => void;
}

interface Line {
  key: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  hot: boolean;
}

export function EvidenceWeb({
  cards,
  slots,
  selectedId,
  bankHover,
  onSelect,
  onDrop,
  onHover,
  onDragState,
}: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [lines, setLines] = useState<Line[]>([]);
  const inBank = useMemo(() => cards.filter((c) => !slots.includes(c.id)), [cards, slots]);

  // Thread each city's evidence together in time order, like string on a pinboard.
  const pairs = useMemo(() => {
    const out: [string, string][] = [];
    const byCity = new Map<string, Evidence[]>();
    for (const e of [...inBank].sort((a, b) => a.time - b.time)) {
      const list = byCity.get(e.city) ?? [];
      list.push(e);
      byCity.set(e.city, list);
    }
    for (const list of byCity.values()) {
      for (let i = 1; i < list.length; i++) out.push([list[i - 1]!.id, list[i]!.id]);
    }
    return out;
  }, [inBank]);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      const pos = (id: string) => {
        const n = el.querySelector(`[data-slot-for="${id}"]`);
        if (!n) return null;
        const b = n.getBoundingClientRect();
        return { x: b.left - r.left + b.width / 2, y: b.top - r.top + b.height / 2 };
      };
      const next: Line[] = [];
      for (const [a, b] of pairs) {
        const p = pos(a);
        const q = pos(b);
        if (!p || !q) continue;
        next.push({
          key: `${a}-${b}`,
          x1: p.x,
          y1: p.y,
          x2: q.x,
          y2: q.y,
          hot: a === selectedId || b === selectedId,
        });
      }
      setLines(next);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [pairs, selectedId]);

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
        {lines.map((l) => (
          <g key={l.key}>
            <line
              x1={l.x1}
              y1={l.y1}
              x2={l.x2}
              y2={l.y2}
              stroke={l.hot ? "var(--gold)" : "var(--ice)"}
              strokeOpacity={l.hot ? 0.9 : 0.28}
              strokeWidth={l.hot ? 1.6 : 1}
              style={l.hot ? { filter: "drop-shadow(0 0 4px var(--gold))" } : undefined}
            />
          </g>
        ))}
      </svg>
      <div className="relative grid grid-cols-2 gap-x-5 gap-y-4 sm:grid-cols-3 xl:grid-cols-4">
        {cards.map((e) => {
          const placedAt = slots.indexOf(e.id);
          return (
            <div
              key={e.id}
              data-slot-for={placedAt < 0 ? e.id : undefined}
              className="min-h-[96px]"
            >
              {placedAt < 0 ? (
                <EvidenceCard
                  e={e}
                  variant="web"
                  selected={selectedId === e.id}
                  onSelect={() => onSelect(e.id)}
                  onDrop={(t) => onDrop(e.id, t)}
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
    </div>
  );
}
