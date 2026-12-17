import { PosterGallerySection } from "../sections/PosterGallerySection";
import { PosterSection } from "../sections/PosterSection";
import { SiteHeader } from "../sections/SiteHeader";

export const HomePage: React.FC = () => {
  return (
    <>
      <SiteHeader />
      <PosterSection />
      <PosterGallerySection />
    </>
  );
};
