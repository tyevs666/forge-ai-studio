import assert from "node:assert/strict";
import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { createLocalObjectStorage } from "../src/server/storage/local-object-storage";

async function withTempStorage(run: (storage: ReturnType<typeof createLocalObjectStorage>, root: string) => Promise<void>) {
  const root = await mkdtemp(path.join(tmpdir(), "forge-object-storage-"));
  try {
    await run(createLocalObjectStorage(root), root);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

test("local object storage puts, gets, overwrites and deletes objects", async () => {
  await withTempStorage(async (storage, root) => {
    assert.equal(await storage.get("org/a/file.bin"), null);
    await storage.put("org/a/file.bin", Buffer.from("first", "utf8"));
    assert.deepEqual(await storage.get("org/a/file.bin"), Buffer.from("first", "utf8"));

    await storage.put("org/a/file.bin", Buffer.from("second", "utf8"));
    assert.deepEqual(await storage.get("org/a/file.bin"), Buffer.from("second", "utf8"));
    assert.deepEqual(await readdir(root), ["org"]);

    await storage.delete("org/a/file.bin");
    assert.equal(await storage.get("org/a/file.bin"), null);
    await storage.delete("org/a/file.bin");
  });
});

test("local object storage rejects keys that could escape the root", async () => {
  await withTempStorage(async (storage, root) => {
    for (const key of ["../escape.txt", "a/../../escape.txt", "/etc/passwd", "a\\b", "a//b", "a/./b"]) {
      await assert.rejects(storage.put(key, Buffer.from("x")), /storage key/i, key);
      await assert.rejects(storage.get(key), /storage key/i, key);
      await assert.rejects(storage.delete(key), /storage key/i, key);
    }
    assert.deepEqual(await readdir(root), []);
  });
});
