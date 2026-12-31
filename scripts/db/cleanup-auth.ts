import "dotenv/config";
import { Pool } from "pg";
import { deleteExpiredAuthRecords } from "../../src/server/db/rate-limit-store";
const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("Set DATABASE_URL before cleaning up auth records.");
const pool = new Pool({
  connectionString,
  max: 1,
  connectionTimeoutMillis: 5_000,
  ssl: process.env.DATABASE_SSL === "true" ? { rejectUnauthorized: true } : undefined,
  application_name: "forge-ai-studio-cleanup",
});
async function main() {
  const result = await deleteExpiredAuthRecords(pool);
  console.log(`Deleted ${result.sessionsDeleted} expired/revoked sessions and ${result.rateLimitsDeleted} stale rate-limit records.`);
}
main()
  .catch((error) => {
    console.error("Auth cleanup failed.", error);
    process.exitCode = 1;
  })
  .finally(async () => pool.end());
