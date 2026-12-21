import { StaticImageData } from "next/image";
import GalleryImage1 from "@/assets/img/about/gallery1.png";
import GalleryImage2 from "@/assets/img/about/gallery2.png";
import GalleryImage3 from "@/assets/img/about/gallery3.png";
import GalleryImage4 from "@/assets/img/about/gallery4.png";
import { resolveNoticeFileUrl } from "@/lib/fileUrl";

export const GALLERY_PLACEHOLDER_SRC = "/assets/img/gallery-placeholder.svg";

export const DEFAULT_GALLERY_IMAGES: Record<string, StaticImageData> = {
  "default:gallery1": GalleryImage1,
  "default:gallery2": GalleryImage2,
  "default:gallery3": GalleryImage3,
  "default:gallery4": GalleryImage4,
};

export function resolveGalleryImageSrc(
  image?: string | null,
  width?: number,
  quality = 80,
): string {
  if (!image) return GALLERY_PLACEHOLDER_SRC;
  const staticAsset = DEFAULT_GALLERY_IMAGES[image];
  if (staticAsset) {
    return staticAsset.src;
  }
  const resolved = resolveNoticeFileUrl(image);
  if (!resolved) return GALLERY_PLACEHOLDER_SRC;
  if (width && resolved.startsWith("/api/files/")) {
    const sep = resolved.includes("?") ? "&" : "?";
    return `${resolved}${sep}w=${width}&q=${quality}`;
  }
  return resolved;
}
