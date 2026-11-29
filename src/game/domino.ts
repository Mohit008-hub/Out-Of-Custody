import { travelMinutes } from "./cities";
import { blockStart, crimeBlock, endOf } from "./validate";
import type { CardStatus, CaseFile, DominoState, Evidence, TimerMultiplier } from "./types";

export const STARTING_SUSPICION = 20;

export interface DominoTransition {
  state: DominoState;
  timeBonus: number;
  affectedCardIds: string[];
}

export function canMoveEvidence(
  state: DominoState,
  sourceSlot: number | null,
  targetSlot: number | null,
  status: CardStatus,
): boolean {
  if (status === "seized") return false;
  if (sourceSlot !== null && state.lockedSlots.includes(sourceSlot)) return false;
  if (targetSlot !== null && state.lockedSlots.includes(targetSlot)) return false;
  return true;
}

export function createInitialDominoState(evidence: Evidence[]): DominoState {
  return {
    suspicion: STARTING_SUSPICION,
    timerMultiplier: 1,
    lockedSlots: [],
    cardStatus: Object.fromEntries(evidence.map((card) => [card.id, "normal"])),
    dominoHistory: [],
    blindspot: false,
    blindspotHintId: null,
    sequence: 0,
  };
}

function isLinked(a: Evidence, b: Evidence): boolean {
  if (a.city === b.city) return true;
  if (a.links?.includes(b.id) || b.links?.includes(a.id)) return true;
  const aTags = a.tags ?? [];
  const bTags = b.tags ?? [];
  return aTags.some((tag) => bTags.includes(tag) || (b.blocksTags ?? []).includes(tag)) ||
    bTags.some((tag) => (a.blocksTags ?? []).includes(tag));
}

function routeGapIsTight(a: Evidence, b: Evidence, gap: number): boolean {
  if (a.city === b.city) return false;
  const required = travelMinutes(a.city, b.city);
  return gap >= required && gap < required + 90;
}

function getNeighbor(
  caseFile: CaseFile,
  slots: (string | null)[],
  start: number,
  direction: -1 | 1,
): { evidence: Evidence; slot: number } | null {
  const byId = new Map(caseFile.evidence.map((card) => [card.id, card]));
  for (let slot = start + direction; slot >= 0 && slot < caseFile.slots; slot += direction) {
    const id = slots[slot];
    if (!id) continue;
    const evidence = byId.get(id);
    if (evidence) return { evidence, slot };
  }
  return null;
}

function seededIndex(seed: string, length: number): number {
  if (length <= 1) return 0;
  let hash = 2166136261;
  for (const char of seed) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  return (hash >>> 0) % length;
}

function asCardStatus(status: CardStatus | undefined): CardStatus {
  return status ?? "normal";
}

