"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./SiteHeader.module.css";

const menuLine =
  "absolute h-px w-[17px] bg-white transition-transform duration-[380ms] ease-[cubic-bezier(.22,1,.36,1)] group-aria-expanded:translate-y-0 motion-reduce:transition-none";

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        menuButton.current?.focus();
      }
    }
    function handleResize() {
      if (window.innerWidth > 760) setOpen(false);
    }
    window.addEventListener("keydown", handleKey);
    window.addEventListener("resize", handleResize);
    return () => {
      window.removeEventListener("keydown", handleKey);
      window.removeEventListener("resize", handleResize);
    };
  }, [open]);

  const navigation = (
    <>
      <a
        className="hover:opacity-70"
        href="#projects"
        onClick={() => setOpen(false)}
      >
        Projects
      </a>
      <span className="cursor-default" aria-disabled="true">
        Services
      </span>
      <span className="cursor-default" aria-disabled="true">
        About
      </span>
      <span className="cursor-default" aria-disabled="true">
        Contact
      </span>
    </>
  );

  return (
    <>
      {/* Let the backdrop scroll with the page behind Safari's bottom toolbar. */}
      <div
        className={`${styles.scrim} absolute inset-0 z-9 hidden bg-black/20 compact:block`}
        data-open={open}
        onClick={() => setOpen(false)}
        aria-hidden="true"
      />
      <header
        className="absolute inset-x-gutter top-[18px] z-10 text-[14px] leading-none compact:inset-x-gutter-sm compact:top-[15px]"
        data-open={open}
        lang="en"
      >
        <div className="relative z-2 grid min-h-[54px] grid-cols-[1fr_auto_1fr] items-center rounded-full border border-white/16 bg-glass/52 py-[5px] pr-[7px] pl-5 backdrop-blur-[18px] compact:grid-cols-[1fr_auto] compact:pl-3.5">
          <a
            className="inline-flex w-fit items-center gap-[7px] text-[13px] font-[650] tracking-[-0.035em] text-white"
            href="#posters"
            aria-label="Revuelt Core home"
            onClick={() => setOpen(false)}
          >
            <span
              className="grid size-[23px] place-items-center rounded-full bg-ink"
              aria-hidden="true"
            >
              <span className="size-[13px] bg-white [mask:url(/icon0.svg)_center/contain_no-repeat]" />
            </span>
            <span className="max-[381px]:hidden">revuelt.core</span>
          </a>
          <nav
            className="flex items-center gap-[30px] text-paper compact:hidden"
            aria-label="Main navigation"
          >
            {navigation}
          </nav>
          <div className="flex items-center justify-self-end gap-1.5">
            <a
              className="inline-flex items-center gap-3 rounded-full bg-ink px-[19px] py-3.5 text-[13px] whitespace-nowrap text-white hover:bg-ink-hover compact:px-4"
              href="#projects"
              onClick={() => setOpen(false)}
            >
              Explore our work <span aria-hidden="true">→</span>
            </a>
            <button
              ref={menuButton}
              className="group relative hidden size-11 cursor-pointer place-items-center rounded-full bg-ink compact:grid"
              type="button"
              aria-expanded={open}
              aria-controls="mobile-navigation"
              aria-label={open ? "Close navigation" : "Open navigation"}
              onClick={() => setOpen(!open)}
            >
              <span
                className={`${menuLine} -translate-y-[3px] group-aria-expanded:rotate-45`}
              />
              <span
                className={`${menuLine} translate-y-[3px] group-aria-expanded:-rotate-45`}
              />
            </button>
          </div>
        </div>
        <nav
          id="mobile-navigation"
          className={`${styles.mobileMenu} absolute inset-x-0 top-full z-1 mt-2 hidden gap-2 rounded-[22px] bg-glass/62 p-6 text-[clamp(29px,7vw,40px)] leading-[1.05] tracking-[-0.035em] text-paper backdrop-blur-[18px] compact:grid`}
          aria-label="Mobile navigation"
          inert={!open}
        >
          {navigation}
          <div className={`${styles.rule} mt-3 h-px origin-left bg-white/18`} />
        </nav>
      </header>
    </>
  );
}
