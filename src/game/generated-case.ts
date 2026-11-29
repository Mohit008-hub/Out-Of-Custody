import { z } from "zod";

import { CASES } from "./cases";
import type { CaseFile } from "./types";
import { blockStart, validateAlibi } from "./validate";

export const difficultySchema = z.enum(["Rookie", "Seasoned", "Mastermind"]);
export const caseRequestSchema = z.object({
  theme: z.string().trim().min(3).max(180),
  difficulty: difficultySchema,
});

export const narrativeSchema = z.object({
  title: z.string().trim().min(3).max(80),
  summary: z.string().trim().min(10).max(240),
  briefing: z.array(z.string().trim().min(10).max(450)).length(3),
  crimeWhat: z.string().trim().min(3).max(60),
  crimePlace: z.string().trim().min(3).max(80),
  evidence: z.array(z.object({
    id: z.string(),
    title: z.string().trim().min(3).max(60),
    note: z.string().trim().min(3).max(80),
    detail: z.string().trim().min(15).max(550),
    weak: z.string().min(10).max(240).nullable(),
    incriminating: z.string().min(10).max(240).nullable(),
  })).min(9).max(20),
});
export type CaseRequest = z.infer<typeof caseRequestSchema>;

/** Mechanical scaffolds keep model-written stories inside the tested road/time rules. */
export function createCaseScaffold(difficulty: CaseFile["difficulty"], shift = 0): CaseFile {
  if (!Number.isInteger(shift) || Math.abs(shift) > 10) throw new Error("Invalid time variation");
  const template = CASES.find((c) => c.difficulty === difficulty);
  if (!template) throw new Error("Unknown difficulty");
  const c: CaseFile = structuredClone(template);
  c.crime.time += shift;
  c.evidence = c.evidence.map((e) => ({
    ...e, time: e.time + shift, ...(e.end === undefined ? {} : { end: e.end + shift }),
  }));
  // Even Rookie cases contain a genuine pair of mutually exclusive facts.
  if (difficulty === "Rookie") {
    const anchor = c.evidence.find((e) => e.id === "m4");
    if (!anchor) throw new Error("Missing anchor");
    anchor.tags = ["card-in-person"];
    c.evidence.push({
      id: "m10", title: "Bank Card Custody Log", category: "digital", city: "pune",
      time: blockStart(c, 4) + 90 + shift,
      note: "Card held at bank until Sunday",
      detail: "Bank security recorded your debit card in their sealed safe from Saturday 9 AM until Sunday. It could not have been used at an ATM during that period.",
      blocksTags: ["card-in-person"],
    });
  }
  return c;
}

export function assembleGeneratedCase(scaffold: CaseFile, raw: unknown, id: string): CaseFile {
  const story = narrativeSchema.parse(raw);
  const byId = new Map(story.evidence.map((e) => [e.id, e]));
  if (byId.size !== scaffold.evidence.length || story.evidence.length !== scaffold.evidence.length) {
    throw new Error("Evidence IDs must match exactly");
  }
  const c: CaseFile = {
    ...scaffold, id, number: "AI", title: story.title, summary: story.summary,
    briefing: story.briefing,
    crime: { ...scaffold.crime, what: story.crimeWhat, place: story.crimePlace },
    evidence: scaffold.evidence.map((e) => {
      const text = byId.get(e.id);
      if (!text || Boolean(text.weak) !== Boolean(e.weak) || Boolean(text.incriminating) !== Boolean(e.incriminating)) {
        throw new Error("Evidence facts changed");
      }
      return {
        ...e, title: text.title, note: text.note, detail: text.detail,
        ...(text.weak === null ? {} : { weak: text.weak }),
        ...(text.incriminating === null ? {} : { incriminating: text.incriminating }),
      };
    }),
  };
  if (!validateAlibi(c, c.solution).ok) throw new Error("Unverified solution");
  const hasConflict = c.evidence.some((e) => e.blocksTags?.some((tag) =>
    c.evidence.some((other) => other.id !== e.id && other.tags?.includes(tag))));
  if (!hasConflict) throw new Error("Missing contradiction");
  return c;
}