export function resolveDominoPlacement(
  caseFile: CaseFile,
  slots: (string | null)[],
  state: DominoState,
  cardId: string,
  slot: number,
): DominoTransition {
  const placed = caseFile.evidence.find((card) => card.id === cardId);
  if (!placed || slot < 0 || slot >= caseFile.slots || slots[slot] !== cardId) {
    return { state, timeBonus: 0, affectedCardIds: [] };
  }

  const byId = new Map(caseFile.evidence.map((card) => [card.id, card]));
  const before = getNeighbor(caseFile, slots, slot, -1);
  const after = getNeighbor(caseFile, slots, slot, 1);
  const precedingGap = before ? placed.time - endOf(before.evidence) : null;
  const followingGap = after ? after.evidence.time - endOf(placed) : null;
  const impossibleTravel = Boolean(
    (before && precedingGap !== null && travelMinutes(before.evidence.city, placed.city) > precedingGap) ||
    (after && followingGap !== null && travelMinutes(placed.city, after.evidence.city) > followingGap),
  );
  const tightJump = Boolean(
    (before && precedingGap !== null && routeGapIsTight(before.evidence, placed, precedingGap)) ||
    (after && followingGap !== null && routeGapIsTight(placed, after.evidence, followingGap)),
  );
  const directCrimeIsolation =
    slot === crimeBlock(caseFile) && !slots[slot - 1] && !slots[slot + 1];
  const friction = impossibleTravel || tightJump || directCrimeIsolation;
  const isolated = !slots[slot - 1] && !slots[slot + 1];
  const placedBefore = slots
    .map((id) => (id ? byId.get(id) : undefined))
    .filter((card): card is Evidence => card !== undefined && card.id !== placed.id);
  const sameCityContext = placedBefore.some((card) => card.city === placed.city);
  const bank = caseFile.evidence.filter((card) => !slots.includes(card.id));
  const linkedBank = bank.filter((card) => isLinked(placed, card));
  const synergy = !friction && (sameCityContext || linkedBank.length > 0);

  const nextStatus: Record<string, CardStatus> = { ...state.cardStatus };
  const affected = new Set<string>();
  const rippleStatus: CardStatus | null = friction
    ? impossibleTravel
      ? "compromised"
      : "scrutinized"
    : synergy
      ? "corroborated"
      : null;

  if (rippleStatus) {
    for (const card of linkedBank) {
      const current = asCardStatus(nextStatus[card.id]);
      if (current === "seized" || (rippleStatus === "corroborated" && current !== "normal")) continue;
      if (current !== rippleStatus) {
        nextStatus[card.id] = rippleStatus;
        affected.add(card.id);
      }
    }
  }
  if (friction) {
    const newStatus = impossibleTravel ? "compromised" : "scrutinized";
    if (asCardStatus(nextStatus[placed.id]) !== newStatus) {
      nextStatus[placed.id] = newStatus;
      affected.add(placed.id);
    }
  }

  const placedStatus = asCardStatus(nextStatus[placed.id]);
  const highPressure = state.suspicion > 50 || placedStatus === "scrutinized" || placedStatus === "compromised";
  let suspicionChange = 0;
  let timeBonus = 0;
  let timerMultiplier: TimerMultiplier = 1;
  if (highPressure) {
    suspicionChange = 25;
  } else if (placedStatus === "corroborated") {
    suspicionChange = -15;
    timeBonus = 15;
    timerMultiplier = 0.85;
  } else if (isolated && placedStatus === "normal") {
    suspicionChange = 10;
  }
  const suspicion = Math.min(100, Math.max(0, state.suspicion + suspicionChange));
  if (highPressure) timerMultiplier = suspicion >= 75 ? 2 : 1.5;

  const highScrutinyCrossed = state.suspicion < 50 && suspicion >= 50;
  const lockdownCrossed = state.suspicion < 75 && suspicion >= 75;
  const lockedSlots = [...state.lockedSlots];
  const mutationMessages: string[] = [];
  if (highScrutinyCrossed) {
    for (const card of caseFile.evidence) {
      const isUnplaced = !slots.includes(card.id);
      const isSoftEvidence = card.category === "witness" || card.category === "receipt";
      if (isUnplaced && isSoftEvidence && nextStatus[card.id] !== "seized") {
        nextStatus[card.id] = "scrutinized";
        affected.add(card.id);
      }
    }
    mutationMessages.push("High Scrutiny: remaining witnesses and receipts are scrutinized.");
  }

  if (lockdownCrossed) {
    const earliestPlaced = slots.findIndex((id) => Boolean(id));
    if (earliestPlaced >= 0 && !lockedSlots.includes(earliestPlaced)) {
      lockedSlots.push(earliestPlaced);
      mutationMessages.push(`Inspector Lockdown: Block ${(earliestPlaced + 1).toString().padStart(2, "0")} is locked.`);
    }
    const candidates = caseFile.evidence.filter(
      (card) => !slots.includes(card.id) && nextStatus[card.id] !== "seized",
    );
    const seized = candidates[seededIndex(`${caseFile.id}:${cardId}:${state.sequence}`, candidates.length)];
    if (seized) {
      nextStatus[seized.id] = "seized";
      affected.add(seized.id);
      mutationMessages.push(`${seized.title} was seized from the Evidence Bank.`);
    }
  }

  const blindspot = state.blindspot || suspicion < 15;
  let blindspotHintId = state.blindspotHintId;
  if (!state.blindspot && blindspot) {
    const traps = caseFile.evidence.filter(
      (card) => !slots.includes(card.id) && nextStatus[card.id] !== "seized" &&
        (card.weak || card.incriminating || card.blocksTags?.length),
    );
    blindspotHintId = traps[0]?.id ?? null;
    if (blindspotHintId) affected.add(blindspotHintId);
  }
  if (!state.blindspot && blindspot) mutationMessages.push("Alibi Momentum: the Inspector Blindspot is open.");

  const stepOne = friction
    ? impossibleTravel
      ? `A travel conflict compromises ${linkedBank.length} linked bank clue(s).`
      : directCrimeIsolation
        ? `The isolated Crime Window scrutinizes ${linkedBank.length} linked bank clue(s).`
        : `A tight city jump scrutinizes ${linkedBank.length} linked bank clue(s).`
    : synergy
      ? `${linkedBank.length} linked bank clue(s) corroborated by the city and timeline.`
      : "No city or timeline link; the placed evidence remains uncorroborated.";
  const stepTwo = highPressure
    ? `Suspicion +${suspicionChange}% · clock ${timerMultiplier.toFixed(timerMultiplier === 2 ? 0 : 1)}× speed.`
    : suspicionChange < 0
      ? `Suspicion −15% · +15 seconds · clock 0.85×.`
      : suspicionChange > 0
        ? `Suspicion +10% · isolated placement · clock 1×.`
        : `Suspicion unchanged at ${suspicion}% · clock 1×.`;
  const stepThree = mutationMessages.length > 0
    ? mutationMessages.join(" ")
    : "No new slot lock or bank seizure; the current board remains in play.";

  const sequence = state.sequence + 1;
  const log = {
    id: `${caseFile.id}:${sequence}`,
    cardId,
    slot,
    steps: [stepOne, stepTwo, stepThree] as [string, string, string],
    affectedCardIds: [...affected],
  };
  const nextState: DominoState = {
    suspicion,
    timerMultiplier,
    lockedSlots,
    cardStatus: nextStatus,
    dominoHistory: [...state.dominoHistory, log].slice(-3),
    blindspot,
    blindspotHintId,
    sequence,
  };
  return { state: nextState, timeBonus, affectedCardIds: log.affectedCardIds };
}