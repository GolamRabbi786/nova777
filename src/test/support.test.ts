import { describe, expect, it } from "vitest";
import {
  SUPPORT_MESSAGE_MAX,
  SUPPORT_WHATSAPP_URL,
  normalizeSupportSubject,
  supportMessageError,
} from "@/lib/support";

describe("support messaging", () => {
  it("uses the owner's WhatsApp number in international format", () => {
    expect(SUPPORT_WHATSAPP_URL).toBe("https://wa.me/8801980276132");
  });

  it("rejects an empty or whitespace-only message", () => {
    expect(supportMessageError("   ")).toBe("Write a message before sending.");
  });

  it("accepts a trimmed non-empty message", () => {
    expect(supportMessageError("  My game will not open.  ")).toBeNull();
  });

  it("allows exactly 2,000 characters and rejects more", () => {
    expect(supportMessageError("a".repeat(SUPPORT_MESSAGE_MAX))).toBeNull();
    expect(supportMessageError("a".repeat(SUPPORT_MESSAGE_MAX + 1))).toBe(
      "Message must be 2,000 characters or less.",
    );
  });

  it("uses a default subject and enforces the subject limit", () => {
    expect(normalizeSupportSubject("  ")).toBe("General support");
    expect(() => normalizeSupportSubject("a".repeat(121))).toThrow(
      "Subject must be 120 characters or less.",
    );
  });
});
