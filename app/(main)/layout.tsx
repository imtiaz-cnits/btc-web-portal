import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { LIVE_TOPBAR_NOTICES } from "@/lib/liveNoticeItems";

export default async function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="website-layout">
      <Navbar initialNotices={LIVE_TOPBAR_NOTICES} />
      <main className="main">
        {children}
      </main>
      <Footer />
    </div>
  );
}
