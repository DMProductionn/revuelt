import { GalleryText } from "./GalleryText";
import styles from "./Posters.module.css";

export function PosterGallerySection() {
  return (
    <section
      id="projects"
      className="relative isolate flex min-h-svh items-center overflow-hidden bg-paper portrait:flex-col portrait:bg-transparent"
      lang="en"
    >
      <div
        className={`${styles.wall} absolute inset-y-0 left-0 h-full w-[49.304%] bg-black portrait:relative portrait:min-h-[42svh] portrait:w-full portrait:flex-1`}
        aria-hidden="true"
      >
        <video
          className="absolute inset-0 size-full object-cover"
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
        >
          <source
            src="/video/revuelt-core-liquid-vertical.mp4"
            type="video/mp4"
          />
        </video>
      </div>
      <GalleryText />
    </section>
  );
}
