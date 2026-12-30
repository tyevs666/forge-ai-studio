import "server-only";
import { Pool } from "pg";
const connectionString = process.env.DATABASE_URL;
declare global { var forgeDatabasePool: Pool | undefined; }
export function getDatabasePool(): Pool {
 if (!connectionString) throw new Error("DATABASE_URL is required for database operations.");
 if (!globalThis.forgeDatabasePool) globalThis.forgeDatabasePool = new Pool({
  connectionString, max:Number(process.env.DATABASE_POOL_MAX ?? 10),
  idleTimeoutMillis:30_000, connectionTimeoutMillis:5_000,
  ssl:process.env.DATABASE_SSL === "true" ? {rejectUnauthorized:true} : undefined,
  application_name:"forge-ai-studio",
 });
 return globalThis.forgeDatabasePool;
}
