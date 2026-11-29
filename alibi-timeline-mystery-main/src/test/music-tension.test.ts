import { describe, expect, it } from "vitest";

import { clamp01, tensionFor } from "@/game/music";

describe("score tension", () => {
  it("stays calm until the last minute", () => {
    expect(tensionFor(300)).toBe(0);
    expect(tensionFor(61)).toBe(0);
    expect(tensionFor(60)).toBe(0);
  });

  it("ramps to full pressure as the clock runs out", () => {
    expect(tensionFor(30)).toBeCloseTo(0.5);
    expect(tensionFor(1)).toBeCloseTo(59 / 60);
    expect(tensionFor(0)).toBe(1);
  });

  it("never leaves 0..1, even for junk input", () => {
    expect(tensionFor(-20)).toBe(1);
    expect(tensionFor(Number.NaN)).toBe(1);
    expect(clamp01(-3)).toBe(0);
    expect(clamp01(7)).toBe(1);
  });
});
