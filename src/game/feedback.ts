import { CITY_NAMES, travelMinutes } from "./cities";
import { stamp } from "./time";
import type { CaseFile, DominoState, Evidence, Flaw, FlawType } from "./types";
import { blockEnd, blockStart, crimeBlock, endOf, requiredTravelMinutes, slotName } from "./validate";

export type PlacementRiskSeverity = "safe" | "caution" | "invalid";

export interface PlacementInsight {
  severity: PlacementRiskSeverity;
  headline: string;
  reason: string;
  relatedIds: string[];
}

export interface FlawCauseSummary {
  codeLabel: string;
  title: string;
  explanation: string;
  fixTip: string;
  involvedCardIds: string[];
}

export function evaluateSlotPlacementRisk(
  c: CaseFile,
  slots: (string | null)[],
  slotIndex: number,
  candidateId: string,
  domino: DominoState,
): PlacementInsight {
  const byId = new Map(c.evidence.map((e) => [e.id, e]));
  const card = byId.get(candidateId);
  if (!card) {
    return {
      severity: "invalid",
      headline: "Unknown Evidence",
      reason: "Selected evidence is not part of this case dossier.",
      relatedIds: [],
    };
  }

  const slotLabel = slotName(slotIndex);
  const start = blockStart(c, slotIndex);
  const end = blockEnd(c, slotIndex);

  if (domino.lockedSlots.includes(slotIndex)) {
    return {
      severity: "invalid",
      headline: `${slotLabel} Locked by Inspector`,
      reason: `Inspector Lockdown sealed ${slotLabel}; this block cannot be altered.`,
      relatedIds: [card.id],
    };
  }

  if (domino.cardStatus[card.id] === "seized") {
    return {
      severity: "invalid",
      headline: "Evidence Seized",
      reason: `${card.title} was seized by the Inspector and cannot be filed.`,
      relatedIds: [card.id],
    };
  }

  if (!(card.time >= start && card.time < end)) {
    return {
      severity: "invalid",
      headline: "Timestamp Outside Block",
      reason: `${card.title} is stamped ${stamp(card.time)}, outside ${slotLabel} (${stamp(start)} – ${stamp(end)}).`,
      relatedIds: [card.id],
    };
  }

  if (card.weak) {
    return {
      severity: "invalid",
      headline: "Weak Alibi Proof",
      reason: `${card.title} will not hold up under cross-examination: ${card.weak}`,
      relatedIds: [card.id],
    };
  }

  if (card.incriminating) {
    return {
      severity: "invalid",
      headline: "Self-Incriminating Entry",
      reason: `${card.title} helps the prosecution: ${card.incriminating}`,
      relatedIds: [card.id],
    };
  }

  const conflicting = c.evidence.find(
    (other) =>
      other.id !== card.id &&
      slots.includes(other.id) &&
      (card.blocksTags ?? []).some((tag) => (other.tags ?? []).includes(tag)),
  );
  if (conflicting) {
    return {
      severity: "invalid",
      headline: "Direct Contradiction",
      reason: `${card.title} conflicts with already-filed ${conflicting.title}; mutually exclusive facts break your alibi.`,
      relatedIds: [card.id, conflicting.id],
    };
  }

  let prevCard: Evidence | null = null;
  for (let i = slotIndex - 1; i >= 0; i--) {
    const id = slots[i];
    if (id && id !== card.id) {
      const found = byId.get(id);
      if (found) {
        prevCard = found;
        break;
      }
    }
  }

  let nextCard: Evidence | null = null;
  for (let i = slotIndex + 1; i < c.slots; i++) {
    const id = slots[i];
    if (id && id !== card.id) {
      const found = byId.get(id);
      if (found) {
        nextCard = found;
        break;
      }
    }
  }

  if (prevCard && card.time < prevCard.time) {
    return {
      severity: "invalid",
      headline: "Clock Runs Backward",
      reason: `${card.title} (${stamp(card.time)}) occurs earlier than prior evidence ${prevCard.title} (${stamp(prevCard.time)}).`,
      relatedIds: [card.id, prevCard.id],
    };
  }

  if (nextCard && nextCard.time < card.time) {
    return {
      severity: "invalid",
      headline: "Out of Chronological Order",
      reason: `${card.title} (${stamp(card.time)}) is stamped after later evidence ${nextCard.title} (${stamp(nextCard.time)}).`,
      relatedIds: [card.id, nextCard.id],
    };
  }

  if (prevCard) {
    const gap = card.time - endOf(prevCard);
    const need = requiredTravelMinutes(c, prevCard.city, card.city, slotIndex, domino.blindspot);
    if (need > gap) {
      return {
        severity: "invalid",
        headline: "Impossible Road Transfer",
        reason: `${CITY_NAMES[prevCard.city]} to ${CITY_NAMES[card.city]} needs ${need}m road time, but only ${Math.max(0, gap)}m separates ${stamp(endOf(prevCard))} and ${stamp(card.time)}.`,
        relatedIds: [card.id, prevCard.id],
      };
    }
  }

  if (nextCard) {
    const gap = nextCard.time - endOf(card);
    const need = requiredTravelMinutes(c, card.city, nextCard.city, slotIndex + 1, domino.blindspot);
    if (need > gap) {
      return {
        severity: "invalid",
        headline: "Tight Exit Window Conflict",
        reason: `Moving from ${CITY_NAMES[card.city]} (${stamp(endOf(card))}) to ${CITY_NAMES[nextCard.city]} (${stamp(nextCard.time)}) requires ${need}m, leaving ${Math.max(0, gap)}m.`,
        relatedIds: [card.id, nextCard.id],
      };
    }
  }

  const nearScene =
    card.city === c.crime.city &&
    endOf(card) >= c.crime.time - 360 &&
    card.time <= c.crime.time + 360;
  if (nearScene) {
    return {
      severity: "invalid",
      headline: "Too Close to Crime Scene",
      reason: `${card.title} places you in ${CITY_NAMES[card.city]} near ${c.crime.place} around ${stamp(c.crime.time)}.`,
      relatedIds: [card.id],
    };
  }

  if (domino.cardStatus[card.id] === "scrutinized") {
    const leftCard = slotIndex > 0 ? byId.get(slots[slotIndex - 1] ?? "") : undefined;
    const rightCard = slotIndex < c.slots - 1 ? byId.get(slots[slotIndex + 1] ?? "") : undefined;
    const hasSupport = [leftCard, rightCard].some(
      (adj) => adj && adj.id !== card.id && (adj.category === "digital" || adj.category === "cctv"),
    );
    if (!hasSupport) {
      return {
        severity: "caution",
        headline: "High Scrutiny — Needs Corroboration",
        reason: `${card.title} is under Inspector scrutiny; place a Digital or CCTV card next to it before submitting.`,
        relatedIds: [card.id],
      };
    }
  }

  if (prevCard && prevCard.city !== card.city) {
    const gap = card.time - endOf(prevCard);
    const baseRoad = travelMinutes(prevCard.city, card.city);
    if (gap < baseRoad + 90) {
      return {
        severity: "caution",
        headline: "Tight Inter-City Buffer",
        reason: `${CITY_NAMES[prevCard.city]} → ${CITY_NAMES[card.city]} has only ${gap - baseRoad}m buffer above road travel; Domino Protocol may flag tight jumps.`,
        relatedIds: [card.id, prevCard.id],
      };
    }
  }

  const crimeIdx = crimeBlock(c);
  if (slotIndex === crimeIdx && !slots[slotIndex - 1] && !slots[slotIndex + 1]) {
    return {
      severity: "caution",
      headline: "Isolated Crime-Window Slot",
      reason: "Placing in the crime block with empty neighbors increases friction and suspicion gain.",
      relatedIds: [card.id],
    };
  }

  return {
    severity: "safe",
    headline: "Timeline & Route Compatible",
    reason: `${card.title} fits ${slotLabel} timing and travel constraints with no detected conflict.`,
    relatedIds: [card.id],
  };
}

