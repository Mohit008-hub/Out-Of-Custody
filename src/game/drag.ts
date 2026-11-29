export type DropTarget = { kind: "slot"; index: number } | { kind: "bank" } | null;

export function sameTarget(a: DropTarget, b: DropTarget): boolean {
  if (a === null || b === null) return a === b;
  if (a.kind !== b.kind) return false;
  return a.kind === "bank" || (b.kind === "slot" && a.index === b.index);
}

/** Finds the drop zone under a viewport point, ignoring the element being dragged. */
export function findDropTarget(x: number, y: number, self: HTMLElement | null): DropTarget {
  if (typeof document === "undefined") return null;
  for (const el of document.elementsFromPoint(x, y)) {
    if (self && self.contains(el)) continue;
    const zone = el.closest("[data-drop]");
    if (!zone) continue;
    const v = zone.getAttribute("data-drop") ?? "";
    if (v === "bank") return { kind: "bank" };
    if (v.startsWith("slot-")) return { kind: "slot", index: Number(v.slice(5)) };
  }
  return null;
}
