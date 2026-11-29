import { CITY_NAMES, travelMinutes } from "./cities";
import { clock, duration, stamp } from "./time";
import type { CardStatus, CaseFile, Evidence, Flaw, FlawType, Verdict } from "./types";

/** Minutes the suspect would need at the scene to commit the crime. */
export const CRIME_MINUTES = 30;
/** Being in the crime city within this many minutes of the crime counts as "at the scene". */
export const SCENE_RADIUS = 360;

export function blockStart(c: CaseFile, i: number): number {
  return c.windowStart + i * c.slotHours * 60;
}
export function blockEnd(c: CaseFile, i: number): number {
  return blockStart(c, i + 1);
}
export function blockLabel(c: CaseFile, i: number): string {
  return `${stamp(blockStart(c, i))} – ${clock(blockEnd(c, i))}`;
}
export function crimeBlock(c: CaseFile): number {
  return Math.floor((c.crime.time - c.windowStart) / (c.slotHours * 60));
}
export function endOf(e: Evidence): number {
  return e.end ?? e.time;
}
export function slotName(i: number): string {
  return `Block ${(i + 1).toString().padStart(2, "0")}`;
}

function flaw(type: FlawType, slot: number, card: Evidence | null, message: string): Flaw {
  return { type, slot, cardId: card?.id ?? null, message };
}

function verifiedLine(c: CaseFile, i: number, e: Evidence): string {
  const when = e.end ? `${stamp(e.time)} to ${clock(e.end)}` : stamp(e.time);
  return `${slotName(i)}. ${e.title}, ${CITY_NAMES[e.city]}, ${when}. It checks out.`;
}

export interface ValidationModifiers {
  cardStatus?: Readonly<Record<string, CardStatus>>;
  blindspot?: boolean;
}

export function requiredTravelMinutes(
  c: CaseFile,
  from: Evidence["city"],
  to: Evidence["city"],
  slot: number,
  blindspot = false,
): number {
  const required = travelMinutes(from, to);
  const crimeSlot = crimeBlock(c);
  return blindspot && (slot === crimeSlot || slot - 1 === crimeSlot)
    ? Math.ceil(required * 0.75)
    : required;
}

/** Checks a single placed card in context. Returns the first flaw, or null. */
function checkSlot(
  c: CaseFile,
  placed: Evidence[],
  i: number,
  modifiers: ValidationModifiers,
): Flaw | null {
  const e = placed[i];
  if (!e) return flaw("empty", i, null, `${slotName(i)} is blank.`);
  const prev = i > 0 ? (placed[i - 1] ?? null) : null;
  const start = blockStart(c, i);
  const end = blockEnd(c, i);

  if (!(e.time >= start && e.time < end)) {
    return flaw(
      "mismatch",
      i,
      e,
      `${e.title} is stamped ${stamp(e.time)}. That's not inside ${slotName(i)} (${blockLabel(c, i)}). Your own paperwork betrays you.`,
    );
  }
  if (e.weak) return flaw("weak", i, e, `${e.title}? ${e.weak}`);
  if (e.incriminating) return flaw("incriminating", i, e, `${e.title}. ${e.incriminating}`);

  for (const other of placed) {
    if (other.id === e.id) continue;
    const hit = (e.blocksTags ?? []).some((tag) => (other.tags ?? []).includes(tag));
    if (hit) {
      return flaw(
        "conflict",
        i,
        e,
        `${e.title} and ${other.title} cannot both be true. One of them is a lie, so both are.`,
      );
    }
  }

  if (modifiers.cardStatus?.[e.id] === "scrutinized") {
    const adjacentSupport = [placed[i - 1], placed[i + 1]].some(
      (card) => card?.category === "digital" || card?.category === "cctv",
    );
    if (!adjacentSupport) {
      return flaw(
        "scrutinized",
        i,
        e,
        `${e.title} is under Inspector scrutiny. File a digital or CCTV record beside it to make it hold up.`,
      );
    }
  }

  if (prev) {
    const gap = e.time - endOf(prev);
    const need = requiredTravelMinutes(c, prev.city, e.city, i, modifiers.blindspot);
    if (need > gap) {
      return flaw(
        "travel",
        i,
        e,
        `${CITY_NAMES[prev.city]} at ${stamp(endOf(prev))}, then ${CITY_NAMES[e.city]} at ${stamp(e.time)}? That road takes ${duration(need)}. You had ${duration(Math.max(0, gap))}. And there are no flights on your record.`,
      );
    }
  }

  const near =
    e.city === c.crime.city &&
    endOf(e) >= c.crime.time - SCENE_RADIUS &&
    e.time <= c.crime.time + SCENE_RADIUS;
  if (near) {
    return flaw(
      "scene",
      i,
      e,
      `${e.title} puts you in ${CITY_NAMES[e.city]} at ${stamp(e.time)}. That's a short walk from the ${c.crime.place}. Thank you for confessing.`,
    );
  }

  if (prev) {
    const from = endOf(prev);
    if (c.crime.time > from && c.crime.time < e.time) {
      const crimeSlot = crimeBlock(c);
      const need =
        requiredTravelMinutes(c, prev.city, c.crime.city, crimeSlot, modifiers.blindspot) +
        CRIME_MINUTES +
        requiredTravelMinutes(c, c.crime.city, e.city, crimeSlot, modifiers.blindspot);
      const gap = e.time - from;
      if (need <= gap) {
        return flaw(
          "window",
          i,
          e,
          `Between ${stamp(from)} and ${stamp(e.time)} nobody can vouch for you. ${duration(gap)} is plenty to reach the ${c.crime.place} and get back.`,
        );
      }
    }
  }
  return null;
}

