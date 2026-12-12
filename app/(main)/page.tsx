import Hero from "@/components/Hero";
import Services from "@/components/Services";
import StatsSection from "@/components/StatsSection";
import AboutSection from "@/components/AboutSection";
import ProjectsSection from "@/components/ProjectsSection";
import BtcProjectsCounter from "@/components/BtcProjectsCounter";
import ClientSlider from "@/components/ClientSlider";
import HomeNoticesSection from "@/components/HomeNoticesSection";
import PageBackgroundWatermark, { NoticeSectionAccentIcons } from "@/components/PageBackgroundWatermark";
import prisma from "@/lib/prisma";
import { formatDateDhaka, isNoticeExpired, sortNoticesByDates } from "@/lib/date";
import { resolveNoticeFileUrl } from "@/lib/fileUrl";
import { readStoredProjects } from "@/lib/projectsStore";
import { ensureLegacyNoticesFivePmOnce } from "@/lib/ensureDefaultSubmissionTime";

export const revalidate = 0; // Live data on every load

const categoryMap: Record<string, string> = {
  LTM: "LTM",
  OTM: "OTM",
  LOTTERY_PENDING: "Lottery Pending",
  LOTTERY_RESULT: "Lottery Result",
};

export default async function HomePage() {
  await ensureLegacyNoticesFivePmOnce();
  // Fetch active notices for the Browse Notices By Category Section
  let allActiveNotices: any[] = [];
  try {
    allActiveNotices = await prisma.notice.findMany({
      where: { 
        status: "active",
        OR: [
          { publishDate: null },
          { publishDate: { lte: new Date() } }
        ]
      },
      orderBy: { createdAt: "desc" },
    });
  } catch (error) {
    console.error("Failed to fetch active notices for homepage categories:", error);
  }

  // Expired OTM and Rich Description (TEXT) notices never move to Lottery Pending
  const visibleActiveNotices = allActiveNotices.filter(
    (notice) =>
      !(
        (notice.category === "OTM" || notice.type === "TEXT") &&
        isNoticeExpired(notice.lastDate)
      ),
  );

  const sortedActiveNotices = sortNoticesByDates(visibleActiveNotices, (notice) => {
    if (notice.type === "TEXT") return "LTM";
    const isExpired = isNoticeExpired(notice.lastDate);
    return isExpired &&
      notice.category !== "LOTTERY_RESULT" &&
      notice.category !== "OTM" &&
      notice.type !== "TEXT"
      ? "LOTTERY_PENDING"
      : notice.category;
  });

  const homepageNotices = sortedActiveNotices.map((notice) => {
    let formattedPublishDate = "N/A";
    if (notice.publishDate) {
      formattedPublishDate = formatDateDhaka(notice.publishDate);
    } else if (notice.createdAt) {
      formattedPublishDate = formatDateDhaka(notice.createdAt);
    }

    const formattedLastDate = formatDateDhaka(notice.lastDate);

    let formattedLotteryDate = "";
    if (notice.lotteryDate) {
      formattedLotteryDate = formatDateDhaka(notice.lotteryDate);
    }

    const isExpired = isNoticeExpired(notice.lastDate);
    const finalCategory =
      notice.type === "TEXT"
        ? "LTM"
        : isExpired &&
            notice.category !== "LOTTERY_RESULT" &&
            notice.category !== "OTM"
          ? "LOTTERY_PENDING"
          : notice.category;

    return {
      id: notice.id,
      title: notice.title,
      publishDate: formattedPublishDate,
      date: formattedLastDate,
      lotteryDate: formattedLotteryDate,
      year: notice.year || "",
      fileUrl: resolveNoticeFileUrl(notice.filePath),
      category: categoryMap[finalCategory] || "LTM",
      // Hide unpublished draft winner tables on FILE notices until published as LOTTERY_RESULT
      tableData:
        notice.type === "FILE" && finalCategory !== "LOTTERY_RESULT"
          ? null
          : notice.tableData || null,
    };
  });

  const projects = await readStoredProjects();

  return (
    <div className="home-page relative min-h-screen overflow-x-clip">
      <PageBackgroundWatermark variant="modern" />

      <div className="relative z-10">
        <div className="relative overflow-hidden">
          <NoticeSectionAccentIcons />
          <Hero />

          {/* Tender Browse Section right below Hero */}
          <HomeNoticesSection notices={homepageNotices} />
        </div>

        <Services />
        <StatsSection />
        <AboutSection />
        <ProjectsSection initialProjects={projects} />
        <BtcProjectsCounter />
        <ClientSlider />
      </div>
    </div>
  );
}
