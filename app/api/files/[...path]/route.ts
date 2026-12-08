import { NextRequest, NextResponse } from "next/server";
import { readFile, stat } from "fs/promises";
import path from "path";
import sharp from "sharp";
import { getProjectRoot } from "@/lib/upload";

export const dynamic = "force-dynamic";

const MIME_TYPES: Record<string, string> = {
  ".pdf": "application/pdf",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".bmp": "image/bmp",
};

const OPTIMIZABLE_RASTER_EXTS = new Set([".png", ".jpg", ".jpeg", ".webp", ".bmp"]);

// Lightweight in-memory LRU cache for sharp-optimized uploaded images
const MAX_CACHE_ENTRIES = 80;
const optimizedImageCache = new Map<
  string,
  { buffer: Buffer; contentType: string; etag: string }
>();

function setCacheEntry(
  key: string,
  entry: { buffer: Buffer; contentType: string; etag: string }
) {
  if (optimizedImageCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = optimizedImageCache.keys().next().value;
    if (oldestKey) optimizedImageCache.delete(oldestKey);
  }
  optimizedImageCache.set(key, entry);
}

async function findExistingFile(candidates: string[]): Promise<string | null> {
  for (const candidate of candidates) {
    try {
      const fileStat = await stat(candidate);
      if (fileStat.isFile()) return candidate;
    } catch {
      // continue checking other candidate paths
    }
  }
  return null;
}

