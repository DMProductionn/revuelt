"use client";

import { useEffect, useRef } from "react";
import styles from "./Posters.module.css";

export function PosterSection() {
  const section = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = section.current;
    if (!root || !CSS.supports("-webkit-touch-callout", "none")) return;
    const updateScreenHeight = () => {
      if (window.matchMedia("(pointer: coarse) and (orientation: portrait) and (display-mode: browser)").matches) {
        root.style.setProperty("--mobile-screen-height", `${window.screen.height}px`);
      } else {
        root.style.removeProperty("--mobile-screen-height");
      }
    };
    updateScreenHeight();
    window.addEventListener("resize", updateScreenHeight);
    return () => {
      window.removeEventListener("resize", updateScreenHeight);
      root.style.removeProperty("--mobile-screen-height");
    };
  }, []);

  useEffect(() => {
    const root = section.current!;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let active: AbortController | undefined;

    function start() {
      active?.abort();
      delete root.dataset.ready;
      root.toggleAttribute("data-static", reduced.matches);
      if (reduced.matches) return;

      const controller = new AbortController();
      active = controller;
      import("./hayato/playPosters")
        .then(({ playPosters }) => {
          if (!controller.signal.aborted) return playPosters(root, controller.signal);
        })
        .catch((error) => {
          if (controller.signal.aborted) return;
          controller.abort();
          root.toggleAttribute("data-static", true);
          console.warn("Poster animation unavailable", error);
        });
    }

    start();
    reduced.addEventListener("change", start);
    return () => {
      reduced.removeEventListener("change", start);
      active?.abort();
    };
  }, []);

  return (
    <section ref={section} id="posters" className={`${styles.section} ${styles.heroSection}`} lang="en">
      <canvas aria-hidden="true" />
      <div className={styles.fallback} aria-hidden="true">
        {["img_1488", "img_2759", "img_3653", "img_4275", "img_4512", "img_4553", "img_4621", "img_5465", "img_5959", "img_5960"].map((name) => (
          <span key={name} style={{ backgroundImage: `url(/gallery/${name}.webp)` }} />
        ))}
      </div>
      <div className={styles.hero}>
        <div className={styles.headline}>
          <h1>Ideas<br />start here.</h1>
          <p>We build it.<br />We make it happen.</p>
        </div>
        <p className={styles.heroDescription}>Revuelt Core is a creative technology studio building digital products through design, development and innovation.</p>
      </div>
    </section>
  );
}
