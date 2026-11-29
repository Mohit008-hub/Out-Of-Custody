import atm from "@/assets/ev-atm.jpg";
import cctv from "@/assets/ev-cctv.jpg";
import digital from "@/assets/ev-digital.jpg";
import event from "@/assets/ev-event.jpg";
import hotel from "@/assets/ev-hotel.jpg";
import receipt from "@/assets/ev-receipt.jpg";
import ticket from "@/assets/ev-ticket.jpg";
import toll from "@/assets/ev-toll.jpg";
import witness from "@/assets/ev-witness.jpg";
import diamond from "@/assets/case-diamond.jpg";
import villa from "@/assets/case-villa.jpg";
import vault from "@/assets/case-vault.jpg";
import type { Category } from "./types";

export const CATEGORY_IMAGE: Record<Category, string> = {
  atm: atm,
  cctv: cctv,
  digital: digital,
  event: event,
  hotel: hotel,
  receipt: receipt,
  ticket: ticket,
  toll: toll,
  witness: witness,
};

export const CATEGORY_LABEL: Record<Category, string> = {
  atm: "Bank Record",
  cctv: "Camera Log",
  digital: "Digital Trail",
  event: "Event Pass",
  hotel: "Hotel Record",
  receipt: "Receipt",
  ticket: "Travel",
  toll: "Toll Record",
  witness: "Witness",
};

export const CASE_COVER: Record<string, string> = {
  "marine-drive": diamond,
  "lonavala-fire": villa,
  "goa-express": vault,
};
