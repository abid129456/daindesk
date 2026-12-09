
import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { requireAdminAction } from "@/lib/auth-helpers";
import { cloudinary } from "@/lib/cloudinary";
import { isRateLimited } from "@/server/services/security/rate-limit.service";

export const runtime = "nodejs";

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const MAX_REQUEST_SIZE = MAX_FILE_SIZE + 64 * 1024;

const ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

async function readRequestBodyWithinLimit(
  request: Request,
  maxBytes: number
): Promise<Buffer | null> {
  if (!request.body) return null;
  const reader = request.body.getReader();
  const chunks: Buffer[] = [];
  let totalBytes = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    totalBytes += value.byteLength;
    if (totalBytes > maxBytes) {
      await reader.cancel();
      return null;
    }
    chunks.push(Buffer.from(value));
  }

  return Buffer.concat(chunks, totalBytes);
}

export async function POST(request: Request) {
  try {
    // Only active Admin can upload
    await requireAdminAction();

    const origin = request.headers.get("origin");
    if (origin) {
      let requestOrigin = "";
      try {
        requestOrigin = new URL(origin).origin;
      } catch {
        return NextResponse.json(
          { success: false, message: "Invalid request origin." },
          { status: 403 }
        );
      }
      if (requestOrigin !== new URL(request.url).origin) {
        return NextResponse.json(
          { success: false, message: "Cross-origin uploads are not allowed." },
          { status: 403 }
        );
      }
    }

    if (
      await isRateLimited({
        headers: request.headers,
        scope: "admin-menu-image-upload",
        limit: 20,
        windowMs: 60 * 60 * 1000,
      })
    ) {
      return NextResponse.json(
        { success: false, message: "Too many image uploads. Try again later." },
        { status: 429 }
      );
    }

    const contentLength = Number(request.headers.get("content-length"));
    if (Number.isFinite(contentLength) && contentLength > MAX_REQUEST_SIZE) {
      return NextResponse.json(
        { success: false, message: "Image upload request is too large." },
        { status: 413 }
      );
    }

    const requestBody = await readRequestBodyWithinLimit(request, MAX_REQUEST_SIZE);
    if (!requestBody) {
      return NextResponse.json(
        { success: false, message: "Image upload request is too large or empty." },
        { status: 413 }
      );
    }
    const formHeaders = new Headers(request.headers);
    formHeaders.delete("content-length");
    formHeaders.delete("transfer-encoding");
    const boundedRequest = new Request(request.url, {
      method: "POST",
      headers: formHeaders,
      body: new Uint8Array(requestBody),
    });
    const formData = await boundedRequest.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { success: false, message: "Image file is required." },
        { status: 400 }
      );
    }

    if (!ALLOWED_TYPES.includes(file.type)) {
      return NextResponse.json(
        {
          success: false,
          message: "Only JPEG, PNG and WebP images are allowed.",
        },
        { status: 400 }
      );
    }

    if (file.size === 0 || file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        {
          success: false,
          message: "Image must be 5 MB or smaller.",
        },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());

    // Verify actual file signature
    const isJpeg =
      buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;

    const isPng =
      buffer.subarray(0, 8).equals(
        Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
      );

    const isWebp =
      buffer.toString("ascii", 0, 4) === "RIFF" &&
      buffer.toString("ascii", 8, 12) === "WEBP";

    const validSignature =
      (file.type === "image/jpeg" && isJpeg) ||
      (file.type === "image/png" && isPng) ||
      (file.type === "image/webp" && isWebp);

    if (!validSignature) {
      return NextResponse.json(
        { success: false, message: "Invalid image file." },
        { status: 400 }
      );
    }

    const result = await new Promise<{
      secure_url: string;
      public_id: string;
      format: string;
      width: number;
      height: number;
    }>((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: "dinedesk/menu-items",
          public_id: randomUUID(),
          resource_type: "image",
          allowed_formats: ["jpg", "jpeg", "png", "webp"],
          transformation: [
            { quality: "auto", fetch_format: "auto" },
          ],
        },
        (error, uploadResult) => {
          if (error || !uploadResult) {
            reject(error ?? new Error("Image upload failed."));
            return;
          }

          resolve({
            secure_url: uploadResult.secure_url,
            public_id: uploadResult.public_id,
            format: uploadResult.format,
            width: uploadResult.width,
            height: uploadResult.height,
          });
        }
      );

      uploadStream.end(buffer);
    });

    return NextResponse.json({
      success: true,
      message: "Image uploaded successfully.",
      data: result,
    });
  } catch (error) {
    console.error("Menu image upload failed:", error);

    const message =
      error instanceof Error ? error.message : "Image upload failed.";

    const unauthorized =
      message.includes("Unauthorized") ||
      message.includes("privileges");

    return NextResponse.json(
      {
        success: false,
        message: unauthorized
          ? "You are not authorized to upload images."
          : "Image upload failed. Please try again.",
      },
      { status: unauthorized ? 403 : 500 }
    );
  }
}
