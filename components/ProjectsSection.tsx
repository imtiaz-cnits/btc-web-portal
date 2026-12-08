"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useLanguage } from "@/lib/LanguageContext";
import type { ProjectItem } from "@/lib/projectsStore";
import {
  DEFAULT_PROJECT_IMAGES,
  resolveProjectImageSrc,
} from "@/lib/projectImageAssets";

interface ProjectsSectionProps {
  initialProjects?: ProjectItem[];
}

const FALLBACK_PROJECTS: ProjectItem[] = [
  {
    id: "default-project-1",
    title: "West End Business Center, Dhaka",
    tag: "SHOPPING MALL",
    duration: "2023-2024",
    image: "default:project-img1",
    createdAt: "2024-09-09T00:00:00.000Z",
  },
  {
    id: "default-project-2",
    title: "UNIVERSITY OF CONNECTICUL, Sylhet",
    tag: "EDUCATIONAL INSTITUTE",
    duration: "2023-2024",
    image: "default:project-img2",
    createdAt: "2024-09-08T00:00:00.000Z",
  },
  {
    id: "default-project-3",
    title: "VIVALA MENSION, SYLHET",
    tag: "HOME",
    duration: "2023-2024",
    image: "default:project-img3",
    createdAt: "2024-09-07T00:00:00.000Z",
  },
  {
    id: "default-project-4",
    title: "CENTER OF ROYAL, Dhaka",
    tag: "OFFICE",
    duration: "2022-2023",
    image: "default:project-img4",
    createdAt: "2024-09-06T00:00:00.000Z",
  },
  {
    id: "default-project-5",
    title: "ABDALI MALL, RAJSHAHI",
    tag: "SHOPPING MALL",
    duration: "2023-2024",
    image: "default:project-img5",
    createdAt: "2024-09-05T00:00:00.000Z",
  },
  {
    id: "default-project-6",
    title: "FINHA HOSPITAL, Dhaka",
    tag: "HOSPITAL",
    duration: "2023-2024",
    image: "default:project-img6",
    createdAt: "2024-09-04T00:00:00.000Z",
  },
  {
    id: "default-project-7",
    title: "ALEXA COMPLAX, RAJSHAHI",
    tag: "COMMERCIAL",
    duration: "2023-2024",
    image: "default:project-img7",
    createdAt: "2024-09-03T00:00:00.000Z",
  },
  {
    id: "default-project-8",
    title: "ORIENT STADIUM, RONGPUR",
    tag: "COMMERCIAL",
    duration: "2023-2024",
    image: "default:project-img8",
    createdAt: "2024-09-02T00:00:00.000Z",
  },
  {
    id: "default-project-9",
    title: "AURA VILLA, Dhaka",
    tag: "HOME",
    duration: "2023-2024",
    image: "default:project-img9",
    createdAt: "2024-09-01T00:00:00.000Z",
  },
];

