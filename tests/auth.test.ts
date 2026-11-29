import { describe, expect, it } from "vitest";
import {
  buildSessionCookie,
  createAdminToken,
  isAuthConfigured,
  safeEqual,
  validateAdminCredentials,
  verifyAdminToken,
} from "../server/auth";

const TEST_ENV = {
  ADMIN_USERNAME: "michael",
  ADMIN_PASSWORD: "SuperSecretPassword123!",
  AUTH_SECRET: "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef",
};

describe("auth helpers", () => {
  it("fails closed when secrets are missing", async () => {
    expect(isAuthConfigured({})).toBe(false);
    expect(validateAdminCredentials("michael", "anything", {})).toBe(false);
    await expect(createAdminToken("michael", {})).rejects.toThrow();
    expect(await verifyAdminToken("a.b", {})).toBeNull();
  });

  it("validates credentials case-insensitively on username and strictly on password", () => {
    expect(validateAdminCredentials("Michael", "SuperSecretPassword123!", TEST_ENV)).toBe(true);
    expect(validateAdminCredentials("michael", "wrong", TEST_ENV)).toBe(false);
    expect(validateAdminCredentials("other", "SuperSecretPassword123!", TEST_ENV)).toBe(false);
  });

  it("issues and verifies HMAC session tokens and rejects tampering", async () => {
    const token = await createAdminToken("michael", TEST_ENV);
    const verified = await verifyAdminToken(token, TEST_ENV);
    expect(verified).toEqual({ username: "michael", role: "admin" });

    const parts = token.split(".");
    const tampered = `${parts[0]}.tamperedSig`;
    expect(await verifyAdminToken(tampered, TEST_ENV)).toBeNull();
  });

  it("builds HttpOnly Secure cookies on https and omits Secure on localhost", () => {
    const prod = buildSessionCookie("abc.def", "https://quotes.mitrixo.com/api/auth");
    expect(prod).toContain("HttpOnly");
    expect(prod).toContain("SameSite=Lax");
    expect(prod).toContain("Secure");

    const local = buildSessionCookie("abc.def", "http://localhost:8788/api/auth");
    expect(local).toContain("HttpOnly");
    expect(local).not.toContain("Secure");
  });

  it("safeEqual checks exact equality", () => {
    expect(safeEqual("abc", "abc")).toBe(true);
    expect(safeEqual("abc", "abd")).toBe(false);
    expect(safeEqual("abc", "abcd")).toBe(false);
  });
});
