import { enforceAdminMenuAccess } from "@/lib/rbacGuard";
import { readStoredGallery } from "@/lib/galleryStore";
import GalleryManagerClient from "./GalleryManagerClient";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function AdminGalleryPage() {
  await enforceAdminMenuAccess("gallery");
  const data = await readStoredGallery();

  return (
    <GalleryManagerClient
      initialSettings={data.settings}
      initialItems={data.items}
    />
  );
}
