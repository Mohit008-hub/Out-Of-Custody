import { describe, expect, it } from "vitest";

import { CASES, getCase } from "@/game/cases";
import { travelMinutes } from "@/game/cities";
import { rankFor, scoreFor, validateAlibi } from "@/game/validate";

function requireCase(id: string) {
  const caseFile = getCase(id);
  if (!caseFile) throw new Error(`Missing test case ${id}`);
  return caseFile;
}

const c1 = requireCase("marine-drive");
const c2 = requireCase("lonavala-fire");
const c3 = requireCase("goa-express");

function swap(sol: string[], slot: number, id: string) {
  const s = [...sol];
  if (s[slot] === undefined) throw new Error(`Missing timeline slot ${slot}`);
  s[slot] = id;
  return s;
}

describe("Out of Custody rules", () => {
  it("accepts every case's reference solution", () => {
    for (const c of CASES) expect(validateAlibi(c, c.solution).ok).toBe(true);
  });

  it("accepts the alternate Goa solution with the gallery log", () => {
    expect(validateAlibi(c3, swap(c3.solution, 5, "g13")).ok).toBe(true);
  });

  it("arrests when a block is left empty", () => {
    const v = validateAlibi(c1, swap(c1.solution, 2, null as unknown as string));
    expect(v.flaw?.type).toBe("empty");
    expect(v.flaw?.slot).toBe(2);
  });

  it("arrests when cards are out of chronological order", () => {
    const s = [...c1.solution];
    const first = s[0];
    const second = s[1];
    if (!first || !second) throw new Error("Missing timeline cards to swap");
    s[0] = second;
    s[1] = first;
    expect(validateAlibi(c1, s).flaw?.type).toBe("order");
  });

  it("catches a restaurant in one city then another city too soon after (impossible travel)", () => {
    expect(validateAlibi(c1, swap(c1.solution, 3, "m9")).flaw?.type).toBe("travel");
    expect(validateAlibi(c2, swap(c2.solution, 5, "l12")).flaw?.type).toBe("scene");
  });

  it("rejects hearsay and cash receipts as weak", () => {
    expect(validateAlibi(c1, swap(c1.solution, 3, "m8")).flaw?.type).toBe("weak");
    expect(validateAlibi(c2, swap(c2.solution, 4, "l11")).flaw?.type).toBe("weak");
  });

  it("catches cards that contradict each other", () => {
    expect(validateAlibi(c2, swap(c2.solution, 7, "l10")).flaw?.type).toBe("conflict");
    expect(validateAlibi(c3, swap(c3.solution, 5, "g9")).flaw?.type).toBe("conflict");
  });

  it("catches a gap long enough to reach the crime scene", () => {
    const v = validateAlibi(c2, swap(c2.solution, 6, "l9"));
    expect(v.flaw?.type).toBe("window");
    expect(v.flaw?.slot).toBe(7);
  });

  it("flags evidence that places the suspect at the scene or helps the prosecution", () => {
    expect(validateAlibi(c3, swap(c3.solution, 3, "g11")).flaw?.type).toBe("scene");
    expect(validateAlibi(c3, swap(c3.solution, 3, "g10")).flaw?.type).toBe("incriminating");
    expect(validateAlibi(c3, swap(c3.solution, 1, "g15")).flaw?.type).toBe("incriminating");
  });

  it("uses symmetric road times", () => {
    expect(travelMinutes("mumbai", "lonavala")).toBe(120);
    expect(travelMinutes("lonavala", "mumbai")).toBe(120);
  });

  it("scores 1000 + 5 per second left − 150 per lawyer call", () => {
    expect(scoreFor(300, 0)).toBe(2500);
    expect(scoreFor(100, 2)).toBe(1200);
    expect(rankFor(2200)).toBe("Untouchable");
    expect(rankFor(1399)).toBe("Barely Walked");
  });

  it("every case has at least one solution and only a few", () => {
    for (const c of CASES) {
      const ids = c.evidence.map((e) => e.id);
      let count = 0;
      const pick = (slot: number, used: Set<string>, acc: string[]) => {
        if (slot === c.slots) {
          if (validateAlibi(c, acc).ok) count++;
          return;
        }
        for (const id of ids) {
          if (used.has(id)) continue;
          const e = c.evidence.find((x) => x.id === id);
          if (!e) continue;
          const start = c.windowStart + slot * c.slotHours * 60;
          if (e.time < start || e.time >= start + c.slotHours * 60) continue;
          used.add(id);
          acc.push(id);
          pick(slot + 1, used, acc);
          acc.pop();
          used.delete(id);
        }
      };
      pick(0, new Set(), []);
      expect(count).toBeGreaterThanOrEqual(1);
      expect(count).toBeLessThanOrEqual(2);
    }
  });
});
