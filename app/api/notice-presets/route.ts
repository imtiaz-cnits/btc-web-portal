import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import {
  readStoredNoticePresets,
  writeStoredNoticePresets,
} from "@/lib/noticePresetsStore";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json(
      { success: false, message: "Unauthorized" },
      { status: 401 },
    );
  }

  try {
    const presets = await readStoredNoticePresets();
    return NextResponse.json({
      success: true,
      titleOptions: presets.titleOptions,
      subTitleOptions: presets.subTitleOptions,
    });
  } catch (err: any) {
    console.error("Failed to read notice presets:", err);
    return NextResponse.json(
      { success: false, message: "Failed to load notice presets." },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json(
      { success: false, message: "Unauthorized" },
      { status: 401 },
    );
  }

  try {
    const body = await request.json();
    const type = body?.type === "subtitle" ? "subtitle" : "title";
    const action = String(body?.action || "").trim();

    const current = await readStoredNoticePresets();
    const listKey = type === "subtitle" ? "subTitleOptions" : "titleOptions";
    const list = [...current[listKey]];

    if (action === "add") {
      const value = String(body?.value || "").trim();
      if (!value) {
        return NextResponse.json(
          { success: false, message: "Option text cannot be empty." },
          { status: 400 },
        );
      }
      const exists = list.some(
        (item) => item.trim().toLowerCase() === value.toLowerCase(),
      );
      const nextList = exists ? list : [value, ...list];
      const saved = await writeStoredNoticePresets({
        ...current,
        [listKey]: nextList,
      });
      return NextResponse.json({
        success: true,
        titleOptions: saved.titleOptions,
        subTitleOptions: saved.subTitleOptions,
      });
    }

    if (action === "edit") {
      const oldValue = String(body?.oldValue || "").trim();
      const newValue = String(body?.newValue || "").trim();
      if (!oldValue || !newValue) {
        return NextResponse.json(
          { success: false, message: "Both old and new values are required." },
          { status: 400 },
        );
      }
      const idx = list.findIndex((item) => item === oldValue);
      if (idx === -1) {
        return NextResponse.json(
          { success: false, message: "Option not found." },
          { status: 404 },
        );
      }
      const duplicateIdx = list.findIndex(
        (item, i) =>
          i !== idx && item.trim().toLowerCase() === newValue.toLowerCase(),
      );
      if (duplicateIdx !== -1) {
        return NextResponse.json(
          { success: false, message: "এই অপশনটি ইতিমধ্যে তালিকায় আছে।" },
          { status: 400 },
        );
      }
      list[idx] = newValue;
      const saved = await writeStoredNoticePresets({
        ...current,
        [listKey]: list,
      });
      return NextResponse.json({
        success: true,
        titleOptions: saved.titleOptions,
        subTitleOptions: saved.subTitleOptions,
      });
    }

    if (action === "delete") {
      const value = String(body?.value || "").trim();
      if (!value) {
        return NextResponse.json(
          { success: false, message: "Option value is required." },
          { status: 400 },
        );
      }
      const nextList = list.filter((item) => item !== value);
      const saved = await writeStoredNoticePresets({
        ...current,
        [listKey]: nextList,
      });
      return NextResponse.json({
        success: true,
        titleOptions: saved.titleOptions,
        subTitleOptions: saved.subTitleOptions,
      });
    }

    return NextResponse.json(
      { success: false, message: "Unsupported action." },
      { status: 400 },
    );
  } catch (err: any) {
    console.error("Failed to update notice presets:", err);
    return NextResponse.json(
      { success: false, message: err?.message || "Failed to update presets." },
      { status: 500 },
    );
  }
}
