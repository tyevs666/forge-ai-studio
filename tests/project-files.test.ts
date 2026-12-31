import assert from "node:assert/strict";
import test from "node:test";
import {
  isValidContentSha256,
  isValidObjectKey,
  isValidProjectFilePath,
  isValidSizeBytes,
  validateContentSha256,
  validateCreateProjectFileMetadata,
  validateObjectKey,
  validateProjectFilePath,
  validateSizeBytes,
  validateUpdateProjectFileMetadata,
} from "../src/server/projects/file-rules";

const SHA256 = "a".repeat(64);

test("project file paths accept canonical relative paths", () => {
  for (const path of ["README.md", "src/app/page.tsx", ".env.example", "src/..env", "docs/a.b-c_d/e f.txt"]) {
    assert.equal(isValidProjectFilePath(path), true, path);
    assert.equal(validateProjectFilePath(path), path);
  }
});

test("project file paths reject leading slashes, parent segments and invalid lengths", () => {
  for (const path of [
    "",
    "   ",
    "/etc/passwd",
    "..",
    "../secret",
    "src/../secret",
    "src/..",
    "src/./file.ts",
    "src//file.ts",
    "src/file.ts/",
    "src\\file.ts",
    "src/\u0000file.ts",
    "a".repeat(1025),
  ]) {
    assert.equal(isValidProjectFilePath(path), false, path);
    assert.throws(() => validateProjectFilePath(path));
  }
  assert.equal(validateProjectFilePath("a".repeat(1024)), "a".repeat(1024));
  assert.equal(validateProjectFilePath("é".repeat(1024)), "é".repeat(1024));
  assert.equal(isValidProjectFilePath("/leading"), false);
});

test("sha256 validation requires exactly 64 lowercase hex characters", () => {
  assert.equal(isValidContentSha256(SHA256), true);
  assert.equal(validateContentSha256(SHA256), SHA256);
  for (const value of ["", "abc", "A".repeat(64), "g".repeat(64), SHA256 + "0"]) {
    assert.equal(isValidContentSha256(value), false, value);
    assert.throws(() => validateContentSha256(value));
  }
  assert.equal(isValidContentSha256(undefined), false);
});

test("size validation requires a non-negative safe integer", () => {
  assert.equal(validateSizeBytes(0), 0);
  assert.equal(validateSizeBytes(42), 42);
  assert.equal(isValidSizeBytes(Number.MAX_SAFE_INTEGER), true);
  for (const value of [-1, 1.5, Number.NaN, Number.POSITIVE_INFINITY, Number.MAX_SAFE_INTEGER + 1, "12", null]) {
    assert.equal(isValidSizeBytes(value), false);
    assert.throws(() => validateSizeBytes(value));
  }
});

test("object keys must be non-empty, bounded and free of control characters", () => {
  assert.equal(validateObjectKey("org/project/file/abc"), "org/project/file/abc");
  for (const value of ["", "   ", " key", "key ", "key\n", "a".repeat(1025), "\u0000"]) {
    assert.equal(isValidObjectKey(value), false, JSON.stringify(value));
    assert.throws(() => validateObjectKey(value));
  }
});

test("create metadata validation returns a validated copy and rejects bad fields", () => {
  const parsed = validateCreateProjectFileMetadata({
    path: "src/index.ts",
    objectKey: "org/project/index.ts",
    contentSha256: SHA256,
    sizeBytes: 12,
  });
  assert.deepEqual(parsed, {
    path: "src/index.ts",
    objectKey: "org/project/index.ts",
    contentSha256: SHA256,
    sizeBytes: 12,
  });
  assert.throws(() =>
    validateCreateProjectFileMetadata({
      path: "/src/index.ts",
      objectKey: "org/project/index.ts",
      contentSha256: SHA256,
      sizeBytes: 12,
    }),
  );
  assert.throws(() =>
    validateCreateProjectFileMetadata({
      path: "src/index.ts",
      objectKey: "org/project/index.ts",
      contentSha256: "A".repeat(64),
      sizeBytes: 12,
    }),
  );
  assert.throws(() =>
    validateCreateProjectFileMetadata({
      path: "src/index.ts",
      objectKey: "org/project/index.ts",
      contentSha256: SHA256,
      sizeBytes: -1,
    }),
  );
});

test("update metadata validation requires at least one field and validates provided fields", () => {
  assert.deepEqual(validateUpdateProjectFileMetadata({ sizeBytes: 0 }), { sizeBytes: 0 });
  assert.deepEqual(validateUpdateProjectFileMetadata({ objectKey: "k", contentSha256: SHA256 }), {
    objectKey: "k",
    contentSha256: SHA256,
  });
  assert.throws(() => validateUpdateProjectFileMetadata({}), /At least one/);
  assert.throws(() => validateUpdateProjectFileMetadata({ contentSha256: "short" }), /SHA-256/);
  assert.throws(() => validateUpdateProjectFileMetadata({ sizeBytes: -5 }), /size/);
  assert.throws(() => validateUpdateProjectFileMetadata({ objectKey: "" }), /Object key/);
});
