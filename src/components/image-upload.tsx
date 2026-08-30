"use client";

import { useState } from "react";
import { Upload, X, Loader2 } from "lucide-react";
import { toast } from "sonner";

interface ImageUploadProps {
  value: string | null;
  onChange: (url: string | null) => void;
  label?: string;
}

export function ImageUpload({ value, onChange, label = "Upload Image" }: ImageUploadProps) {
  const [loading, setLoading] = useState(false);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate type and size (limit to 2MB)
    if (!file.type.startsWith("image/")) {
      toast.error("Please upload an image file");
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      toast.error("Image must be smaller than 2MB");
      return;
    }

    setLoading(true);
    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) throw new Error();
      const data = await res.json();
      onChange(data.url);
      toast.success("Image uploaded successfully");
    } catch {
      toast.error("Failed to upload image");
    } finally {
      setLoading(false);
    }
  }

  function removeImage() {
    onChange(null);
  }

  return (
    <div className="space-y-2">
      <label className="text-sm font-medium block">{label}</label>
      
      {value ? (
        <div className="flex items-center gap-4">
          <div className="relative size-28 rounded-xl border overflow-hidden shadow-sm bg-muted/20 shrink-0">
            <img
              src={value}
              alt="Uploaded image"
              className="size-full object-cover"
              onError={(e) => {
                // Handle broken image links gracefully
                (e.target as HTMLImageElement).style.display = 'none';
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
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border bg-background hover:bg-muted text-xs font-semibold cursor-pointer transition-colors shadow-sm">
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
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-destructive hover:bg-destructive/10 transition-colors"
            >
              <X className="size-3.5" />
              <span>Remove Image</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-4">
          <label className="flex flex-col items-center justify-center size-28 rounded-xl border-2 border-dashed border-muted-foreground/30 hover:border-primary/50 cursor-pointer transition-colors bg-muted/10 dark:bg-input/20">
            {loading ? (
              <Loader2 className="size-6 animate-spin text-muted-foreground" />
            ) : (
              <>
                <Upload className="size-6 text-muted-foreground mb-1" />
                <span className="text-xs text-muted-foreground">Upload file</span>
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
          <div className="text-xs text-muted-foreground">
            <p>Upload a PNG or JPG file.</p>
            <p>Recommended size: Max 2MB.</p>
          </div>
        </div>
      )}
    </div>
  );
}
