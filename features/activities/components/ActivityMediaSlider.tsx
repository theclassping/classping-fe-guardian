"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import ActivityMediaItem from "@/features/activities/components/ActivityMedia";
import type { ActivityMedia } from "@/features/activities/visibility";

export default function ActivityMediaSlider({ media, emoji, title }: { media?: ActivityMedia[]; emoji: string; title: string }) {
  const [index, setIndex] = useState(0);
  const items = media ?? [];
  const total = Math.max(1, items.length);
  const current = items[index];
  return <div className={`detail-media-slider${current?.kind === "video" ? " is-video" : ""}`}>
    {current ? <ActivityMediaItem key={current.url} item={current} alt={`${title} ${index + 1}`} /> : <span className="detail-media-fallback">{emoji}</span>}
    {total > 1 && <><button type="button" aria-label="Media sebelumnya" onClick={() => setIndex((value) => (value - 1 + total) % total)}><ChevronLeft /></button><button type="button" aria-label="Media berikutnya" onClick={() => setIndex((value) => (value + 1) % total)}><ChevronRight /></button><span className="detail-media-counter">{index + 1}/{total}</span></>}
  </div>;
}
