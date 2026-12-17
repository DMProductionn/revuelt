import { PosterGallerySection } from "../sections/PosterGallerySection";
import { PosterSection } from "../sections/PosterSection";

export const HomePage: React.FC = () => {
  return (
    <>
      <PosterSection />
      <PosterGallerySection />
    </>
  );
};
