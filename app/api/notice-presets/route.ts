import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import {
  addNoticePreset,
  deleteNoticePreset,
  editNoticePreset,
  readStoredNoticePresets,
} from "@/lib/noticePresetsStore";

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
    const presets = await readStoredNoticePresets();
    return NextResponse.json(
      {
        success: true,
        titleOptions: presets.titleOptions,
        subTitleOptions: presets.subTitleOptions,
        richTitleOptions: presets.richTitleOptions,
      },
      { headers: NO_CACHE_HEADERS },
    );
  } catch (err: any) {
    console.error("Failed to read notice presets:", err);
    return NextResponse.json(
      { success: false, message: "Failed to load notice presets." },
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
    const type =
      body?.type === "subtitle"
        ? "subtitle"
        : body?.type === "rich_title"
          ? "rich_title"
          : "title";
    const action = String(body?.action || "").trim();

    if (action === "add") {
      const value = String(body?.value || "").trim();
      if (!value) {
        return NextResponse.json(
          { success: false, message: "Option text cannot be empty." },
          { status: 400, headers: NO_CACHE_HEADERS },
        );
      }
      const saved = await addNoticePreset(type, value);
      return NextResponse.json(
        {
          success: true,
          titleOptions: saved.titleOptions,
          subTitleOptions: saved.subTitleOptions,
          richTitleOptions: saved.richTitleOptions,
        },
        { headers: NO_CACHE_HEADERS },
      );
    }

    if (action === "edit") {
      const oldValue = String(body?.oldValue || "").trim();
      const newValue = String(body?.newValue || "").trim();
      const result = await editNoticePreset(type, oldValue, newValue);
      if (!result.ok || !result.presets) {
        return NextResponse.json(
          { success: false, message: result.message || "Failed to edit option." },
          { status: result.status || 400, headers: NO_CACHE_HEADERS },
        );
      }
      return NextResponse.json(
        {
          success: true,
          titleOptions: result.presets.titleOptions,
          subTitleOptions: result.presets.subTitleOptions,
          richTitleOptions: result.presets.richTitleOptions,
        },
        { headers: NO_CACHE_HEADERS },
      );
    }

    if (action === "delete") {
      const value = String(body?.value || "").trim();
      if (!value) {
        return NextResponse.json(
          { success: false, message: "Option value is required." },
          { status: 400, headers: NO_CACHE_HEADERS },
        );
      }
      const saved = await deleteNoticePreset(type, value);
      return NextResponse.json(
        {
          success: true,
          titleOptions: saved.titleOptions,
          subTitleOptions: saved.subTitleOptions,
          richTitleOptions: saved.richTitleOptions,
        },
        { headers: NO_CACHE_HEADERS },
      );
    }

    return NextResponse.json(
      { success: false, message: "Unsupported action." },
      { status: 400, headers: NO_CACHE_HEADERS },
    );
  } catch (err: any) {
    console.error("Failed to update notice presets:", err);
    return NextResponse.json(
      { success: false, message: err?.message || "Failed to update presets." },
      { status: 500, headers: NO_CACHE_HEADERS },
    );
  }
}
