# Out of Custody

A reverse-detective puzzle game where you're the suspect, not the cop.

Play it here: [out-of-custody-gktm.vercel.app](https://out-of-custody-gktm.vercel.app)

## What's the idea?

Most mystery games give you a magnifying glass and ask you to catch the killer. This one flips it around: the police already think it's you, and you have 48 hours of your weekend to account for before Inspector Gaitonde walks in.

You get a stack of receipts, CCTV logs, toll tickets, bank records, digital trails, and witness statements. Drag them onto the timeline in order so every hour is covered, your travel times between cities actually make sense, and none of your evidence contradicts itself.

## The Cases

* **Case 01 — The Marine Drive Diamond** *(Rookie · 6 blocks)*
  A 40-carat diamond disappeared from a sea-facing penthouse, and your prints are on the glass.
* **Case 02 — The Lonavala Villa Fire** *(Seasoned · 8 blocks)*
  Your rival's hill villa burned down right after the two of you had a very public argument.
* **Case 03 — The Goa Express Heist** *(Mastermind · 8 blocks)*
  A bank vault in Madgaon was cleared out before dawn while you were 50 minutes away in Goa.

## The Twist: The Domino Protocol

Cards don't sit on the board in isolation. Every move triggers a chain reaction across your unplaced evidence bank and the interrogation clock:

* **Corroborate a link, buy yourself time:** Matching cities or linked clues corroborate nearby cards, drop Inspector suspicion by 15%, add 15 seconds to the timer, and slow the clock to `0.85×`.
* **Force a bad jump, pay for it:** Tight city transfers, isolated crime-window placements, or impossible travel times put linked cards under scrutiny or compromise them outright—spiking suspicion by 25% and pushing the clock to `1.5×` or `2×` speed.
* **Escalation thresholds:** Push suspicion past **50%** and remaining witnesses and receipts fall under High Scrutiny (requiring an adjacent CCTV or digital record to hold up). Cross **75%** and the Inspector locks your earliest timeline block and seizes a card straight out of your Evidence Bank.
* **Inspector Blindspot:** Keep suspicion below **15%** to trigger Alibi Momentum—opening a blindspot that flags a trap card in your bank and shaves 25% off required travel times near the crime window.

## How it plays

* **Every block has to be filled in order:** Left to right, earliest timestamp to latest. No gaps.
* **Road times are strict:** Moving between Mumbai, Pune, Lonavala, Panjim, and Madgaon takes real driving time—and there are no flights on your record.
* **Live placement warnings:** Hovering or selecting a slot tells you right away if a card's timestamp is off, if a road jump is impossible, or if a card needs CCTV or digital backup.
* **Call your lawyer:** You get two hints per case, at the cost of 30 seconds each.

## Running it locally

Built with React 19, TypeScript, TanStack Router, Tailwind CSS, Framer Motion, and Web Audio for the procedural tension track.

```bash
git clone [https://github.com/Mohit008-hub/Out-Of-Custody.git](https://github.com/Mohit008-hub/Out-Of-Custody.git)
cd Out-Of-Custody
bun install
bun run dev
