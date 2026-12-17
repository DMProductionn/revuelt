"use client";

import { motion, useReducedMotion } from "framer-motion";
import styles from "./Posters.module.css";

export function GalleryText() {
  const reducedMotion = useReducedMotion();
  const reveal = (delay: number) => ({
    initial: { opacity: 0, y: 24 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, amount: 0.3 as const },
    transition: { duration: 0.65, delay: reducedMotion ? 0 : delay, ease: [0.22, 1, 0.36, 1] as const },
  });

  return (
    <div className={styles.details}>
      <motion.h2 {...reveal(0)}>Start with<br />the good part</motion.h2>
      <div className={styles.description}>
        <motion.p {...reveal(0.12)}>A paper plane, a chrome sphere and a stack of records.</motion.p>
        <motion.p {...reveal(0.24)}>Nine studies in print and motion.</motion.p>
      </div>
      <motion.a {...reveal(0.32)} href="#posters">Back to top <span>↑</span></motion.a>
    </div>
  );
}
