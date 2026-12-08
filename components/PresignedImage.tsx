"use client";

import type { ComponentProps } from "react";
import { useRefreshExpiredMedia } from "@/components/useRefreshExpiredMedia";

export default function PresignedImage({ onError, alt, ...props }: ComponentProps<"img">) {
  const refreshExpired = useRefreshExpiredMedia();
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      {...props}
      alt={alt}
      onError={(event) => {
        onError?.(event);
        refreshExpired();
      }}
    />
  );
}