/** Validates a full timeline. `slots` holds evidence ids (or null) in block order. */
export function validateAlibi(
  c: CaseFile,
  slots: (string | null)[],
  modifiers: ValidationModifiers = {},
): Verdict {
  const byId = new Map(c.evidence.map((e) => [e.id, e]));
  const lines: string[] = [];

  for (let i = 0; i < c.slots; i++) {
    if (!slots[i]) {
      return {
        ok: false,
        lines: [],
        flaw: flaw(
          "empty",
          i,
          null,
          `${slotName(i)} is blank. ${c.slotHours} hours you can't account for? That's where you were.`,
        ),
      };
    }
  }

  const placed: Evidence[] = [];
  for (let i = 0; i < c.slots; i++) {
    const id = slots[i];
    const evidence = id ? byId.get(id) : undefined;
    if (!evidence) {
      return {
        ok: false,
        lines: [],
        flaw: flaw("mismatch", i, null, `${slotName(i)} contains evidence that is not in this case file.`),
      };
    }
    placed.push(evidence);
  }

  for (let i = 1; i < placed.length; i++) {
    const previous = placed[i - 1];
    const current = placed[i];
    if (!previous || !current) continue;
    if (current.time < previous.time) {
      return {
        ok: false,
        lines: [],
        flaw: flaw(
          "order",
          i,
          current,
          `${current.title} happened before ${previous.title}, yet you filed it after. You're inventing this as you go.`,
        ),
      };
    }
  }

  for (let i = 0; i < placed.length; i++) {
    const card = placed[i];
    if (!card) continue;
    const issue = checkSlot(c, placed, i, modifiers);
    if (issue) return { ok: false, lines, flaw: issue };
    lines.push(verifiedLine(c, i, card));
  }

  const first = placed[0];
  const last = placed[placed.length - 1];
  if (!first || !last) {
    return { ok: false, lines: [], flaw: flaw("empty", 0, null, "The timeline is empty.") };
  }
  if (c.crime.time < first.time || c.crime.time > endOf(last)) {
    const i = c.crime.time < first.time ? 0 : placed.length - 1;
    return {
      ok: false,
      lines,
      flaw: flaw(
        "window",
        i,
        placed[i] ?? null,
        `Nothing you've shown covers ${stamp(c.crime.time)}. That's when it happened.`,
      ),
    };
  }

  return { ok: true, lines, flaw: null };
}

export const HINTS: Record<FlawType, (slot: string) => string> = {
  empty: (s) => `${s} is empty. A blank hour reads as guilt. Fill every block.`,
  order: (s) => `Around ${s} the clock runs backwards. Check the times.`,
  mismatch: (s) => `The timestamp on ${s} doesn't belong in that block.`,
  weak: (s) => `${s} won't hold up. Cash, hearsay and friends don't count.`,
  incriminating: (s) => `What's in ${s} helps the prosecution, not you.`,
  conflict: (s) => `${s} contradicts something else on your board.`,
  travel: (s) => `Nobody drives that fast. Look at the trip into ${s}.`,
  scene: (s) => `${s} puts you far too close to the scene.`,
  window: (s) => `The gap before ${s} is long enough to reach the scene. Close that window.`,
  scrutinized: (s) => `${s} is under High Scrutiny. Support it with a neighboring digital or CCTV record.`,
};

export function hintFor(c: CaseFile, slots: (string | null)[]): string {
  const verdict = validateAlibi(c, slots);
  if (!verdict.flaw) return "Between you and me? It's airtight. Submit it before he changes his mind.";
  return HINTS[verdict.flaw.type](slotName(verdict.flaw.slot));
}

export function scoreFor(secondsLeft: number, hintsUsed: number): number {
  return Math.max(0, Math.round(1000 + 5 * secondsLeft - 150 * hintsUsed));
}

export function rankFor(score: number): string {
  if (score >= 2200) return "Untouchable";
  if (score >= 1800) return "Airtight";
  if (score >= 1400) return "Convincing";
  return "Barely Walked";
}