const FLAW_META: Record<FlawType, { codeLabel: string; title: string; fixTip: string }> = {
  empty: {
    codeLabel: "GAP-01 // MISSING BLOCK",
    title: "Unaccounted Time Block",
    fixTip: "Drag or tap an evidence card into every empty timeline block before submitting.",
  },
  order: {
    codeLabel: "CHR-02 // TIMELINE ORDER",
    title: "Out-of-Order Chronology",
    fixTip: "Arrange cards strictly from earliest timestamp on the left to latest on the right.",
  },
  mismatch: {
    codeLabel: "TMP-03 // BLOCK MISMATCH",
    title: "Timestamp Outside Slot Window",
    fixTip: "Move the card into the block whose time window matches its recorded timestamp.",
  },
  weak: {
    codeLabel: "PRV-04 // WEAK PROOF",
    title: "Insufficient Alibi Evidence",
    fixTip: "Swap out hearsay, cash, or weak proof for verifiable records.",
  },
  incriminating: {
    codeLabel: "INC-05 // SELF-INCRIMINATING",
    title: "Evidence Helps Prosecution",
    fixTip: "Remove or replace this card so your timeline does not implicate you.",
  },
  conflict: {
    codeLabel: "CON-06 // CONTRADICTION",
    title: "Mutually Exclusive Claims",
    fixTip: "Remove one of the conflicting cards so your statements stay consistent.",
  },
  travel: {
    codeLabel: "TRV-07 // ROAD IMPOSSIBILITY",
    title: "Insufficient Travel Time Between Cities",
    fixTip: "Check the Road Times table and leave enough minutes between city changes.",
  },
  scene: {
    codeLabel: "SCN-08 // CRIME PROXIMITY",
    title: "Too Close to Crime Scene & Time",
    fixTip: "Anchor your alibi in another city or outside the crime window.",
  },
  window: {
    codeLabel: "WIN-09 // UNCOVERED CRIME WINDOW",
    title: "Open Opportunity Window Around Crime",
    fixTip: "Close gaps around the crime timestamp so no unaccounted detour exists.",
  },
  scrutinized: {
    codeLabel: "SCR-10 // HIGH SCRUTINY",
    title: "Uncorroborated Scrutinized Evidence",
    fixTip: "Place a Digital or CCTV card directly adjacent to the scrutinized card.",
  },
};

