"use client";

import { useCallback } from "react";
import { useDropzone, FileRejection } from "react-dropzone";
import { UploadCloud, ImagePlus } from "lucide-react";
import { cn } from "@/lib/utils";

const MAX_SIZE_BYTES = 25 * 1024 * 1024;
const ACCEPTED = { "image/jpeg": [], "image/png": [], "image/webp": [] };

interface DropzoneProps {
  onFile: (file: File) => void;
  onRejected?: (message: string) => void;
  disabled?: boolean;
}

export function Dropzone({ onFile, onRejected, disabled }: DropzoneProps) {
  const onDrop = useCallback(
    (accepted: File[], rejections: FileRejection[]) => {
      if (rejections.length > 0) {
        const reason = rejections[0]?.errors[0]?.code;
        const message =
          reason === "file-too-large"
            ? "That file is over the 25MB limit."
            : reason === "file-invalid-type"
              ? "Use a JPEG, PNG, or WebP image."
              : "Couldn't accept that file.";
        onRejected?.(message);
        return;
      }
      const file = accepted[0];
      if (file) onFile(file);
    },
    [onFile, onRejected]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: ACCEPTED,
    maxSize: MAX_SIZE_BYTES,
    multiple: false,
    disabled,
  });

  return (
    <div
      {...getRootProps()}
      className={cn(
        "flex cursor-pointer flex-col items-center justify-center gap-3 rounded-sm border-2 border-dashed border-border-hairline bg-bg-panel/50 px-6 py-16 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-spectrum-cold focus-visible:ring-offset-2 focus-visible:ring-offset-bg-base",
        isDragActive && "border-spectrum-cold bg-spectrum-cold/5",
        disabled && "cursor-not-allowed opacity-50"
      )}
    >
      <input {...getInputProps()} />
      {isDragActive ? (
        <UploadCloud size={28} className="text-spectrum-cold" />
      ) : (
        <ImagePlus size={28} className="text-text-tertiary" />
      )}
      <div>
        <p className="text-sm text-text-primary">
          {isDragActive ? "Drop the image to analyze" : "Drag and drop an image, or click to browse"}
        </p>
        <p className="mt-1 font-mono text-[11px] text-text-tertiary">
          JPEG, PNG, or WebP · up to 25MB · or paste (Ctrl/Cmd+V)
        </p>
      </div>
    </div>
  );
}
