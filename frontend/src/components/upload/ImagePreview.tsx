"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { formatBytes } from "@/lib/utils";

interface Dimensions {
  width: number;
  height: number;
}

interface ImagePreviewProps {
  file: File;
  onRemove?: () => void;
  removable?: boolean;
}

export function ImagePreview({ file, onRemove, removable = true }: ImagePreviewProps) {
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [dimensions, setDimensions] = useState<Dimensions | null>(null);

  useEffect(() => {
    const url = URL.createObjectURL(file);
    setObjectUrl(url);
    setDimensions(null);

    const img = new Image();
    img.onload = () => setDimensions({ width: img.naturalWidth, height: img.naturalHeight });
    img.src = url;

    return () => URL.revokeObjectURL(url);
  }, [file]);

  return (
    <div className="overflow-hidden rounded-sm border border-border-hairline bg-bg-panel">
      <div className="relative aspect-video w-full bg-bg-raised">
        {objectUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={objectUrl} alt={file.name} className="h-full w-full object-contain" />
        )}
        {removable && onRemove && (
          <button
            type="button"
            onClick={onRemove}
            aria-label="Remove image"
            className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-bg-base/80 text-text-secondary backdrop-blur hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-spectrum-cold"
          >
            <X size={14} />
          </button>
        )}
      </div>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-1.5 border-t border-border-hairline p-4 font-mono text-[11px] sm:grid-cols-4">
        <MetaField label="name" value={file.name} truncate />
        <MetaField label="size" value={formatBytes(file.size)} />
        <MetaField label="type" value={file.type || "unknown"} />
        <MetaField label="dimensions" value={dimensions ? `${dimensions.width}×${dimensions.height}` : "…"} />
      </dl>
    </div>
  );
}

function MetaField({ label, value, truncate }: { label: string; value: string; truncate?: boolean }) {
  return (
    <div className="min-w-0">
      <dt className="text-text-tertiary">{label}</dt>
      <dd className={`text-text-secondary ${truncate ? "truncate" : ""}`} title={truncate ? value : undefined}>
        {value}
      </dd>
    </div>
  );
}
