import type { CityId } from "./types";

export const CITY_NAMES: Record<CityId, string> = {
  mumbai: "Mumbai",
  pune: "Pune",
  lonavala: "Lonavala",
  panjim: "Panjim",
  madgaon: "Madgaon",
};

/** Fastest road time in minutes. No flights are on record for the suspect. */
const ROAD: Record<string, number> = {
  "lonavala|mumbai": 120,
  "mumbai|pune": 180,
  "lonavala|pune": 75,
  "mumbai|panjim": 590,
  "madgaon|mumbai": 620,
  "panjim|pune": 540,
  "madgaon|pune": 560,
  "lonavala|panjim": 570,
  "lonavala|madgaon": 590,
  "madgaon|panjim": 50,
};

export function travelMinutes(a: CityId, b: CityId): number {
  if (a === b) return 0;
  const key = [a, b].sort().join("|");
  const v = ROAD[key];
  if (v === undefined) throw new Error(`No road time for ${key}`);
  return v;
}

export const ALL_CITIES: CityId[] = ["mumbai", "pune", "lonavala", "panjim", "madgaon"];
