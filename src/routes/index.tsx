import { createFileRoute } from "@tanstack/react-router";

import { Game } from "@/components/game/Game";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Out of Custody — Build the Alibi, Beat the Interrogation" },
      {
        name: "description",
        content:
          "Play a reverse-detective mystery. Arrange evidence, trigger the Domino Protocol, and build an airtight 48-hour alibi before interrogation.",
      },
      { property: "og:title", content: "Out of Custody — a reverse-detective mystery" },
      {
        property: "og:description",
        content: "You're the suspect. Build a flawless 48-hour alibi before the inspector finds the crack.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Game,
});
