import { createFileRoute } from "@tanstack/react-router";

import { Game } from "@/components/game/Game";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Out of Custody — Build the Alibi, Beat the Interrogation" },
      {
        name: "description",
        content:
          "Play Out of Custody: drag evidence into a 48-hour timeline and build an alibi with no contradictions before the 5-minute interrogation clock runs out.",
      },
      { property: "og:title", content: "Out of Custody — a reverse-detective puzzle" },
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
