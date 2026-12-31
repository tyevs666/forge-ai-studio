import assert from "node:assert/strict";
import test from "node:test";
import {
  MAX_PROJECT_FILE_BYTES,
  ProjectFileValidationError,
  buildProjectFileObjectKey,
  contentByteLength,
  sha256Hex,
  validateContentFilePath,
  validateProjectFileContent,
} from "../src/server/projects/file-content-rules";
import { validateStorageKey } from "../src/server/storage/object-storage";

test("file content validation accepts UTF-8 text and reports byte length", () => {
  const text = "export const greeting = 'héllo';\n";
  assert.equal(validateProjectFileContent(text), text);
  assert.equal(contentByteLength(text), Buffer.byteLength(text, "utf8"));
  assert.equal(validateProjectFileContent(""), "");
  const max = "a".repeat(MAX_PROJECT_FILE_BYTES);
  assert.equal(validateProjectFileContent(max), max);
});

test("file content validation rejects non-strings, NUL characters and oversized text", () => {
  for (const value of [null, undefined, 42, Buffer.from("x")]) {
    assert.throws(() => validateProjectFileContent(value), ProjectFileValidationError);
  }
  assert.throws(() => validateProjectFileContent("a\u0000b"), /NUL/);
  assert.throws(() => validateProjectFileContent("a".repeat(MAX_PROJECT_FILE_BYTES + 1)), /must not exceed/);
  // Multi-byte characters count by UTF-8 bytes, not code units.
  assert.throws(() => validateProjectFileContent("é".repeat(MAX_PROJECT_FILE_BYTES)), /must not exceed/);
});

test("file path validation wraps errors as ProjectFileValidationError", () => {
  assert.equal(validateContentFilePath("src/index.ts"), "src/index.ts");
  assert.throws(() => validateContentFilePath("/etc/passwd"), ProjectFileValidationError);
  assert.throws(() => validateContentFilePath("../secret"), ProjectFileValidationError);
});

test("sha256 and object key helpers produce stable scoped keys", () => {
  assert.equal(sha256Hex(""), "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855");
  assert.equal(sha256Hex("hello"), "2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824");

  const organizationId = "11111111-1111-4111-8111-111111111111";
  const projectId = "22222222-2222-4222-8222-222222222222";
  const fileId = "33333333-3333-4333-8333-333333333333";
  const sha = sha256Hex("hello");
  assert.equal(
    buildProjectFileObjectKey({ organizationId, projectId, fileId, sha256: sha }),
    `org/${organizationId}/project/${projectId}/files/${fileId}/${sha}`,
  );

  assert.throws(() => buildProjectFileObjectKey({ organizationId: "../x", projectId, fileId, sha256: sha }));
  assert.throws(() => buildProjectFileObjectKey({ organizationId, projectId: "nope", fileId, sha256: sha }));
  assert.throws(() => buildProjectFileObjectKey({ organizationId, projectId, fileId, sha256: "A".repeat(64) }));
});

test("storage keys reject traversal and non-canonical paths", () => {
  assert.equal(validateStorageKey("org/abc/project/def"), "org/abc/project/def");
  for (const value of [
    "",
    "/absolute",
    "a//b",
    "a/./b",
    "a/../b",
    "..",
    "a\\b",
    "a b",
    "a\u0000b",
    "a".repeat(1025),
    null,
  ]) {
    assert.throws(() => validateStorageKey(value), /storage key/i, String(value));
  }
});
