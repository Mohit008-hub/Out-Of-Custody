import { describe, expect, it } from "vitest";

import { CASES } from "@/game/cases";
import { createCaseScaffold, assembleGeneratedCase } from "@/game/generated-case";
import { canMoveEvidence, createInitialDominoState, resolveDominoPlacement } from "@/game/domino";
import { requiredTravelMinutes, validateAlibi } from "@/game/validate";

function makeSlots(caseId: string, entries: Record<number, string>) {
  const caseFile = CASES.find((item) => item.id === caseId);
  if (!caseFile) throw new Error(`Unknown test case: ${caseId}`);
  const slots: (string | null)[] = Array.from({ length: caseFile.slots }, () => null);
  for (const [index, cardId] of Object.entries(entries)) slots[Number(index)] = cardId;
  return slots;
}

describe("Domino Protocol", () => {
  it("starts every preset and generated case at 20% suspicion with normal cards", () => {
    const generated = createCaseScaffold("Rookie");
    const assembled = assembleGeneratedCase(
      generated,
      {
        title: generated.title,
        summary: generated.summary,
        briefing: generated.briefing,
        crimeWhat: generated.crime.what,
        crimePlace: generated.crime.place,
        evidence: generated.evidence.map((card) => ({
          id: card.id,
          title: card.title,
          note: card.note,
          detail: card.detail,
          weak: card.weak ?? null,
          incriminating: card.incriminating ?? null,
        })),
      },
      "generated-test-case",
    );

    for (const caseFile of [...CASES, assembled]) {
      const state = createInitialDominoState(caseFile.evidence);
      expect(state.suspicion).toBe(20);
      expect(state.timerMultiplier).toBe(1);
      expect(Object.values(state.cardStatus).every((status) => status === "normal")).toBe(true);
    }
  });

  it("corroborates linked bank cards, rewards corroborated placements, and opens the blindspot below 15", () => {
    const marine = CASES[0];
    if (!marine) throw new Error("Missing Marine Drive case");
    const first = resolveDominoPlacement(
      marine,
      makeSlots(marine.id, { 0: "m1" }),
      createInitialDominoState(marine.evidence),
      "m1",
      0,
    );
    expect(first.state.cardStatus["m2"]).toBe("corroborated");
    expect(first.state.suspicion).toBe(30);

    const second = resolveDominoPlacement(
      marine,
      makeSlots(marine.id, { 0: "m1", 1: "m2" }),
      first.state,
      "m2",
      1,
    );
    expect(second.state.suspicion).toBe(15);
    expect(second.timeBonus).toBe(15);
    expect(second.state.timerMultiplier).toBe(0.85);

    const third = resolveDominoPlacement(
      marine,
      makeSlots(marine.id, { 0: "m1", 1: "m2", 2: "m3" }),
      second.state,
      "m3",
      2,
    );
    expect(third.state.suspicion).toBe(0);
    expect(third.state.blindspot).toBe(true);
    expect(third.state.blindspotHintId).not.toBeNull();
  });

  it("raises suspicion by 10 when a normal card is placed in an isolated slot", () => {
    const marine = CASES[0];
    if (!marine) throw new Error("Missing Marine Drive case");
    const result = resolveDominoPlacement(
      marine,
      makeSlots(marine.id, { 0: "m1" }),
      createInitialDominoState(marine.evidence),
      "m1",
      0,
    );
    expect(result.state.suspicion).toBe(30);
    expect(result.state.timerMultiplier).toBe(1);
  });

  it("sets 1.5× for scrutinized evidence and spikes any move made above 50 suspicion", () => {
    const marine = CASES[0];
    if (!marine) throw new Error("Missing Marine Drive case");
    const initialState = createInitialDominoState(marine.evidence);
    const scrutinized = {
      ...initialState,
      cardStatus: { ...initialState.cardStatus, m1: "scrutinized" as const },
    };
    const first = resolveDominoPlacement(marine, makeSlots(marine.id, { 0: "m1" }), scrutinized, "m1", 0);
    expect(first.state.suspicion).toBe(45);
    expect(first.state.timerMultiplier).toBe(1.5);

    const alreadyHigh = { ...initialState, suspicion: 55 };
    const second = resolveDominoPlacement(
      marine,
      makeSlots(marine.id, { 0: "m1", 3: "m4" }),
      alreadyHigh,
      "m4",
      3,
    );
    expect(second.state.suspicion).toBe(80);
    expect(second.state.timerMultiplier).toBe(2);
  });

  it("scrutinizes remaining witnesses and receipts when suspicion crosses 50", () => {
    const marine = CASES[0];
    if (!marine) throw new Error("Missing Marine Drive case");
    const initial = { ...createInitialDominoState(marine.evidence), suspicion: 40 };
    const result = resolveDominoPlacement(
      marine,
      makeSlots(marine.id, { 0: "m1" }),
      initial,
      "m1",
      0,
    );
    expect(result.state.suspicion).toBe(50);
    expect(result.state.cardStatus["m8"]).toBe("scrutinized");
    expect(result.state.cardStatus["m2"]).toBe("scrutinized");
  });

  it("locks the earliest placed slot and seizes one card at 75% suspicion", () => {
    const marine = CASES[0];
    if (!marine) throw new Error("Missing Marine Drive case");
    const initialState = createInitialDominoState(marine.evidence);
    const initial = {
      ...initialState,
      suspicion: 60,
      cardStatus: { ...initialState.cardStatus, m1: "scrutinized" as const },
    };
    const result = resolveDominoPlacement(
      marine,
      makeSlots(marine.id, { 0: "m1" }),
      initial,
      "m1",
      0,
    );
    const seized = Object.values(result.state.cardStatus).filter((status) => status === "seized");
    expect(result.state.suspicion).toBe(85);
    expect(result.state.timerMultiplier).toBe(2);
    expect(result.state.lockedSlots).toEqual([0]);
    expect(seized).toHaveLength(1);
  });

  it("prevents moving evidence from or into a locked block and prevents placing seized cards", () => {
    const marine = CASES[0];
    if (!marine) throw new Error("Missing Marine Drive case");
    const state = { ...createInitialDominoState(marine.evidence), lockedSlots: [1] };
    expect(canMoveEvidence(state, 1, null, "normal")).toBe(false);
    expect(canMoveEvidence(state, 0, 1, "normal")).toBe(false);
    expect(canMoveEvidence(state, 0, 2, "normal")).toBe(true);
    expect(canMoveEvidence(state, null, 2, "seized")).toBe(false);
  });

  it("rejects scrutinized evidence unless a digital or CCTV card is adjacent", () => {
    const marine = CASES[0];
    if (!marine) throw new Error("Missing Marine Drive case");
    const modifiers = { cardStatus: { m2: "scrutinized" as const } };
    expect(validateAlibi(marine, marine.solution, modifiers).flaw?.type).toBe("scrutinized");

    const supported = structuredClone(marine);
    const hotelRecord = supported.evidence.find((card) => card.id === "m3");
    if (!hotelRecord) throw new Error("Missing supporting record");
    hotelRecord.category = "digital";
    expect(validateAlibi(supported, supported.solution, modifiers).ok).toBe(true);
  });

  it("reduces travel requirements by 25% around the Crime Window during Alibi Momentum", () => {
    const marine = CASES[0];
    if (!marine) throw new Error("Missing Marine Drive case");
    expect(requiredTravelMinutes(marine, "pune", "mumbai", 2)).toBe(180);
    expect(requiredTravelMinutes(marine, "pune", "mumbai", 2, true)).toBe(135);
    expect(requiredTravelMinutes(marine, "pune", "mumbai", 1, true)).toBe(180);
  });
});