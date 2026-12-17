"use client";

import { useEffect, useRef } from "react";
import { posters } from "./posters";
import styles from "./Posters.module.css";

export function PosterSection() {
  const section = useRef<HTMLElement>(null);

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
    <section
      ref={section}
      id="posters"
      className={`${styles.hero} group relative isolate min-h-screen overflow-hidden bg-paper supports-[height:100dvh]:min-h-dvh`}
      lang="en"
    >
      <canvas
        className="invisible absolute top-0 left-0 h-screen w-full supports-[height:100lvh]:h-lvh group-data-ready:visible"
        aria-hidden="true"
      />
      <div className="absolute inset-0 hidden overflow-hidden group-data-static:block" aria-hidden="true">
        {posters.map(({ name, position }) => (
          <span
            key={name}
            className={`absolute aspect-[1.4] w-[clamp(80px,13vw,190px)] bg-contain bg-center bg-no-repeat ${position}`}
            style={{ backgroundImage: `url(/gallery/${name}.webp)` }}
          />
        ))}
      </div>
      <div className="pointer-events-none absolute inset-0 text-paper mix-blend-difference">
        <div className="absolute inset-x-gutter top-[max(115px,23.4svh)] flex items-end justify-between portrait:inset-x-gutter-sm portrait:top-[13svh] portrait:flex-col portrait:items-stretch portrait:gap-[3svh]">
          <h1 className="text-display leading-[0.9] font-semibold tracking-[-0.035em] portrait:text-[min(14.36vw,9.5svh,80px)] short-landscape:text-display-short">
            Ideas<br />start here.
          </h1>
          <p className="text-right text-[clamp(24px,2.8vw,48px)] leading-[1.05] tracking-tight portrait:self-end portrait:text-[min(7vw,5svh,36px)]">
            We build it.<br />We make it happen.
          </p>
        </div>
        <p className="absolute bottom-[9.5svh] left-[24.3%] w-[min(230px,23vw)] text-[clamp(13px,1.11vw,18px)] tracking-[-0.02em] portrait:bottom-[5svh] portrait:left-gutter-sm portrait:w-[min(63vw,260px)] portrait:text-[14px]">
          Revuelt Core is a creative technology studio building digital products through design, development and innovation.
        </p>
      </div>
    </section>
  );
}
