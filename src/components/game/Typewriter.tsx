import { useEffect, useRef, useState } from "react";

import { sfx } from "@/game/sound";

interface Props {
  text: string;
  speed?: number;
  skip?: boolean;
  onDone?: () => void;
  className?: string;
}

export function Typewriter({ text, speed = 16, skip = false, onDone, className }: Props) {
  const [n, setN] = useState(0);
  const done = useRef(false);
  const cb = useRef(onDone);
  cb.current = onDone;

  useEffect(() => {
    setN(0);
    done.current = false;
  }, [text]);

  useEffect(() => {
    if (skip) {
      setN(text.length);
      return;
    }
    if (n >= text.length) return;
    const id = window.setTimeout(() => {
      setN((v) => v + 1);
      if (n % 3 === 0) sfx.type();
    }, speed);
    return () => window.clearTimeout(id);
  }, [n, text, speed, skip]);

  useEffect(() => {
    if (n >= text.length && !done.current) {
      done.current = true;
      cb.current?.();
    }
  }, [n, text]);

  return (
    <span className={className}>
      {text.slice(0, n)}
      {n < text.length && (
        <span className="ml-0.5 inline-block h-[1em] w-[2px] translate-y-[2px] animate-pulse bg-gold" />
      )}
    </span>
  );
}
