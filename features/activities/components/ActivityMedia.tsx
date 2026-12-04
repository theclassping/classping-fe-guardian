"use client";

import { Play } from "lucide-react";
import PresignedImage from "@/components/PresignedImage";
import PresignedVideo from "@/components/PresignedVideo";
import type { ActivityMedia } from "@/features/activities/visibility";

/** One photo or video of an activity. `preview` renders a still with a play badge, for thumbnails and links. */
export default function ActivityMediaItem({ item, alt, className, preview = false }: { item: ActivityMedia; alt: string; className?: string; preview?: boolean }) {
  if (item.kind === "image") return <PresignedImage className={className} src={item.url} alt={alt} />;
  if (!preview) return <PresignedVideo className={className} src={item.url} label={alt || "Video aktivitas"} />;
  return <>
    <PresignedVideo className={className} src={item.url} label={alt || "Video aktivitas"} preview tabIndex={-1} />
    <span className="media-play-badge" aria-hidden="true"><Play /></span>
  </>;
}

