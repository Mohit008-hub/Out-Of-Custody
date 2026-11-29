# Out of Custody

A browser-based reverse-detective puzzle. You are the suspect: assemble a defensible 48-hour alibi from evidence before Inspector Gaitonde's five-minute clock expires.

## Objective

Fill each timeline block with evidence that fits its timestamp, keeps travel realistic, avoids contradictions, and does not place you at the crime scene. Submit the alibi and survive the block-by-block interrogation.

## Path A — The Domino Protocol

Every placement triggers three linked effects:

1. **Evidence Web ripple:** shared cities and explicit evidence links can corroborate bank cards. Tight city jumps and an uncovered Crime Window scrutinize or compromise linked clues.
2. **Suspicion and clock:** corroborated cards reduce suspicion by 15 points, add 15 seconds, and slow the clock to 0.85×. An isolated normal card adds 10 points. Scrutinized/compromised evidence, or any move above 50 suspicion, adds 25 points and accelerates the clock to 1.5× or 2×.
3. **Board mutation:** crossing 50 scrutinizes unplaced witness and receipt cards. Crossing 75 locks the earliest filed block and seizes one bank card. Dropping below 15 opens the Inspector Blindspot, hints at a trap card, and reduces travel requirements around the Crime Window by 25%.

Scrutinized evidence must sit beside a digital or CCTV record to survive interrogation. The board keeps a three-step chain log and animates the affected evidence links.

## Controls

- Drag an evidence card to a timeline block, or select it and tap a block.
- Return an unlocked card to the bank, or swap it into another block.
- Ask your lawyer for up to two hints; each costs 30 seconds.
- Submit the timeline to begin interrogation. The speaker control mutes synthesized music and effects.

## Cases

1. **The Marine Drive Diamond** — Rookie, six 8-hour blocks.
2. **The Lonavala Villa Fire** — Seasoned, eight 6-hour blocks.
3. **The Goa Express Heist** — Mastermind, eight 6-hour blocks.

Best scores are saved in the current browser.

## Development

```sh
bun install
bun run dev
bun run test
```

## Technology

TanStack Start, React, TypeScript, Tailwind CSS, Framer Motion, and the Web Audio API. Puzzle rules are plain game logic in `src/game/` and are covered by tests.

## Known limitations

- Three hand-authored cases are available in the game screen; the case-generation scaffold is not exposed as a player feature.
- Best scores are stored per browser.
- Short desktop viewports may scroll vertically.

## AI and asset disclosure

- Lovable AI assisted with code implementation, mechanics, and testing.
- Evidence photos, case covers, the evidence-room background, and inspector portrait are AI-generated project assets.
- The supplied Out of Custody logo was generated with Gemini and provided for this build.
- Music and sound effects are synthesized in code; no audio recordings are used.
- Lucide icons and the listed open-source packages retain their respective licenses.

## Team

- **Team Name:** LEGACY.DVLP
- **Participant:** Mohit Kalal
