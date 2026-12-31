import "dotenv/config";
import {createHash} from "node:crypto";
import {readdir,readFile} from "node:fs/promises";
import {join} from "node:path";
import {Pool} from "pg";
const connectionString=process.env.MIGRATION_DATABASE_URL??process.env.DATABASE_URL;
if(!connectionString)throw new Error("Set MIGRATION_DATABASE_URL (preferred) or DATABASE_URL before running database migrations.");
const pool=new Pool({connectionString,max:1,connectionTimeoutMillis:5_000,ssl:process.env.DATABASE_SSL==="true"?{rejectUnauthorized:true}:undefined,application_name:"forge-ai-studio-migrations"});
async function main(){
 const client=await pool.connect();
 try{
  await client.query("SELECT pg_advisory_lock(hashtext('forge-ai-studio:migrations'))");
  await client.query(`CREATE TABLE IF NOT EXISTS schema_migrations(name text PRIMARY KEY,checksum char(64) NOT NULL,applied_at timestamptz NOT NULL DEFAULT now())`);
  const directory=join(process.cwd(),"migrations");
  const names=(await readdir(directory)).filter(name=>/^\d+_[a-z0-9_-]+\.sql$/.test(name)).sort();
  for(const name of names){
   const sql=(await readFile(join(directory,name),"utf8")).replace(/\r\n/g,"\n"),checksum=createHash("sha256").update(sql).digest("hex");
   const existing=await client.query<{checksum:string}>("SELECT checksum FROM schema_migrations WHERE name=$1",[name]);
   if(existing.rowCount){if(existing.rows[0].checksum!==checksum)throw new Error(`Applied migration was modified: ${name}`);console.log(`SKIP ${name}`);continue;}
   await client.query("BEGIN");
   try{await client.query(sql);await client.query("INSERT INTO schema_migrations(name,checksum) VALUES($1,$2)",[name,checksum]);await client.query("COMMIT");console.log(`APPLIED ${name}`);}
   catch(error){await client.query("ROLLBACK");throw error;}
  }
 }finally{
  try{await client.query("SELECT pg_advisory_unlock(hashtext('forge-ai-studio:migrations'))");}finally{client.release();}
 }
}
main().catch(error=>{console.error("Database migration failed.",error);process.exitCode=1;}).finally(async()=>pool.end());
