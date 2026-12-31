import assert from "node:assert/strict";
import test from "node:test";
import {
  createProjectSchema,
  projectStatusSchema,
  updateProjectSchema,
} from "../src/server/projects/project-store";

test("create project schema trims and enforces name and description limits", () => {
  const parsed = createProjectSchema.parse({ name: "  My project  ", description: "  Hello  " });
  assert.deepEqual(parsed, { name: "My project", description: "Hello" });

  assert.equal(createProjectSchema.safeParse({ name: "   " }).success, false);
  assert.equal(createProjectSchema.safeParse({ name: "a".repeat(121) }).success, false);
  assert.equal(createProjectSchema.safeParse({ name: "ok", description: "a".repeat(10_001) }).success, false);
  assert.equal(createProjectSchema.safeParse({ name: "ok", description: "a".repeat(10_000) }).success, true);
});

test("update project schema requires at least one valid field and restricts status", () => {
  assert.equal(updateProjectSchema.safeParse({}).success, false);
  assert.equal(updateProjectSchema.safeParse({ status: "deleted" }).success, false);
  assert.equal(updateProjectSchema.safeParse({ status: "archived" }).success, true);
  assert.equal(updateProjectSchema.safeParse({ name: "  Renamed  " }).success, true);
  assert.equal(updateProjectSchema.safeParse({ name: "" }).success, false);
  assert.equal(projectStatusSchema.options.join(","), "active,archived");
});
