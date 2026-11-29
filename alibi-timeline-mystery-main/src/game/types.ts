export type CityId = "mumbai" | "pune" | "lonavala" | "panjim" | "madgaon";

export type Category =
  "receipt" | "ticket" | "atm" | "cctv" | "digital" | "witness" | "hotel" | "toll" | "event";

export interface Evidence {
  id: string;
  title: string;
  category: Category;
  city: CityId;
  /** Minutes since Friday 00:00. */
  time: number;
  /** Optional end of a time range (minutes since Friday 00:00). */
  end?: number;
  /** Short line under the title. */
  note: string;
  /** Longer description shown in the detail panel. */
  detail: string;
  /** Facts this card establishes (e.g. "phone-at-shop"). */
  tags?: string[];
  /** Facts that would contradict this card if another placed card carries them. */
  blocksTags?: string[];
  /** Reason this evidence is too weak to stand up. */
  weak?: string;
  /** Reason this evidence helps the prosecution. */
  incriminating?: string;
}

export interface CaseFile {
  id: string;
  number: string;
  title: string;
  difficulty: "Rookie" | "Seasoned" | "Mastermind";
  summary: string;
  briefing: string[];
  crime: {
    what: string;
    place: string;
    city: CityId;
    /** Minutes since Friday 00:00. */
    time: number;
  };
  /** Start of the first timeline block, minutes since Friday 00:00. */
  windowStart: number;
  slotHours: number;
  slots: number;
  evidence: Evidence[];
  /** One known valid arrangement, used by tests. */
  solution: string[];
}

export type FlawType =
  | "empty"
  | "order"
  | "mismatch"
  | "weak"
  | "incriminating"
  | "conflict"
  | "travel"
  | "scene"
  | "window";

export interface Flaw {
  type: FlawType;
  slot: number;
  cardId: string | null;
  message: string;
}

export interface Verdict {
  ok: boolean;
  /** Inspector line for each slot checked before (and including) the flaw. */
  lines: string[];
  flaw: Flaw | null;
}
