import "server-only";
import type { OrganizationRole } from "./authorization";
import { getDatabasePool } from "../db/pool";

export type ActiveMembership={organizationId:string;userId:string;role:OrganizationRole};

/** Resolve membership from the authenticated internal user ID, not request claims. */
export async function findActiveMembership(userId:string,organizationId:string):Promise<ActiveMembership|null>{
 const pool=getDatabasePool(),client=await pool.connect();
 try{
  await client.query("BEGIN");
  await client.query("SELECT set_config('app.current_user_id',$1,true)",[userId]);
  const result=await client.query<{organization_id:string;user_id:string;role:OrganizationRole}>(
   "SELECT organization_id,user_id,role FROM organization_memberships WHERE user_id=$1 AND organization_id=$2 AND status='active' LIMIT 1",
   [userId,organizationId],
  );
  await client.query("COMMIT");
  const row=result.rows[0];
  return row?{organizationId:row.organization_id,userId:row.user_id,role:row.role}:null;
 }catch(error){await client.query("ROLLBACK");throw error;}
 finally{client.release();}
}
