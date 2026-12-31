import assert from "node:assert/strict";
import test from "node:test";
import { manageableRoleSchema, organizationSchema } from "../src/server/auth/organization-schema";

test("organization schema trims name and accepts lowercase hyphenated slugs", () => {
  const parsed = organizationSchema.parse({ name: "  Acme Studio  ", slug: "acme-studio-2" });
  assert.equal(parsed.name, "Acme Studio");
  assert.equal(parsed.slug, "acme-studio-2");
});

test("organization schema rejects invalid slugs and blank names", () => {
  assert.equal(organizationSchema.safeParse({ name: "Acme", slug: "Acme Studio" }).success, false);
  assert.equal(organizationSchema.safeParse({ name: "Acme", slug: "-acme" }).success, false);
  assert.equal(organizationSchema.safeParse({ name: "   ", slug: "acme" }).success, false);
});

test("manageable member roles exclude owner (ownership changes require transfer)", () => {
  assert.equal(manageableRoleSchema.safeParse("admin").success, true);
  assert.equal(manageableRoleSchema.safeParse("member").success, true);
  assert.equal(manageableRoleSchema.safeParse("owner").success, false);
});
