import prisma from "@/lib/prisma";
import EgpNoticeClient from "./EgpNoticeClient";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { formatDateDhaka, isNoticeExpired, sortNoticesByDates } from "@/lib/date";
import { resolveNoticeFileUrl } from "@/lib/fileUrl";
import { LIVE_TOPBAR_NOTICES } from "@/lib/liveNoticeItems";
import { ensureLegacyNoticesFivePmOnce } from "@/lib/ensureDefaultSubmissionTime";

export const dynamic = "force-dynamic";
export const revalidate = 0; // Disable caching to fetch real-time notices

const categoryMap: Record<string, string> = {
  LTM: "LTM",
  OTM: "OTM",
  LOTTERY_PENDING: "Lottery Pending",
  LOTTERY_RESULT: "Lottery Result",
};

export default async function PublicEgpNoticePage() {
  await ensureLegacyNoticesFivePmOnce();
  // Fetch active notices from database ordered by publication or creation date
  let notices: any[] = [];
  try {
    notices = await prisma.notice.findMany({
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
    console.error("Failed to fetch notices in PublicEgpNoticePage:", error);
  }

  // Expired OTM and Rich Description (TEXT) notices never move to Lottery Pending
  const visibleNotices = notices.filter(
    (notice) =>
      !(
        (notice.category === "OTM" || notice.type === "TEXT") &&
        isNoticeExpired(notice.lastDate)
      ),
  );

  const sortedNotices = sortNoticesByDates(visibleNotices, (notice) => {
    if (notice.type === "TEXT") return "LTM";
    const isExpired = isNoticeExpired(notice.lastDate);
    return isExpired &&
      notice.category !== "LOTTERY_RESULT" &&
      notice.category !== "OTM" &&
      notice.type !== "TEXT"
      ? "LOTTERY_PENDING"
      : notice.category;
  });

  // Map database notice properties to the fields expected by NoticeTable
  const mappedNotices = sortedNotices.map((notice, idx) => {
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
      no: (idx + 1).toString().padStart(2, "0"),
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

  return (
    <div className="website-layout">
      <Navbar initialNotices={LIVE_TOPBAR_NOTICES} />
      <main className="main">
        <EgpNoticeClient initialNotices={mappedNotices} />
      </main>
      <Footer />
    </div>
  );
}
