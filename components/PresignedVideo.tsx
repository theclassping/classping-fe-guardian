"use client";

import { Play } from "lucide-react";
import { useState, type ComponentProps } from "react";
import { useRefreshExpiredMedia } from "@/components/useRefreshExpiredMedia";

type PresignedVideoProps = Omit<ComponentProps<"video">, "src" | "children"> & {
  src: string;
  /** A muted still of the first frame without controls, for thumbnails. */
  preview?: boolean;
  label: string;
};

/**
 * A video from a presigned URL. An expired URL refreshes the page data like a photo does;
 * a format the browser cannot play (MOV on Chrome or Android, for example) shows a link
 * to open the file instead of a broken player. A new URL resets the failure.
 */
export default function PresignedVideo({ src, preview = false, label, className, onError, ...props }: PresignedVideoProps) {
  const refreshExpired = useRefreshExpiredMedia();
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  if (failedSrc === src) {
    if (preview) return <span className={`video-fallback preview ${className ?? ""}`} aria-label={label}><Play aria-hidden="true" /></span>;
    return (
      <span className={`video-fallback ${className ?? ""}`} role="note">
        <Play aria-hidden="true" />
        <span>Video tidak dapat diputar di browser ini.</span>
        <a href={src} target="_blank" rel="noreferrer">Buka video</a>
      </span>
    );
  }
  return (
    <video
      {...props}
      key={src}
      className={className}
      // The fragment asks browsers that only load metadata to still paint the first frame.
      src={preview ? `${src}#t=0.1` : src}
      aria-label={label}
      playsInline
      preload="metadata"
      controls={!preview}
      muted={preview || props.muted}
      onError={(event) => {
        onError?.(event);
        setFailedSrc(src);
        refreshExpired();
      }}
    />
  );
}
