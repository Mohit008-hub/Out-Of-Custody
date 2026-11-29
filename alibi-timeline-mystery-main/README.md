# Out of Custody

A 2D, browser-based reverse-detective logic puzzle. You are the suspect. Build a flawless 48-hour alibi out of evidence cards before the 5:00 **"Interrogation In:"** clock runs out, then survive Inspector Gaitonde's block-by-block interrogation.

Built for **Out Of Bounds** (Code Variant × Unstop).

## Objective
Fill every time block from Friday 8 AM to Sunday 8 AM with evidence that:
- sits in the block its timestamp falls in, in chronological order;
- never requires an impossible road trip between cities (no flights on record);
- doesn't contradict another card (e.g. a FASTag toll from a car that was in the garage);
- isn't weak (hearsay, cash, friends) or incriminating;
- doesn't put you near the crime scene, and leaves no gap long enough to get there and back.

Win: **Alibi Accepted – Suspect Released**. Any flaw, or the timer hitting zero: **Contradiction Found – Arrested**.

## Controls
- **Drag** an evidence card onto a timeline block (desktop and touch).
- **Click / tap** a card to examine it, then tap a block to file it (tap-to-place fallback).
- Drag a filed card back to the Evidence Bank, onto another block to swap, or press ✕ to remove it.
- **Call your lawyer**: up to 2 hints, each costs 30 seconds.
- **Submit Alibi** starts the interrogation. A synthesised cinematic score starts with your first click and tightens as the clock runs down; the speaker icon mutes music and effects.

## Cases
1. **The Marine Drive Diamond** (Rookie, 6 × 8-hour blocks)
2. **The Lonavala Villa Fire** (Seasoned, 8 × 6-hour blocks)
3. **The Goa Express Heist** (Mastermind, 8 × 6-hour blocks)

Score = 1000 + 5 × seconds left − 150 × lawyer calls. Best scores are saved in the browser.

## Tech
React 19, TanStack Start, TypeScript, Tailwind CSS v4, Framer Motion (drag-and-drop and animation), Web Audio API (a synthesised cinematic score plus sound effects — no audio files). No physics engine. Game rules live in `src/game/` as pure functions (`validate.ts`, `cases.ts`, `cities.ts`) and are covered by tests in `src/test/custody-rules.test.ts` (`bun run test`).

## Run locally
```sh
bun install
bun run dev
```

## Known limitations
- Three hand-authored cases; no level editor yet.
- Best scores are stored per browser only.
- On very short screens (under ~760 px tall) the desktop board scrolls.

## AI & asset disclosure
- Code was written with significant help from an AI assistant (Lovable).
- All images (evidence photos, case covers, background, inspector portrait) were AI-generated for this project.
- Fonts: Cinzel, Figtree and JetBrains Mono from Google Fonts (Open Font License). Icons: Lucide (ISC).
- All audio (the background score and every sound effect) is synthesised in code with the Web Audio API; no audio files, samples or AI-generated audio are used.

## Team
- Team name: _add here_
- Members: _add here_
