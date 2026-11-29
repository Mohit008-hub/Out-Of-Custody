import { motion, type PanInfo } from "framer-motion";
import { Search } from "lucide-react";
import { useRef } from "react";

import { CITY_NAMES } from "@/game/cities";
import { findDropTarget, sameTarget, type DropTarget } from "@/game/drag";
import { CATEGORY_IMAGE, CATEGORY_LABEL } from "@/game/images";
import { clock, dayName } from "@/game/time";
import type { CardStatus, Evidence } from "@/game/types";
import { cn } from "@/lib/utils";

interface Props {
  e: Evidence;
  variant: "web" | "slot";
  selected: boolean;
  onSelect: () => void;
  onDrop: (target: DropTarget) => void;
  onHover: (target: DropTarget) => void;
  onDragState?: (dragging: boolean) => void;
  disabled?: boolean;
  status?: CardStatus;
  inspectorHint?: boolean;
}

function toClient(info: PanInfo) {
  return { x: info.point.x - window.scrollX, y: info.point.y - window.scrollY };
}

export function timeText(e: Evidence) {
  return e.end
    ? `${dayName(e.time)} ${clock(e.time)} – ${clock(e.end)}`
    : `${dayName(e.time)} ${clock(e.time)}`;
}

export function EvidenceCard({
  e,
  variant,
  selected,
  onSelect,
  onDrop,
  onHover,
  onDragState,
  disabled,
  status = "normal",
  inspectorHint = false,
}: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const last = useRef<DropTarget>(null);

  const handleDrag = (_: unknown, info: PanInfo) => {
    const p = toClient(info);
    const target = findDropTarget(p.x, p.y, ref.current);
    if (!sameTarget(target, last.current)) {
      last.current = target;
      onHover(target);
    }
  };

  const handleEnd = (_: unknown, info: PanInfo) => {
    const p = toClient(info);
    const target = findDropTarget(p.x, p.y, ref.current) ?? last.current;
    last.current = null;
    onHover(null);
    onDragState?.(false);
    onDrop(target);
  };

  const img = CATEGORY_IMAGE[e.category];
  const unavailable = disabled || status === "seized";
  const statusLabel = status === "normal" ? null : status.toUpperCase();
  const statusStyle =
    status === "corroborated"
      ? "border-corroborated/50 bg-corroborated/10 text-corroborated"
      : status === "scrutinized"
        ? "border-gold/50 bg-gold/10 text-gold"
        : status === "compromised" || status === "seized"
          ? "border-danger/50 bg-danger/10 text-danger"
          : "";

  return (
    <motion.div
      ref={ref}
      data-card-id={e.id}
      drag={!unavailable}
      dragSnapToOrigin
      dragMomentum={false}
      onDragStart={() => onDragState?.(true)}
      onDrag={handleDrag}
      onDragEnd={handleEnd}
      onTap={() => {
        if (!unavailable) onSelect();
      }}
      whileDrag={{ scale: 1.06, rotate: -1.5, zIndex: 80, cursor: "grabbing" }}
      whileHover={unavailable ? {} : { y: -2 }}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "tween", duration: 0.2 }}
      role="button"
      tabIndex={unavailable ? -1 : 0}
      aria-disabled={unavailable}
      aria-label={`${e.title}, ${CITY_NAMES[e.city]}, ${timeText(e)}${statusLabel ? `, ${statusLabel}` : ""}`}
      onKeyDown={(ev) => {
        if (unavailable) return;
        if (ev.key === "Enter" || ev.key === " ") {
          ev.preventDefault();
          onSelect();
        }
      }}
      className={cn(
        "relative z-10 cursor-grab touch-none select-none border bg-card/90 backdrop-blur-sm transition-[border-color,box-shadow] duration-200",
        selected ? "box-glow-gold" : "border-border hover:border-ice/40",
        variant === "web" ? "p-2" : "h-full p-1.5",
        unavailable && "cursor-not-allowed opacity-55 saturate-50",
      )}
    >
      {variant === "web" ? (
        <>
          <div className="flex items-start gap-2.5">
            <img
              src={img}
              alt=""
              draggable={false}
              className="size-8 shrink-0 rounded-full border border-border object-cover"
              loading="lazy"
              width={36}
              height={36}
            />
            <div className="min-w-0">
              <div className="text-[10px] font-medium text-gold/90">
                {CATEGORY_LABEL[e.category]}
              </div>
              <div className="font-display text-[12px] font-semibold uppercase leading-tight tracking-wide text-foreground">
                {e.title}
              </div>
            </div>
          </div>
          <div className="mt-1.5 border-t border-border pt-1">
            <div className="font-mono text-[10.5px] text-ice">{timeText(e)}</div>
            <div className="mt-0.5 flex items-end justify-between gap-2">
              <span className="text-[11px] leading-snug text-muted-foreground">
                {CITY_NAMES[e.city]} · {e.note}
              </span>
              <Search className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
            </div>
          </div>
          {(statusLabel || inspectorHint) && (
            <div className="mt-1.5 flex flex-wrap gap-1">
              {statusLabel && (
                <span className={cn("border px-1.5 py-0.5 font-mono text-[8px] uppercase", statusStyle)}>
                  {statusLabel}
                </span>
              )}
              {inspectorHint && (
                <span className="border border-corroborated/50 bg-corroborated/10 px-1.5 py-0.5 font-mono text-[8px] uppercase text-corroborated">
                  Blindspot hint
                </span>
              )}
            </div>
          )}
        </>
      ) : (
        <div className="flex h-full flex-col">
          <div className="relative h-9 overflow-hidden">
            <img
              src={img}
              alt=""
              draggable={false}
              className="size-full object-cover opacity-70"
              loading="lazy"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-card to-transparent" />
          </div>
          <div className="mt-1 font-display text-[11px] font-semibold uppercase leading-tight tracking-wide">
            {e.title}
          </div>
          <div className="mt-auto pt-1 font-mono text-[10px] text-ice">{timeText(e)}</div>
          <div className="text-[10px] text-muted-foreground">{CITY_NAMES[e.city]}</div>
          {(statusLabel || inspectorHint) && (
            <div className="mt-1 flex flex-wrap gap-1">
              {statusLabel && (
                <span className={cn("border px-1 py-0.5 font-mono text-[8px] uppercase", statusStyle)}>
                  {statusLabel}
                </span>
              )}
              {inspectorHint && (
                <span className="border border-corroborated/50 bg-corroborated/10 px-1 py-0.5 font-mono text-[8px] uppercase text-corroborated">
                  Blindspot
                </span>
              )}
            </div>
          )}
        </div>
      )}
    </motion.div>
  );
}
