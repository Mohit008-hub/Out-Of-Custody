import { t } from "./time";
import type { CaseFile } from "./types";

const FRI_8AM = t(0, 8);

export const CASES: CaseFile[] = [
  {
    id: "marine-drive",
    number: "01",
    title: "The Marine Drive Diamond",
    difficulty: "Rookie",
    summary:
      "A 40-carat diamond vanished from a sea-facing penthouse. Your fingerprints are on the display case.",
    briefing: [
      "The Noor-e-Samundar diamond was lifted from the Sea Breeze Penthouse on Marine Drive, Mumbai.",
      "The display alarm tripped at 2:30 AM on Saturday. Your prints were found on the glass from a party last month.",
      "You say you spent the whole weekend in Pune. Prove it, block by block, from Friday 8 AM to Sunday 8 AM.",
    ],
    crime: {
      what: "Diamond theft",
      place: "Sea Breeze Penthouse",
      city: "mumbai",
      time: t(1, 2, 30),
    },
    windowStart: FRI_8AM,
    slotHours: 8,
    slots: 6,
    evidence: [
      {
        id: "m1",
        title: "Deccan Queen Ticket",
        category: "ticket",
        city: "pune",
        time: t(0, 13, 30),
        note: "Arrived Pune Junction",
        detail:
          "Reserved chair-car ticket, CSMT to Pune. Conductor's punch and platform exit gate scan at Pune Junction, Friday 1:30 PM.",
      },
      {
        id: "m2",
        title: "Vaishali Dinner Bill",
        category: "receipt",
        city: "pune",
        time: t(0, 21, 40),
        end: t(0, 22, 30),
        note: "Card payment, FC Road",
        detail:
          "Two filter coffees, one masala dosa. Paid by your debit card at Vaishali, FC Road, Pune. Seated 9:40 PM, bill settled 10:30 PM.",
      },
      {
        id: "m3",
        title: "Hotel Bar Tab",
        category: "hotel",
        city: "pune",
        time: t(1, 0, 40),
        end: t(1, 3, 10),
        note: "Opened 12:40 AM, closed 3:10 AM",
        detail:
          "Hotel Sunshine, Koregaon Park. Bar tab charged to your room, opened 12:40 AM and closed 3:10 AM. The bartender's CCTV covers the counter.",
      },
      {
        id: "m4",
        title: "ATM Withdrawal",
        category: "atm",
        city: "pune",
        time: t(1, 10, 5),
        note: "₹4,000, camera on",
        detail:
          "HDFC ATM, Koregaon Park, Pune. ₹4,000 withdrawn Saturday 10:05 AM. The ATM camera shows your face clearly.",
      },
      {
        id: "m5",
        title: "PVR Movie Ticket",
        category: "event",
        city: "pune",
        time: t(1, 19, 30),
        end: t(1, 22, 15),
        note: "Seat F12, scanned at gate",
        detail:
          "PVR Phoenix Marketcity, Pune. 7:30 PM show, ticket QR scanned at the screen door. Show ended 10:15 PM.",
      },
      {
        id: "m6",
        title: "FASTag Toll Debit",
        category: "toll",
        city: "lonavala",
        time: t(2, 6, 10),
        note: "Khalapur plaza, heading home",
        detail:
          "Your car's FASTag was debited at the Khalapur toll plaza on the expressway, Sunday 6:10 AM, heading towards Mumbai.",
      },
      {
        id: "m7",
        title: "Uber Ride Receipt",
        category: "digital",
        city: "mumbai",
        time: t(0, 23, 50),
        note: "Drop-off: Colaba",
        detail:
          "Uber trip from Churchgate to Colaba, Mumbai. Drop-off Friday 11:50 PM. Paid from your account.",
      },
      {
        id: "m8",
        title: "Paan-Wala's Word",
        category: "witness",
        city: "pune",
        time: t(1, 11, 0),
        note: '"I saw him, I think"',
        detail:
          "A paan seller near the hotel says he 'probably' saw you around 11 AM on Saturday. He sees hundreds of faces a day.",
        weak: "A paan-wala who 'thinks' he saw you? I've heard better stories from my nephew.",
      },
      {
        id: "m9",
        title: "Goa ATM Slip",
        category: "atm",
        city: "panjim",
        time: t(1, 13, 15),
        note: "₹2,000, Panjim",
        detail: "SBI ATM slip from Panjim, Goa. ₹2,000 withdrawn on your card, Saturday 1:15 PM.",
      },
    ],
    solution: ["m1", "m2", "m3", "m4", "m5", "m6"],
  },
  {
    id: "lonavala-fire",
    number: "02",
    title: "The Lonavala Villa Fire",
    difficulty: "Seasoned",
    summary:
      "Your business rival's hill villa burned down. You were the last person he argued with.",
    briefing: [
      "Fire crews were called to Mehra Villa in Lonavala at 11:40 PM on Saturday. Petrol was found at three corners.",
      "Rajiv Mehra told the police you threatened him on Thursday. You say you never left Mumbai.",
      "Lonavala is only two hours away. Every unexplained gap gives you time to drive there and back.",
    ],
    crime: { what: "Arson", place: "Mehra Villa", city: "lonavala", time: t(1, 23, 40) },
    windowStart: FRI_8AM,
    slotHours: 6,
    slots: 8,
    evidence: [
      {
        id: "l1",
        title: "Office Badge-In",
        category: "digital",
        city: "mumbai",
        time: t(0, 9, 12),
        note: "Lower Parel tower",
        detail:
          "Access log from your office tower in Lower Parel, Mumbai. Badge-in Friday 9:12 AM, lobby camera matched.",
      },
      {
        id: "l2",
        title: "Office Badge-Out",
        category: "digital",
        city: "mumbai",
        time: t(0, 18, 45),
        note: "Last out of the floor",
        detail:
          "Same tower, badge-out Friday 6:45 PM. The security guard remembers you complaining about the rain.",
      },
      {
        id: "l3",
        title: "Swiggy Delivery",
        category: "digital",
        city: "mumbai",
        time: t(0, 22, 20),
        note: "Handed over at your door",
        detail:
          "Biryani delivered to your flat in Andheri West, Friday 10:20 PM. The rider's app photo shows you at the door.",
      },
      {
        id: "l4",
        title: "Society Gate Register",
        category: "witness",
        city: "mumbai",
        time: t(1, 6, 40),
        note: "Signed out for a jog",
        detail:
          "Your housing society's gate register, Saturday 6:40 AM, in your handwriting and countersigned by the watchman. Gate camera confirms it.",
      },
      {
        id: "l5",
        title: "Juhu Café Bill",
        category: "receipt",
        city: "mumbai",
        time: t(1, 11, 15),
        note: "Card payment, Juhu",
        detail: "Brunch at a café on Juhu Tara Road, Mumbai. Paid by card, Saturday 11:15 AM.",
      },
      {
        id: "l6",
        title: "Garage Job Card",
        category: "receipt",
        city: "mumbai",
        time: t(1, 15, 0),
        note: "Car in for service till Monday",
        detail:
          "Your car was dropped at the Andheri service centre Saturday 3:00 PM. Job card says it stays in the garage until Monday.",
        tags: ["car-in-garage"],
      },
      {
        id: "l7",
        title: "NSCI Dome Concert",
        category: "event",
        city: "mumbai",
        time: t(1, 21, 5),
        end: t(2, 0, 50),
        note: "Entry 9:05 PM, exit 12:50 AM",
        detail:
          "Wristband scans at NSCI Dome, Worli. Entry Saturday 9:05 PM, exit gate scan Sunday 12:50 AM. Thousands of photos from the crowd.",
      },
      {
        id: "l8",
        title: "Fitbit Morning Walk",
        category: "digital",
        city: "mumbai",
        time: t(2, 6, 30),
        note: "GPS loop, Juhu Beach",
        detail:
          "Your fitness band recorded a 5 km walk along Juhu Beach starting Sunday 6:30 AM, heart rate and GPS included.",
      },
      {
        id: "l9",
        title: "Bandra Dinner Bill",
        category: "receipt",
        city: "mumbai",
        time: t(1, 21, 30),
        end: t(1, 22, 15),
        note: "Bill closed 10:15 PM",
        detail:
          "Dinner at a Bandra restaurant, Saturday 9:30 PM. Bill closed at 10:15 PM. Nobody saw where you went next.",
      },
      {
        id: "l10",
        title: "FASTag at Khalapur",
        category: "toll",
        city: "lonavala",
        time: t(2, 4, 10),
        note: "Your car's tag, Sunday",
        detail:
          "Your car's FASTag was debited at Khalapur toll plaza, Sunday 4:10 AM, heading towards Mumbai.",
        blocksTags: ["car-in-garage"],
      },
      {
        id: "l11",
        title: "Pharmacy Cash Slip",
        category: "receipt",
        city: "mumbai",
        time: t(1, 12, 30),
        note: "Paid cash, no name",
        detail:
          "A pharmacy receipt from Bandra, Saturday 12:30 PM. Paid in cash. No name, no camera.",
        weak: "A cash receipt with no name on it. Anyone could have bought that and handed it to you.",
      },
      {
        id: "l12",
        title: "Sunset Point Selfie",
        category: "digital",
        city: "lonavala",
        time: t(1, 19, 50),
        note: "Geotagged, Lonavala",
        detail:
          "An Instagram story you posted from Tiger's Point, Lonavala, geotagged Saturday 7:50 PM.",
      },
    ],
    solution: ["l1", "l2", "l3", "l4", "l5", "l6", "l7", "l8"],
  },
  {
    id: "goa-express",
    number: "03",
    title: "The Goa Express Heist",
    difficulty: "Mastermind",
    summary: "A Madgaon bank vault was emptied before dawn. You were in Goa, just 50 minutes away.",
    briefing: [
      "The strongroom of Konkan Cooperative Bank, Madgaon, was cracked at 4:00 AM on Saturday. Forty lockers were emptied.",
      "You were in Goa that weekend, and you admit it. Panjim is only 50 minutes from the bank by road.",
      "Every gap longer than about two hours is enough for a quick drive to the bank and back. Leave him nothing.",
    ],
    crime: {
      what: "Vault robbery",
      place: "Konkan Cooperative Bank",
      city: "madgaon",
      time: t(1, 4, 0),
    },
    windowStart: FRI_8AM,
    slotHours: 6,
    slots: 8,
    evidence: [
      {
        id: "g1",
        title: "Konkan Kanya Ticket",
        category: "ticket",
        city: "panjim",
        time: t(0, 9, 20),
        note: "Arrived Karmali station",
        detail:
          "Overnight train from Mumbai. The ticket was checked by the TTE and you exited at Karmali (Panjim) on Friday 9:20 AM.",
      },
      {
        id: "g2",
        title: "Hotel Check-In",
        category: "hotel",
        city: "panjim",
        time: t(0, 14, 30),
        note: "ID scanned at reception",
        detail: "Hotel Mandovi, Panjim. Your Aadhaar was scanned at check-in, Friday 2:30 PM.",
      },
      {
        id: "g3",
        title: "Fontainhas Dinner",
        category: "receipt",
        city: "panjim",
        time: t(0, 21, 10),
        end: t(0, 22, 40),
        note: "9:10 to 10:40 PM",
        detail:
          "Dinner at a Portuguese-style restaurant in Fontainhas, Panjim. Seated 9:10 PM, card payment 10:40 PM.",
      },
      {
        id: "g4",
        title: "Casino Floor Log",
        category: "cctv",
        city: "panjim",
        time: t(1, 2, 10),
        end: t(1, 5, 20),
        note: "Entry 2:10 AM, chips out 5:20 AM",
        detail:
          "Offshore casino on the Mandovi, Panjim. Entry scan Saturday 2:10 AM, chips cashed 5:20 AM. Floor cameras show you at the same table all night.",
      },
      {
        id: "g5",
        title: "Phone Repair Slip",
        category: "receipt",
        city: "panjim",
        time: t(1, 10, 30),
        note: "Handset left until Sunday",
        detail:
          "You handed your phone to a repair shop in Panjim market, Saturday 10:30 AM. The slip says it stays with them until Sunday.",
        tags: ["phone-at-shop"],
      },
      {
        id: "g6",
        title: "Mandovi River Cruise",
        category: "event",
        city: "panjim",
        time: t(1, 18, 0),
        end: t(1, 19, 30),
        note: "6:00 to 7:30 PM",
        detail:
          "Sunset cruise ticket from the Panjim jetty. Boarding 6:00 PM, docked 7:30 PM. The crew photo has you in the front row.",
      },
      {
        id: "g7",
        title: "Live Music Bar",
        category: "receipt",
        city: "panjim",
        time: t(1, 23, 30),
        note: "Card payment, Panjim",
        detail:
          "Card payment at a live music bar in Panjim, Saturday 11:30 PM. The band's video shows you near the stage.",
      },
      {
        id: "g8",
        title: "Hotel Checkout",
        category: "hotel",
        city: "panjim",
        time: t(2, 7, 10),
        note: "Room key returned",
        detail: "Hotel Mandovi checkout, Sunday 7:10 AM. You signed the folio at the front desk.",
      },
      {
        id: "g9",
        title: "Phone GPS Ping",
        category: "digital",
        city: "panjim",
        time: t(1, 15, 40),
        note: "Your phone, Miramar Beach",
        detail: "Google Timeline shows your phone at Miramar Beach, Panjim, Saturday 3:40 PM.",
        blocksTags: ["phone-at-shop"],
      },
      {
        id: "g10",
        title: "Night Bus Ticket",
        category: "ticket",
        city: "panjim",
        time: t(1, 2, 45),
        note: "Panjim to Madgaon, 2:45 AM",
        detail: "A KTC bus ticket from Panjim to Madgaon, Saturday 2:45 AM, bought with your card.",
        incriminating:
          "A one-way bus to Madgaon at 2:45 in the morning, an hour before the vault opened? You've just drawn me a map.",
      },
      {
        id: "g11",
        title: "Madgaon Café Bill",
        category: "receipt",
        city: "madgaon",
        time: t(1, 7, 0),
        note: "Opposite the bank",
        detail: "Breakfast at a café on Station Road, Madgaon, Saturday 7:00 AM.",
      },
      {
        id: "g12",
        title: "Friend's Voice Note",
        category: "witness",
        city: "panjim",
        time: t(1, 3, 0),
        note: '"He was with me all night"',
        detail:
          "A voice note from your friend Rohan, sent Saturday 3:00 AM: 'Bro is with me, we're chilling.'",
        weak: "Your friend says you were with him. Of course he does. That's what friends are for.",
      },
      {
        id: "g13",
        title: "Art Gallery Visitor Log",
        category: "cctv",
        city: "panjim",
        time: t(1, 16, 20),
        note: "Signed in, CCTV still",
        detail:
          "Visitor book at a gallery near Panjim church, signed by you Saturday 4:20 PM. Entrance camera still attached.",
      },
      {
        id: "g14",
        title: "Gateway Geotag",
        category: "digital",
        city: "mumbai",
        time: t(1, 12, 30),
        note: "Story posted from Mumbai",
        detail: "An Instagram story geotagged at the Gateway of India, Mumbai, Saturday 12:30 PM.",
      },
      {
        id: "g15",
        title: "Madgaon Lodge Register",
        category: "hotel",
        city: "madgaon",
        time: t(0, 16, 30),
        note: "Two streets from the bank",
        detail:
          "Your name in the register of a lodge in Madgaon, two streets from the bank, Friday 4:30 PM. You stayed one hour.",
        incriminating:
          "An hour in a lodge two streets from the bank, the day before it was robbed. Scouting the place, were we?",
      },
    ],
    solution: ["g1", "g2", "g3", "g4", "g5", "g6", "g7", "g8"],
  },
];

export function getCase(id: string): CaseFile | undefined {
  return CASES.find((c) => c.id === id);
}
