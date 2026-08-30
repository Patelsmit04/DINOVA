"use client";

import { useState } from "react";
import { Upload, X, Loader2 } from "lucide-react";
import { toast } from "sonner";

interface ImageUploadProps {
  value: string | null;
  onChange: (url: string | null) => void;
  label?: string;
}

/**
 * Automatically downscale and compress images client-side before upload
 * to ensure fast uploads, tiny payloads, and prevent Vercel / serverless limits.
 */
async function compressImageClient(file: File, maxDim = 900, quality = 0.85): Promise<File> {
  // SVGs and GIFs should not be drawn to canvas to preserve vectors & animations
  if (file.type === "image/svg+xml" || file.type === "image/gif") {
    return file;
  }

  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        let width = img.width;
        let height = img.height;

        // Scale proportionally if larger than maxDim
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(file);
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);

        const outputMime = file.type === "image/png" ? "image/png" : "image/webp";
        canvas.toBlob(
          (blob) => {
            if (blob && blob.size < file.size) {
              const ext = outputMime === "image/png" ? ".png" : ".webp";
              const newName = file.name.replace(/\.[^/.]+$/, "") + ext;
              const compressedFile = new File([blob], newName, {
                type: outputMime,
                lastModified: Date.now(),
              });
              resolve(compressedFile);
            } else {
              resolve(file);
            }
          },
          outputMime,
          quality
        );
      };
      img.onerror = () => resolve(file);
    };
    reader.onerror = () => resolve(file);
  });
}

export function ImageUpload({ value, onChange, label = "Upload Image" }: ImageUploadProps) {
  const [loading, setLoading] = useState(false);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate type
    if (!file.type.startsWith("image/")) {
      toast.error("Please select a valid image file (PNG, JPG, or WEBP).");
      return;
    }

    setLoading(true);

    try {
      // 1. Client-side compress large camera/phone photos
      const processedFile = await compressImageClient(file);

      // 2. Advise user if file is still over 2MB
      if (processedFile.size > 2 * 1024 * 1024) {
        toast.error("Image size is over 2MB. Please select an image with smaller dimensions.");
        setLoading(false);
        return;
      }

      const formData = new FormData();
      formData.append("file", processedFile);

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(data.error || "Failed to upload image. Please try a smaller image under 2MB.");
      }

      onChange(data.url);
      toast.success("Image uploaded successfully");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to upload image. Please reduce the logo/image size (under 2MB)."
      );
    } finally {
      setLoading(false);
      // Reset input value so re-uploading the same file works
      e.target.value = "";
    }
  }

  function removeImage() {
    onChange(null);
  }

  return (
    <div className="space-y-2">
      <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block">{label}</label>
      
      {value ? (
        <div className="flex items-center gap-4">
          <div className="relative size-28 rounded-2xl border overflow-hidden shadow-sm bg-muted/20 shrink-0">
            <img
              src={value}
              alt="Uploaded image"
              className="size-full object-cover"
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = "none";
              }}
            />
            <button
              type="button"
              onClick={removeImage}
              className="absolute top-1.5 right-1.5 p-1 bg-destructive/90 text-destructive-foreground hover:bg-destructive rounded-full shadow-md transition-colors"
              title="Remove image"
              aria-label="Remove image"
            >
              <X className="size-3.5" />
            </button>
          </div>
          <div className="flex flex-col gap-2">
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border bg-background hover:bg-muted text-xs font-semibold cursor-pointer transition-colors shadow-sm">
              <Upload className="size-3.5" />
              <span>Change Image</span>
              <input
                type="file"
                accept="image/*"
                disabled={loading}
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
            <button
              type="button"
              onClick={removeImage}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-destructive hover:bg-destructive/10 transition-colors"
            >
              <X className="size-3.5" />
              <span>Remove Image</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-4">
          <label className="flex flex-col items-center justify-center size-28 rounded-2xl border-2 border-dashed border-muted-foreground/30 hover:border-primary/50 cursor-pointer transition-colors bg-muted/10 dark:bg-input/20">
            {loading ? (
              <Loader2 className="size-6 animate-spin text-primary" />
            ) : (
              <>
                <Upload className="size-6 text-muted-foreground mb-1" />
                <span className="text-xs font-medium text-muted-foreground">Upload file</span>
              </>
            )}
            <input
              type="file"
              accept="image/*"
              disabled={loading}
              onChange={handleFileChange}
              className="hidden"
            />
          </label>
          <div className="text-xs text-muted-foreground space-y-0.5">
            <p className="font-medium text-foreground">Upload a PNG, JPG, or WEBP.</p>
            <p>Recommended: Max 2MB (auto-compressed).</p>
          </div>
        </div>
      )}
    </div>
  );
}
