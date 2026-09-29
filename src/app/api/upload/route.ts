import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { writeFile, mkdir } from "fs/promises";
import { join } from "path";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    
    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    // Validate MIME type & file extension strictly
    const allowedMimeTypes = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/svg+xml"];
    const originalName = file.name || "upload.png";
    const extension = (originalName.split(".").pop() || "").toLowerCase();
    const allowedExtensions = ["jpg", "jpeg", "png", "webp", "gif", "svg"];

    if (!allowedMimeTypes.includes(file.type) || !allowedExtensions.includes(extension)) {
      return NextResponse.json(
        { error: "Invalid file type. Only JPG, PNG, WEBP, GIF, and SVG images are allowed." },
        { status: 400 }
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Limit buffer size on server (5MB hard cap)
    if (buffer.length > 5 * 1024 * 1024) {
      return NextResponse.json(
        { error: "File size exceeds 5MB limit. Please compress or resize your image." },
        { status: 400 }
      );
    }

    // Verify magic bytes / file signature to prevent extension spoofing
    const isValidSignature = validateImageSignature(buffer, extension);
    if (!isValidSignature) {
      return NextResponse.json(
        { error: "Corrupted or invalid image file content." },
        { status: 400 }
      );
    }

    // Sanitize SVG against Stored XSS
    let finalBuffer = buffer;
    if (extension === "svg" || file.type === "image/svg+xml") {
      const svgText = buffer.toString("utf-8");
      if (/<script|javascript:|onload=|onerror=|onclick=/i.test(svgText)) {
        return NextResponse.json(
          { error: "Unsafe SVG content detected. Embedded scripts are not permitted." },
          { status: 400 }
        );
      }
    }

    // Try saving to disk (local dev/self-hosted environment)
    try {
      const isVercel = process.env.VERCEL === "1" || Boolean(process.env.AWS_LAMBDA_FUNCTION_NAME);
      if (isVercel) {
        const mimeType = file.type || "image/png";
        const base64Url = `data:${mimeType};base64,${finalBuffer.toString("base64")}`;
        return NextResponse.json({ url: base64Url });
      }

      const uploadDir = join(process.cwd(), "public", "uploads");
      await mkdir(uploadDir, { recursive: true });

      const safeExtension = ["jpg", "jpeg", "png", "webp", "gif", "svg"].includes(extension) ? extension : "png";
      const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
      const filename = `${uniqueSuffix}.${safeExtension}`;
      const filePath = join(uploadDir, filename);

      await writeFile(filePath, finalBuffer);
      return NextResponse.json({ url: `/uploads/${filename}` });
    } catch {
      const mimeType = file.type || "image/png";
      const base64Url = `data:${mimeType};base64,${finalBuffer.toString("base64")}`;
      return NextResponse.json({ url: base64Url });
    }
  } catch (error) {
    console.error("Upload error:", error);
    return NextResponse.json(
      { error: "Failed to process image. Please try a smaller image under 2MB." },
      { status: 500 }
    );
  }
}

function validateImageSignature(buffer: Buffer, extension: string): boolean {
  if (buffer.length < 4) return false;

  // PNG: 89 50 4E 47
  if (extension === "png") {
    return buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4E && buffer[3] === 0x47;
  }
  // JPEG / JPG: FF D8 FF
  if (extension === "jpg" || extension === "jpeg") {
    return buffer[0] === 0xFF && buffer[1] === 0xD8 && buffer[2] === 0xFF;
  }
  // GIF: GIF87a or GIF89a (47 49 46 38)
  if (extension === "gif") {
    return buffer[0] === 0x47 && buffer[1] === 0x49 && buffer[2] === 0x46 && buffer[3] === 0x38;
  }
  // WEBP: RIFF....WEBP (52 49 46 46 .... 57 45 42 50)
  if (extension === "webp") {
    if (buffer.length < 12) return false;
    const isRiff = buffer[0] === 0x52 && buffer[1] === 0x49 && buffer[2] === 0x46 && buffer[3] === 0x46;
    const isWebp = buffer[8] === 0x57 && buffer[9] === 0x45 && buffer[10] === 0x42 && buffer[11] === 0x50;
    return isRiff && isWebp;
  }
  // SVG: Must contain <svg
  if (extension === "svg") {
    const text = buffer.subarray(0, Math.min(buffer.length, 1024)).toString("utf-8").toLowerCase();
    return text.includes("<svg") || text.includes("<?xml");
  }

  return false;
}
