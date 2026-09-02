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

    // Validate MIME type & file extension
    const allowedMimeTypes = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/svg+xml"];
    const originalName = file.name || "upload.png";
    const extension = (originalName.split(".").pop() || "").toLowerCase();
    const allowedExtensions = ["jpg", "jpeg", "png", "webp", "gif", "svg"];

    if (!allowedMimeTypes.includes(file.type) && !allowedExtensions.includes(extension)) {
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

    // Try saving to disk (local dev/self-hosted environment)
    try {
      const isVercel = process.env.VERCEL === "1" || Boolean(process.env.AWS_LAMBDA_FUNCTION_NAME);
      if (isVercel) {
        // On Vercel, public directory is read-only at runtime and static files must exist at build time.
        // Return compressed Data URI so the image is directly stored & rendered without 404s
        const mimeType = file.type || "image/png";
        const base64Url = `data:${mimeType};base64,${buffer.toString("base64")}`;
        return NextResponse.json({ url: base64Url });
      }

      const uploadDir = join(process.cwd(), "public", "uploads");
      await mkdir(uploadDir, { recursive: true });

      const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
      const filename = `${uniqueSuffix}.${extension || "png"}`;
      const filePath = join(uploadDir, filename);

      await writeFile(filePath, buffer);
      return NextResponse.json({ url: `/uploads/${filename}` });
    } catch {
      // In serverless / read-only environments (e.g. Vercel), fall back to base64 Data URI
      const mimeType = file.type || "image/png";
      const base64Url = `data:${mimeType};base64,${buffer.toString("base64")}`;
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
