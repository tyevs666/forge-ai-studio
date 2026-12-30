import "server-only";
import type { PoolClient } from "pg";
import { getDatabasePool } from "./pool";

/** Both identifiers must come from trusted server-side authentication and authorization. */
export async function withTenantTransaction<T>(
 organizationId:string,
 userId:string,
 operation:(client:PoolClient)=>Promise<T>,
):Promise<T>{
 if(!organizationId||!userId)throw new Error("Authenticated user and organization context are required.");
 const client=await getDatabasePool().connect();
 try{
  await client.query("BEGIN");
  await client.query("SELECT set_config('app.current_user_id',$1,true),set_config('app.current_organization_id',$2,true)",[userId,organizationId]);
  const result=await operation(client);
  await client.query("COMMIT");
  return result;
 }catch(error){await client.query("ROLLBACK");throw error;}
 finally{client.release();}
}