export async function GET(
  request: NextRequest,
  { params }: { params: { path: string[] } }
) {
  try {
    const segments = params?.path || [];
    if (!segments.length) {
      return NextResponse.json({ error: "File path is required" }, { status: 400 });
    }

    // Prevent path traversal attacks
    const safeSegments = segments.filter(
      (seg) => seg && seg !== "." && seg !== ".." && !seg.includes("\\")
    );
    if (safeSegments.length !== segments.length) {
      return NextResponse.json({ error: "Invalid file path" }, { status: 400 });
    }

    const projectRoot = getProjectRoot();
    const cwd = process.cwd();

    // Serve PDF.js worker directly so standalone deployments never 404 on /pdf.worker.min.js
    if (safeSegments.length === 1 && safeSegments[0] === "pdf-worker") {
      const workerCandidates = Array.from(
        new Set([
          path.resolve(projectRoot, "public", "pdf.worker.min.js"),
          path.resolve(cwd, "public", "pdf.worker.min.js"),
          path.resolve(projectRoot, "node_modules", "pdfjs-dist", "build", "pdf.worker.min.js"),
          path.resolve(cwd, "node_modules", "pdfjs-dist", "build", "pdf.worker.min.js"),
        ])
      );
      const workerPath = await findExistingFile(workerCandidates);
      if (!workerPath) {
        return NextResponse.json({ error: "PDF worker not found" }, { status: 404 });
      }
      const workerBuf = await readFile(workerPath);
      return new NextResponse(workerBuf, {
        status: 200,
        headers: {
          "Content-Type": "application/javascript; charset=utf-8",
          "Content-Length": String(workerBuf.length),
          "Cache-Control": "public, max-age=86400",
        },
      });
    }

    const baseRoots = Array.from(new Set([projectRoot, cwd]));
    const candidatePaths: string[] = [];

    for (const root of baseRoots) {
      const publicRoot = path.resolve(root, "public");
      const publicAssetsRoot = path.resolve(root, "public", "assets");

      let resolved = path.resolve(publicRoot, ...safeSegments);
      if (!resolved.startsWith(publicAssetsRoot + path.sep) && resolved !== publicAssetsRoot) {
        resolved = path.resolve(publicAssetsRoot, ...safeSegments);
      }

      if (resolved.startsWith(publicAssetsRoot + path.sep)) {
        candidatePaths.push(resolved);
      }
    }

    if (candidatePaths.length === 0) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }

    const targetPath = await findExistingFile(candidatePaths);
    if (!targetPath) {
      return NextResponse.json({ error: "File not found" }, { status: 404 });
    }

    const fileStat = await stat(targetPath);
    const ext = path.extname(targetPath).toLowerCase();
    let contentType = MIME_TYPES[ext] || "application/octet-stream";

    const { searchParams } = new URL(request.url);
    const shouldDownload = searchParams.get("download") === "1";
    const requestedFilename = searchParams.get("filename");
    const isOptimizableImage = !shouldDownload && OPTIMIZABLE_RASTER_EXTS.has(ext);

    let outputBuffer: Buffer;
    let etag = `W/"${fileStat.size}-${Math.floor(fileStat.mtimeMs)}"`;

    if (isOptimizableImage) {
      const acceptHeader = (request.headers.get("accept") || "").toLowerCase();
      const rawWidth = parseInt(searchParams.get("w") || "", 10);
      const targetWidth =
        !isNaN(rawWidth) && rawWidth >= 64 ? Math.min(2400, rawWidth) : undefined;
      const rawQuality = parseInt(searchParams.get("q") || "", 10);
      const quality =
        !isNaN(rawQuality) && rawQuality >= 40 && rawQuality <= 95 ? rawQuality : 80;

      const outputFormat: "avif" | "webp" | "original" = acceptHeader.includes("image/avif")
        ? "avif"
        : acceptHeader.includes("image/webp")
          ? "webp"
          : "original";

      const cacheKey = `${targetPath}|${fileStat.mtimeMs}|${fileStat.size}|${targetWidth || "orig"}|${quality}|${outputFormat}`;
      etag = `W/"${fileStat.size}-${Math.floor(fileStat.mtimeMs)}-${targetWidth || "o"}-${quality}-${outputFormat}"`;

      const ifNoneMatch = request.headers.get("if-none-match");
      if (ifNoneMatch && ifNoneMatch === etag) {
        return new NextResponse(null, {
          status: 304,
          headers: {
            ETag: etag,
            "Cache-Control": "public, max-age=31536000, immutable",
            Vary: "Accept",
          },
        });
      }

      const cached = optimizedImageCache.get(cacheKey);
      if (cached) {
        outputBuffer = cached.buffer;
        contentType = cached.contentType;
      } else {
        const rawBuffer = await readFile(targetPath);
        if (outputFormat !== "original" || targetWidth) {
          try {
            let pipeline = sharp(rawBuffer).rotate();
            if (targetWidth) {
              pipeline = pipeline.resize({
                width: targetWidth,
                withoutEnlargement: true,
              });
            }
            if (outputFormat === "avif") {
              outputBuffer = await pipeline.avif({ quality: Math.max(50, quality - 10), effort: 3 }).toBuffer();
              contentType = "image/avif";
            } else if (outputFormat === "webp") {
              outputBuffer = await pipeline.webp({ quality, effort: 4 }).toBuffer();
              contentType = "image/webp";
            } else {
              outputBuffer = await pipeline.toBuffer();
            }
          } catch (sharpErr) {
            console.error("Sharp optimization fallback:", sharpErr);
            outputBuffer = rawBuffer;
          }
        } else {
          outputBuffer = rawBuffer;
        }
        setCacheEntry(cacheKey, { buffer: outputBuffer, contentType, etag });
      }
    } else {
      const ifNoneMatch = request.headers.get("if-none-match");
      if (!shouldDownload && ifNoneMatch && ifNoneMatch === etag) {
        return new NextResponse(null, {
          status: 304,
          headers: {
            ETag: etag,
            "Cache-Control": ext === ".svg" || ext === ".gif" ? "public, max-age=31536000, immutable" : "public, max-age=3600",
          },
        });
      }
      outputBuffer = await readFile(targetPath);
    }

    const headers = new Headers();
    headers.set("Content-Type", contentType);
    headers.set("Content-Length", String(outputBuffer.length));
    headers.set("ETag", etag);
    if (isOptimizableImage) {
      headers.set("Cache-Control", "public, max-age=31536000, immutable");
      headers.set("Vary", "Accept");
    } else if (ext === ".svg" || ext === ".gif") {
      headers.set("Cache-Control", "public, max-age=31536000, immutable");
    } else {
      headers.set("Cache-Control", "public, max-age=3600");
    }

    if (shouldDownload) {
      const rawName = (requestedFilename || path.basename(targetPath))
        .replace(/[\r\n"]/g, "")
        .trim();
      const finalName = rawName.toLowerCase().endsWith(ext) || !ext ? rawName : `${rawName}${ext}`;
      const asciiFallback = finalName.replace(/[^\x20-\x7E]/g, "_").replace(/"/g, "") || `notice${ext}`;
      const encodedName = encodeURIComponent(finalName);
      headers.set(
        "Content-Disposition",
        `attachment; filename="${asciiFallback}"; filename*=UTF-8''${encodedName}`
      );
    } else {
      const baseName = path.basename(targetPath).replace(/"/g, "");
      headers.set("Content-Disposition", `inline; filename="${baseName}"`);
    }

    return new NextResponse(new Uint8Array(outputBuffer), {
      status: 200,
      headers,
    });
  } catch (error) {
    console.error("File serving error:", error);
    return NextResponse.json({ error: "Failed to load file" }, { status: 500 });
  }
}
