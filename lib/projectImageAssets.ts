import { StaticImageData } from "next/image";
import ProjectImg1 from "@/assets/img/home/project-img1.png";
import ProjectImg2 from "@/assets/img/home/project-img2.png";
import ProjectImg3 from "@/assets/img/home/project-img3.png";
import ProjectImg4 from "@/assets/img/home/project-img4.png";
import ProjectImg5 from "@/assets/img/home/project-img5.png";
import ProjectImg6 from "@/assets/img/home/project-img6.png";
import ProjectImg7 from "@/assets/img/home/project-img7.png";
import ProjectImg8 from "@/assets/img/home/project-img8.png";
import ProjectImg9 from "@/assets/img/home/project-img9.png";
import { resolveNoticeFileUrl } from "@/lib/fileUrl";

export const DEFAULT_PROJECT_IMAGES: Record<string, StaticImageData> = {
  "default:project-img1": ProjectImg1,
  "default:project-img2": ProjectImg2,
  "default:project-img3": ProjectImg3,
  "default:project-img4": ProjectImg4,
  "default:project-img5": ProjectImg5,
  "default:project-img6": ProjectImg6,
  "default:project-img7": ProjectImg7,
  "default:project-img8": ProjectImg8,
  "default:project-img9": ProjectImg9,
};

export function resolveProjectImageSrc(image: string): string {
  const staticAsset = DEFAULT_PROJECT_IMAGES[image];
  if (staticAsset) {
    return staticAsset.src;
  }
  return resolveNoticeFileUrl(image);
}