const ProjectsSection: React.FC<ProjectsSectionProps> = ({
  initialProjects,
}) => {
  const [showAll, setShowAll] = useState(false);
  const { isBn, t } = useLanguage();

  const allProjects =
    initialProjects && initialProjects.length > 0
      ? initialProjects
      : FALLBACK_PROJECTS;

  const hasMoreThanNine = allProjects.length > 9;
  const visibleProjects = showAll ? allProjects : allProjects.slice(0, 9);

  return (
    <section
      id="projects"
      className="Our_project bg-[var(--secondary-color)] pt-16 lg:pt-24 pb-12"
    >
      <div className="custom-container mx-auto px-3">
        <div className="top_section flex justify-between items-end max-md:flex-col max-md:items-start">
          <div className="heading_wrap text-left">
            <span
              className={`tag bg-[var(--primary-color)] text-[var(--secondary-color)] font-medium text-[16px] rounded-[30px] py-[5px] px-[20px] ${
                isBn ? "font-bangla font-bold" : "font-primary"
              }`}
            >
              {t("আমাদের সেরা প্রজেক্টসমূহ", "OUR BEST PROJECTS")}
            </span>
            <h2
              className={`title text-[var(--text-1)] font-medium text-[32px] sm:text-[38px] max-w-[540px] pt-[20px] max-md:max-w-full lg:text-[32px] ${
                isBn ? "font-bangla font-bold" : "font-primary uppercase"
              }`}
            >
              {t(
                "প্রতিটি নির্মাণে গুণগত মান ও দক্ষতার স্বাক্ষর।",
                "Showcasing excellence in every build."
              )}
            </h2>
          </div>
          <div className="button max-md:mt-[30px]">
            <button
              type="button"
              onClick={() => setShowAll((prev) => !prev)}
              className="browse_btn bg-[var(--primary-color)] relative inline-block py-[10px] px-[30px] rounded-tl-none rounded-tr-[12px] rounded-br-[12px] rounded-bl-[12px] border-none cursor-pointer overflow-hidden z-[1] group transition-all duration-400"
            >
              <span
                className={`text-[var(--secondary-color)] transition-all duration-400 text-[16px] font-semibold ${
                  isBn ? "font-bangla" : "font-[var(--secondary-font)]"
                }`}
              >
                {hasMoreThanNine && showAll
                  ? t("কম প্রজেক্ট দেখুন", "SHOW LESS PROJECTS")
                  : hasMoreThanNine
                    ? t(
                        `সকল প্রজেক্ট দেখুন (${allProjects.length})`,
                        `BROWSE ALL PROJECTS (${allProjects.length})`
                      )
                    : t("সকল প্রজেক্ট দেখুন", "BROWSE ALL PROJECTS")}
              </span>
              <span className="absolute bottom-0 left-0 w-full h-0 rounded-tl-[6px] rounded-tr-[6px] bg-[var(--text-1)] transition-all duration-400 -z-[1] group-hover:h-full group-hover:rounded-tl-none"></span>
            </button>
          </div>
        </div>

        <div className="projects mt-[40px]">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {visibleProjects.map((project) => {
              const staticImg = DEFAULT_PROJECT_IMAGES[project.image];
              return (
                <div key={project.id} className="flex items-stretch">
                  <div className="project_item w-full transition duration-400 group">
                    <div className="image relative w-full aspect-[16/11] rounded-[24px] overflow-hidden bg-slate-100">
                      {staticImg ? (
                        <Image
                          src={staticImg}
                          alt={project.title}
                          fill
                          sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                          quality={80}
                          placeholder="blur"
                          className="object-cover transition duration-400 group-hover:scale-[1.08]"
                        />
                      ) : (() => {
                        const rawSrc = resolveProjectImageSrc(project.image);
                        const optimizedSrc = rawSrc.startsWith("/api/files/")
                          ? `${rawSrc}${rawSrc.includes("?") ? "&" : "?"}w=900&q=80`
                          : rawSrc;
                        return (
                          <Image
                            src={optimizedSrc}
                            alt={project.title}
                            fill
                            unoptimized
                            sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                            className="object-cover transition duration-400 group-hover:scale-[1.08]"
                          />
                        );
                      })()}
                      <span className="tag absolute bottom-[14px] left-[14px] bg-[var(--shade-1)] text-[var(--text-1)] font-primary font-medium text-[16px] rounded-[30px] py-[5px] px-[20px] uppercase">
                        {project.tag}
                      </span>
                    </div>
                    <Link href="#projects" onClick={(e) => e.preventDefault()}>
                      <h3 className="header text-[var(--text-1)] font-primary font-medium text-[18px] uppercase py-[12px] hover:text-[var(--primary-color)] transition-colors">
                        {project.title}
                      </h3>
                    </Link>
                    <div className="calender flex items-center gap-[10px]">
                      <div className="icon flex items-center justify-center w-[40px] h-[40px] rounded-full bg-[var(--shade-1)]">
                        <svg
                          width="24"
                          height="24"
                          viewBox="0 0 32 32"
                          fill="none"
                          xmlns="http://www.w3.org/2000/svg"
                        >
                          <path
                            d="M12 19.9998H20M28 10.6665H4M21.3333 2.6665V6.6665M10.6667 2.6665V6.6665M10.4 29.3332H21.6C23.8402 29.3332 24.9603 29.3332 25.816 28.8972C26.5686 28.5137 27.1805 27.9018 27.564 27.1491C28 26.2935 28 25.1734 28 22.9332V11.7332C28 9.49296 28 8.37286 27.564 7.51721C27.1805 6.76456 26.5686 6.15264 25.816 5.76914C24.9603 5.33317 23.8402 5.33317 21.6 5.33317H10.4C8.15979 5.33317 7.03969 5.33317 6.18404 5.76914C5.43139 6.15264 4.81947 6.76456 4.43597 7.51721C4 8.37286 4 9.49296 4 11.7332V22.9332C4 25.1734 4 26.2935 4.43597 27.1491C4.81947 27.9018 5.43139 28.5137 6.18404 28.8972C7.03969 29.3332 8.15979 29.3332 10.4 29.3332Z"
                            stroke="#5AA469"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </div>
                      <div className="duration">
                        <h4 className="name text-[var(--primary-color)] font-primary font-medium text-[16px] mb-[4px]">
                          Project Duration
                        </h4>
                        <span className="date font-secondary text-[16px]">
                          {project.duration}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {hasMoreThanNine && !showAll && (
            <div className="flex justify-center mt-10">
              <button
                type="button"
                onClick={() => setShowAll(true)}
                className="browse_btn bg-[var(--primary-color)] relative inline-block py-[12px] px-[34px] rounded-tl-none rounded-tr-[12px] rounded-br-[12px] rounded-bl-[12px] border-none cursor-pointer overflow-hidden z-[1] group transition-all duration-400 shadow-md shadow-green-600/20"
              >
                <span className="text-[var(--secondary-color)] transition-all duration-400 font-[var(--secondary-font)] text-[15px] font-semibold uppercase">
                  Browse All {allProjects.length} Projects
                </span>
                <span className="absolute bottom-0 left-0 w-full h-0 rounded-tl-[6px] rounded-tr-[6px] bg-[var(--text-1)] transition-all duration-400 -z-[1] group-hover:h-full group-hover:rounded-tl-none"></span>
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default ProjectsSection;
