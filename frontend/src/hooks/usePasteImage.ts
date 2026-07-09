"use client";

import { useEffect } from "react";

/** Listens for Ctrl/Cmd+V image paste anywhere on the page while `enabled`,
 * so "paste image" works without requiring focus inside the dropzone itself
 * — matches how paste-to-upload works in most image tools. */
export function usePasteImage(onImage: (file: File) => void, enabled = true) {
  useEffect(() => {
    if (!enabled) return;

    function handlePaste(e: ClipboardEvent) {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith("image/")) {
          const file = item.getAsFile();
          if (file) {
            onImage(file);
            e.preventDefault();
          }
          break;
        }
      }
    }

    window.addEventListener("paste", handlePaste);
    return () => window.removeEventListener("paste", handlePaste);
  }, [onImage, enabled]);
}
