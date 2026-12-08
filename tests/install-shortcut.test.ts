import { describe, expect, it } from "vitest";
import { INSTALL_SNOOZE_MS, installGuide, isInstallSnoozed } from "@/lib/installShortcut";

const ANDROID = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36";
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15";
const WINDOWS = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36";
const INSTAGRAM = `${IPHONE} Instagram 350.0.0.0`;

const env = (userAgent: string, extra: Partial<{ maxTouchPoints: number; standalone: boolean }> = {}) => ({
  userAgent,
  maxTouchPoints: 5,
  standalone: false,
  ...extra,
});

describe("home-screen shortcut invitation", () => {
  it("invites phones with the guide their browser supports", () => {
    expect(installGuide(env(ANDROID))).toBe("android");
    expect(installGuide(env(IPHONE))).toBe("ios");
  });

  it("treats a touch-screen Mac user agent as an iPad", () => {
    expect(installGuide(env(MAC, { maxTouchPoints: 5 }))).toBe("ios");
    expect(installGuide(env(MAC, { maxTouchPoints: 0 }))).toBeNull();
  });

  it("stays quiet on desktop computers", () => {
    expect(installGuide(env(WINDOWS, { maxTouchPoints: 0 }))).toBeNull();
  });

  it("stays quiet once the portal runs from the home screen", () => {
    expect(installGuide(env(ANDROID, { standalone: true }))).toBeNull();
    expect(installGuide(env(IPHONE, { standalone: true }))).toBeNull();
  });

  it("sends in-app browsers to the real browser first", () => {
    expect(installGuide(env(INSTAGRAM))).toBe("in-app");
    expect(installGuide(env(ANDROID.replace("Pixel 8)", "Pixel 8; wv)")))).toBe("in-app");
  });

  it("keeps a dismissed invitation away for two weeks only", () => {
    const now = 1_800_000_000_000;
    expect(isInstallSnoozed(null, now)).toBe(false);
    expect(isInstallSnoozed("not-a-date", now)).toBe(false);
    expect(isInstallSnoozed(String(now - 60_000), now)).toBe(true);
    expect(isInstallSnoozed(String(now - INSTALL_SNOOZE_MS - 1), now)).toBe(false);
  });
});
