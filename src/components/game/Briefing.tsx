import { motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";

import { CITY_NAMES } from "@/game/cities";
import { CASE_COVER } from "@/game/images";
import { stamp } from "@/game/time";
import type { CaseFile } from "@/game/types";

import { GameButton } from "./GameButton";

interface Props {
  c: CaseFile;
  onBegin: () => void;
  onBack: () => void;
}

export function Briefing({ c, onBegin, onBack }: Props) {
  return (
    <div className="relative mx-auto flex min-h-screen max-w-6xl flex-col justify-center px-4 py-12">
      <button
        onClick={onBack}
        className="mb-8 flex items-center gap-2 self-start text-xs uppercase tracking-[0.2em] text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> Case files
      </button>
      <div className="grid items-center gap-10 md:grid-cols-[1.1fr_1fr]">
        <motion.div
          initial={{ opacity: 0, rotate: -4, y: 20 }}
          animate={{ opacity: 1, rotate: -1.5, y: 0 }}
          transition={{ duration: 0.7 }}
          className="photo-frame"
        >
          <img
            src={CASE_COVER[c.id]}
            alt={c.crime.place}
            className="aspect-[16/10] w-full object-cover"
            width={1024}
            height={640}
          />
          <div className="mt-2 flex justify-between font-mono text-[11px] text-primary-foreground/80">
            <span>Exhibit A · {c.crime.place}</span>
            <span>{stamp(c.crime.time)}</span>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2, duration: 0.6 }}
        >
          <div className="text-[11px] uppercase tracking-[0.35em] text-danger">
            Confidential · Case {c.number}
          </div>
          <h1 className="mt-2 font-display text-4xl uppercase leading-tight tracking-wide">
            {c.title}
          </h1>
          <div className="gold-rule mt-4 w-28" />
          <dl className="mt-6 grid grid-cols-3 gap-4 text-sm">
            <div>
              <dt className="text-[10px] uppercase tracking-[0.25em] text-muted-foreground">
                Crime
              </dt>
              <dd className="mt-1 text-foreground">{c.crime.what}</dd>
            </div>
            <div>
              <dt className="text-[10px] uppercase tracking-[0.25em] text-muted-foreground">
                Where
              </dt>
              <dd className="mt-1 text-foreground">{CITY_NAMES[c.crime.city]}</dd>
            </div>
            <div>
              <dt className="text-[10px] uppercase tracking-[0.25em] text-muted-foreground">
                When
              </dt>
              <dd className="mt-1 font-mono text-gold">{stamp(c.crime.time)}</dd>
            </div>
          </dl>
          <div className="mt-6 space-y-3 text-sm leading-relaxed text-muted-foreground">
            {c.briefing.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
          <div className="panel mt-6 p-4 text-xs leading-relaxed text-muted-foreground">
            <span className="font-display uppercase tracking-[0.2em] text-gold">
              House rules ·{" "}
            </span>
            Fill all {c.slots} blocks of {c.slotHours} hours, Friday 8 AM to Sunday 8 AM. Each card
            must sit in the block its timestamp falls in. You travel by road only. Some evidence is
            weak, some contradicts other evidence, and some puts you at the scene. You have 5:00.
          </div>
          <GameButton size="lg" className="mt-8" onClick={onBegin}>
            Enter the evidence room
          </GameButton>
        </motion.div>
      </div>
    </div>
  );
}
