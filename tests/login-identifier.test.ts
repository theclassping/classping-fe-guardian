import { describe, expect, it } from "vitest";
import { parseLoginIdentifier } from "@/features/auth/login-identifier";

describe("parseLoginIdentifier", () => {
  it("treats input with an @ as an email", () => {
    expect(parseLoginIdentifier("  parent@example.com ")).toEqual({ email: "parent@example.com" });
  });

  it("sends phone numbers without separators", () => {
    expect(parseLoginIdentifier("0812-3456 7890")).toEqual({ phone_number: "081234567890" });
    expect(parseLoginIdentifier("+62 812 3456 7890")).toEqual({ phone_number: "+6281234567890" });
  });

  it("rejects input that is neither", () => {
    expect(parseLoginIdentifier("")).toBeNull();
    expect(parseLoginIdentifier("parent")).toBeNull();
    expect(parseLoginIdentifier("12345")).toBeNull();
  });
});
