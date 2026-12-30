import assert from "node:assert/strict";
import test from "node:test";
import { credentialsSchema, registrationSchema } from "../src/server/auth/credentials-schema";

test("credentials normalize email addresses and accept strong passwords", () => {
  const parsed = credentialsSchema.safeParse({ email: " User@Example.com ", password: "a-long-password-123" });
  assert.equal(parsed.success, true);
  if (parsed.success) assert.equal(parsed.data.email, "user@example.com");
});

test("credentials reject short passwords and malformed email addresses", () => {
  assert.equal(credentialsSchema.safeParse({ email: "not-an-email", password: "short" }).success, false);
});

test("credentials reject passwords exceeding bcrypt's 72-byte limit", () => {
  assert.equal(credentialsSchema.safeParse({ email: "user@example.com", password: "é".repeat(37) }).success, false);
});

test("registration requires a display name", () => {
  assert.equal(registrationSchema.safeParse({ email: "user@example.com", password: "a-long-password-123" }).success, false);
});
