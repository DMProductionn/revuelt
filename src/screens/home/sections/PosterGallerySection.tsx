import styles from "./Posters.module.css";
import { GalleryText } from "./GalleryText";

export function PosterGallerySection() {
  return (
    <section id="projects" className={`${styles.section} ${styles.gallery}`} lang="en">
      <div className={styles.wall} aria-hidden="true">
        <video autoPlay muted loop playsInline preload="metadata">
          <source src="/video/revuelt-core-liquid-vertical.mp4" type="video/mp4" />
        </video>
      </div>
      <GalleryText />
    </section>
  );
}
