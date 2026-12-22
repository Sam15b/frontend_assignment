import { describe, expect, it } from "vitest";
import { loginSchema, normalisePhone, postLoginPath, registerSchema, resetPasswordSchema } from "../validators";

describe("validators", () => {
  it("normalises phone numbers", () => {
    expect(normalisePhone("+91 98765-43210")).toBe("+919876543210");
    expect(normalisePhone("919876543210")).toBe("+919876543210");
    expect(normalisePhone("  ")).toBe("");
  });

  it("validates register data", () => {
    const base = { first_name: "Asha", last_name: "", email: "a@b.co", password: "longenough", phone_number: "" };
    expect(registerSchema.safeParse(base).success).toBe(true);
    expect(registerSchema.safeParse({ ...base, phone_number: "98765" }).success).toBe(false);
    expect(registerSchema.safeParse({ ...base, phone_number: "91 98765 43210" }).success).toBe(true);
    expect(registerSchema.safeParse({ ...base, password: "short" }).success).toBe(false);
  });

  it("requires login fields", () => {
    expect(loginSchema.safeParse({ email: "x", password: "" }).success).toBe(false);
  });

  it("checks the password confirmation", () => {
    const result = resetPasswordSchema.safeParse({ new_password: "longenough", confirm: "different" });
    expect(result.success).toBe(false);
  });

  it("picks a safe post-login path", () => {
    expect(postLoginPath("/shop", false)).toBe("/shop");
    expect(postLoginPath("//evil.com", false)).toBe("/dashboard");
    expect(postLoginPath("https://evil.com", true)).toBe("/admin/notifications");
    expect(postLoginPath(null, true)).toBe("/admin/notifications");
  });
});
