import { motion } from "framer-motion";
import { Volume2, VolumeX } from "lucide-react";

import { CASES } from "@/game/cases";
import { CASE_COVER } from "@/game/images";
import { cn } from "@/lib/utils";
import logo from "@/assets/out-of-custody-logo.png";

interface Props {
  best: Record<string, number>;
  onPick: (id: string) => void;
  muted: boolean;
  onToggleMute: () => void;
}

const DIFF_STYLE = {
  Rookie: "text-ice",
  Seasoned: "text-gold",
  Mastermind: "text-danger",
} as const;

export function TitleScreen({ best, onPick, muted, onToggleMute }: Props) {
  return (
    <div className="relative flex min-h-screen flex-col items-center px-4 pb-12 pt-14 sm:pt-20">
      <button
        onClick={onToggleMute}
        className="absolute right-5 top-5 text-muted-foreground hover:text-foreground"
        aria-label={muted ? "Turn sound on" : "Turn sound off"}
      >
        {muted ? <VolumeX className="size-5" /> : <Volume2 className="size-5" />}
      </button>

      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        className="flex items-center gap-3 text-[11px] uppercase tracking-[0.4em] text-muted-foreground"
      >
        <span className="h-px w-12 bg-gradient-to-l from-gold to-transparent" />
        A reverse-detective puzzle
        <span className="h-px w-12 bg-gradient-to-r from-gold to-transparent" />
      </motion.div>

      <motion.div
        initial={{ opacity: 0, scale: 1.04, filter: "blur(8px)" }}
        animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
        transition={{ duration: 0.8, delay: 0.15 }}
        className="mt-4"
      >
        <h1 className="sr-only">Out of Custody</h1>
        <div className="overflow-hidden rounded-[28px] bg-[#141416] shadow-[0_24px_50px_-15px_rgba(0,0,0,0.85)]">
          <img
            src={logo}
            alt="Out of Custody"
            className="block aspect-square w-full max-w-[270px] object-cover"
            width={820}
            height={818}
          />
        </div>
      </motion.div>

      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.8 }}
        className="mt-6 max-w-xl text-center text-base leading-relaxed text-muted-foreground"
      >
        You're the suspect. The police have 48 hours of your life to pick apart. Build an alibi so
        tight the inspector can't find a single crack, before the interrogation starts.
      </motion.p>

      <div className="mt-12 grid w-full max-w-5xl gap-5 md:grid-cols-3">
        {CASES.map((c, i) => (
          <motion.button
            key={c.id}
            onClick={() => onPick(c.id)}
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1 + i * 0.12 }}
            whileHover={{ y: -4 }}
            className="group panel flex flex-col text-left transition-[border-color,box-shadow] hover:box-glow-gold focus-visible:box-glow-gold focus-visible:outline-none"
          >
            <div className="relative h-40 overflow-hidden">
              <img
                src={CASE_COVER[c.id]}
                alt=""
                className="size-full object-cover opacity-80 transition-transform duration-700 group-hover:scale-105"
                width={1024}
                height={640}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-card via-card/30 to-transparent" />
              <div className="absolute left-4 top-3 text-[11px] uppercase tracking-[0.3em] text-foreground/80">
                Case {c.number}
              </div>
            </div>
            <div className="flex flex-1 flex-col p-5 pt-3">
              <div
                className={cn("text-[11px] uppercase tracking-[0.25em]", DIFF_STYLE[c.difficulty])}
              >
                {c.difficulty} · {c.slots} blocks
              </div>
              <div className="mt-1 font-display text-xl uppercase leading-tight tracking-wide">
                {c.title}
              </div>
              <p className="mb-4 mt-2 text-sm leading-relaxed text-muted-foreground">{c.summary}</p>
              <div className="mt-auto flex items-center justify-between border-t border-border pt-3 text-xs">
                <span className="text-muted-foreground">
                  {best[c.id] !== undefined ? (
                    <>
                      Best <span className="font-mono text-gold">{best[c.id]}</span>
                    </>
                  ) : (
                    "Unsolved"
                  )}
                </span>
                <span className="font-display uppercase tracking-[0.2em] text-gold transition-transform group-hover:translate-x-1">
                  Open file →
                </span>
              </div>
            </div>
          </motion.button>
        ))}
      </div>

      <motion.ol
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.5 }}
        className="mt-12 grid w-full max-w-5xl gap-4 text-sm text-muted-foreground sm:grid-cols-3"
      >
        {[
          ["Read the file", "Know the crime, the place and the minute it happened."],
          [
            "File your evidence",
            "Drag cards into the 48-hour timeline. Every block must be filled, in order.",
          ],
          [
            "Survive the inspector",
            "Impossible journeys, open windows and lies that cancel out will get you arrested.",
          ],
        ].map(([t, d], i) => (
          <li key={t} className="flex gap-3">
            <span className="font-display text-2xl text-gold">{i + 1}</span>
            <span>
              <span className="block font-display uppercase tracking-wider text-foreground">
                {t}
              </span>
              {d}
            </span>
          </li>
        ))}
      </motion.ol>
    </div>
  );
}
