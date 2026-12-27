import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import { readAllNoaAcceptEntries, upsertNoaAcceptEntry } from "@/lib/noaAcceptStore";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const NO_CACHE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
  Pragma: "no-cache",
  Expires: "0",
};

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json(
      { success: false, message: "Unauthorized" },
      { status: 401, headers: NO_CACHE_HEADERS },
    );
  }

  try {
    const entries = await readAllNoaAcceptEntries();
    return NextResponse.json(
      { success: true, entries },
      { headers: NO_CACHE_HEADERS },
    );
  } catch (err: any) {
    console.error("Failed to load NOA Accept entries:", err);
    return NextResponse.json(
      { success: false, message: "Failed to load NOA Accept data." },
      { status: 500, headers: NO_CACHE_HEADERS },
    );
  }
}

export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json(
      { success: false, message: "Unauthorized" },
      { status: 401, headers: NO_CACHE_HEADERS },
    );
  }

  try {
    const body = await request.json();
    const rowKey = String(body?.rowKey || "").trim();
    const noticeId = String(body?.noticeId || "").trim();
    const tenderId = String(body?.tenderId || "").trim();

    if (!rowKey || !noticeId) {
      return NextResponse.json(
        { success: false, message: "rowKey and noticeId are required." },
        { status: 400, headers: NO_CACHE_HEADERS },
      );
    }

    const fields: Record<string, string> = {};
    if (body?.projectName !== undefined) fields.projectName = String(body.projectName);
    if (body?.noaAcceptDate !== undefined) fields.noaAcceptDate = String(body.noaAcceptDate);
    if (body?.pgLastDate !== undefined) fields.pgLastDate = String(body.pgLastDate);
    if (body?.pgPaymentDateOk !== undefined) fields.pgPaymentDateOk = String(body.pgPaymentDateOk);
    if (body?.sale !== undefined) fields.sale = String(body.sale);

    const updatedBy =
      (session.user as any)?.email || (session.user as any)?.name || null;

    const entry = await upsertNoaAcceptEntry({
      rowKey,
      noticeId,
      tenderId,
      fields,
      updatedBy,
    });

    return NextResponse.json(
      { success: true, entry },
      { headers: NO_CACHE_HEADERS },
    );
  } catch (err: any) {
    console.error("Failed to save NOA Accept entry:", err);
    return NextResponse.json(
      { success: false, message: err?.message || "Failed to save NOA Accept row." },
      { status: 500, headers: NO_CACHE_HEADERS },
    );
  }
}
