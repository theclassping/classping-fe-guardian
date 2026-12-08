"use client";

import { useRouter } from "next/navigation";
import { useCallback } from "react";

// Presigned media URLs can reach the browser with as little as ten minutes left.
// When one has expired (403), refresh the page data to get fresh URLs. Refreshes
// are spaced out, and shared by photos and videos, so media that is genuinely
// missing or unplayable cannot cause a loop.
const REFRESH_COOLDOWN_MS = 60_000;
let lastRefreshAt = 0;

export function useRefreshExpiredMedia() {
  const router = useRouter();
  return useCallback(() => {
    if (Date.now() - lastRefreshAt < REFRESH_COOLDOWN_MS) return;
    lastRefreshAt = Date.now();
    router.refresh();
  }, [router]);
}
