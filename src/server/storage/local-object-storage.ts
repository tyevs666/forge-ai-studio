import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { validateStorageKey, type ObjectStorage } from "./object-storage";

/**
 * Filesystem-backed object storage for local development and tests. The root directory is
 * operator-controlled; keys are validated and resolved so they can never escape that directory.
 */
export function createLocalObjectStorage(rootDir: string): ObjectStorage {
  const root = path.resolve(rootDir);

  function resolveKeyPath(key: string): string {
    const validKey = validateStorageKey(key);
    const target = path.resolve(root, ...validKey.split("/"));
    if (target !== root && !target.startsWith(root + path.sep)) {
      throw new Error("Object storage key resolves outside the storage root.");
    }
    return target;
  }

  return {
    async put(key, data) {
      const target = resolveKeyPath(key);
      await mkdir(path.dirname(target), { recursive: true });
      const temporary = `${target}.${randomUUID()}.tmp`;
      await writeFile(temporary, data, { flag: "wx" });
      try {
        await rename(temporary, target);
      } catch (error) {
        await rm(temporary, { force: true }).catch(() => undefined);
        throw error;
      }
    },

    async get(key) {
      const target = resolveKeyPath(key);
      try {
        return await readFile(target);
      } catch (error) {
        if (typeof error === "object" && error !== null && (error as NodeJS.ErrnoException).code === "ENOENT") {
          return null;
        }
        throw error;
      }
    },

    async delete(key) {
      const target = resolveKeyPath(key);
      await rm(target, { force: true });
    },
  };
}
