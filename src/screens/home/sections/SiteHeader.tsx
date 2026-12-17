"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./SiteHeader.module.css";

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
      <a href="#projects" onClick={() => setOpen(false)}>Projects</a>
      <span aria-disabled="true">Services</span>
      <span aria-disabled="true">About</span>
      <span aria-disabled="true">Contact</span>
    </>
  );

  return (
    <header className={styles.header} data-open={open} lang="en">
      <div className={styles.scrim} onClick={() => setOpen(false)} aria-hidden="true" />
      <div className={styles.bar}>
        <a className={styles.brand} href="#posters" aria-label="Revuelt Core home" onClick={() => setOpen(false)}>
          <span className={styles.mark} aria-hidden="true" />
          <span>revuelt.core</span>
        </a>
        <nav className={styles.nav} aria-label="Main navigation">{navigation}</nav>
        <div className={styles.actions}>
          <a className={styles.action} href="#projects" onClick={() => setOpen(false)}>Explore our work <span aria-hidden="true">→</span></a>
          <button
            ref={menuButton}
            className={styles.menuButton}
            type="button"
            aria-expanded={open}
            aria-controls="mobile-navigation"
            aria-label={open ? "Close navigation" : "Open navigation"}
            onClick={() => setOpen(!open)}
          >
            <span /><span />
          </button>
        </div>
      </div>
      <nav id="mobile-navigation" className={styles.mobileMenu} aria-label="Mobile navigation" inert={!open}>
        {navigation}
        <div className={styles.rule} />
      </nav>
    </header>
  );
}