export function summarizeFlawCause(
  c: CaseFile,
  slots: (string | null)[],
  flaw: Flaw,
): FlawCauseSummary {
  const meta = FLAW_META[flaw.type];
  const byId = new Map(c.evidence.map((e) => [e.id, e]));
  const primaryId = flaw.cardId ?? slots[flaw.slot] ?? null;
  const primaryCard = primaryId ? byId.get(primaryId) : undefined;
  const involved = new Set<string>(primaryId ? [primaryId] : []);

  if (flaw.type === "conflict" && primaryCard) {
    for (const otherId of slots) {
      if (!otherId || otherId === primaryCard.id) continue;
      const other = byId.get(otherId);
      if (other && (primaryCard.blocksTags ?? []).some((tag) => (other.tags ?? []).includes(tag))) {
        involved.add(other.id);
      }
    }
  } else if ((flaw.type === "travel" || flaw.type === "order") && flaw.slot > 0) {
    for (let i = flaw.slot - 1; i >= 0; i--) {
      const prevId = slots[i];
      if (prevId) {
        involved.add(prevId);
        break;
      }
    }
  }

  return {
    codeLabel: meta.codeLabel,
    title: meta.title,
    explanation: flaw.message,
    fixTip: meta.fixTip,
    involvedCardIds: [...involved],
  };
}
