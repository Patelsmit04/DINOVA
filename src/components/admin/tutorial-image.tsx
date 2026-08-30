"use client";

import { useState } from "react";
import { Image as ImageIcon, UploadCloud } from "lucide-react";

interface TutorialImageProps {
  filename: string;
  alt: string;
}

export function TutorialImage({ filename, alt }: TutorialImageProps) {
  const [error, setError] = useState(false);

  if (error) {
    return (
      <div className="w-full aspect-video bg-muted/30 border-2 border-dashed rounded-2xl flex flex-col items-center justify-center text-center p-6 my-6 transition-all hover:bg-muted/50">
        <div className="size-16 rounded-full bg-primary/10 flex items-center justify-center text-primary mb-4">
          <UploadCloud className="size-8" />
        </div>
        <h3 className="font-semibold text-lg mb-1">Missing Screenshot</h3>
        <p className="text-muted-foreground text-sm max-w-sm mb-4">
          To display an image here, please take a screenshot of your web app and save it to your project folder at:
        </p>
        <code className="px-3 py-1.5 bg-muted rounded-lg text-sm font-mono text-primary font-bold border shadow-sm">
          public/tutorial/{filename}
        </code>
      </div>
    );
  }

  return (
    <div className="my-6 rounded-2xl border shadow-sm overflow-hidden bg-muted/10">
      <img
        src={`/tutorial/${filename}`}
        alt={alt}
        className="w-full h-auto object-cover"
        onError={() => setError(true)}
      />
    </div>
  );
}
