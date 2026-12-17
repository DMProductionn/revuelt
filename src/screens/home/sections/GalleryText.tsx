"use client";

import { motion, useReducedMotion } from "framer-motion";
import Link from "next/link";

const MotionLink = motion.create(Link);

export function GalleryText() {
  const reducedMotion = useReducedMotion();
  const reveal = (delay: number) => ({
    initial: { opacity: 0, y: 24 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, amount: 0.3 as const },
    transition: {
      duration: 0.65,
      delay: reducedMotion ? 0 : delay,
      ease: [0.22, 1, 0.36, 1] as const,
    },
  });

  return (
    <div className="ml-[58.33vw] w-[37vw] portrait:ml-0 portrait:w-full portrait:px-gutter-sm portrait:py-[4svh] motion-reduce:**:transform-none! motion-reduce:**:opacity-100!">
      <motion.h2
        {...reveal(0)}
        className="max-w-[4.77em] text-display leading-[0.9] portrait:max-w-none portrait:text-[min(13.5vw,8svh,76px)] short-landscape:text-display-short"
      >
        Start with
        <br />
        the good part
      </motion.h2>
      <div className="mt-[min(3vw,5svh)] grid gap-[0.83vw] text-[clamp(13px,1.111vw,20px)] font-semibold tracking-[-0.015em] portrait:mt-[3svh] portrait:gap-[1.2svh] short-landscape:mt-[3svh] short-landscape:text-[12px]">
        <motion.p
          {...reveal(0.12)}
          className="w-[19.3vw] portrait:w-[min(54vw,260px)]"
        >
          A paper plane, a chrome sphere and a stack of records.
        </motion.p>
        <motion.p
          {...reveal(0.24)}
          className="ml-[15.416vw] w-[17.85vw] portrait:ml-[27vw] portrait:w-[min(54vw,260px)]"
        >
          Nine studies in print and motion.
        </motion.p>
      </div>
      <MotionLink
        {...reveal(0.32)}
        href="/#posters"
        className="mt-[min(3.47vw,6svh)] inline-flex items-center gap-[0.75em] rounded-full bg-ink px-[1.5em] py-[0.8em] text-[clamp(13px,1.04vw,18px)] text-white hover:bg-ink-hover portrait:mt-[3svh] short-landscape:mt-[3svh]"
      >
        Back to top <span>↑</span>
      </MotionLink>
    </div>
  );
}
