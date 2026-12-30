import "server-only";
import type { PoolClient } from "pg";
import { withTenantTransaction } from "../db/tenant-transaction";
export type ProjectRecord={id:string;organizationId:string;name:string;description:string;status:"active"|"archived";createdAt:Date;updatedAt:Date};
type ProjectRow={id:string;organization_id:string;name:string;description:string;status:"active"|"archived";created_at:Date;updated_at:Date};
function mapProject(row:ProjectRow):ProjectRecord{return {id:row.id,organizationId:row.organization_id,name:row.name,description:row.description,status:row.status,createdAt:row.created_at,updatedAt:row.updated_at};}
export async function listProjects(organizationId:string,userId:string,limit=50):Promise<ProjectRecord[]>{
 const safeLimit=Math.min(Math.max(Math.trunc(limit),1),100);
 return withTenantTransaction(organizationId,userId,async(client:PoolClient)=>{
  const result=await client.query<ProjectRow>("SELECT id,organization_id,name,description,status,created_at,updated_at FROM projects WHERE organization_id=$1 ORDER BY updated_at DESC,id DESC LIMIT $2",[organizationId,safeLimit]);
  return result.rows.map(mapProject);
 });
}
export async function createProject(input:{organizationId:string;actorUserId:string;name:string;description?:string}):Promise<ProjectRecord>{
 const name=input.name.trim(),description=input.description?.trim()??"";
 if(name.length<1||name.length>120)throw new Error("Project name must contain between 1 and 120 characters.");
 if(description.length>10_000)throw new Error("Project description must not exceed 10,000 characters.");
 return withTenantTransaction(input.organizationId,input.actorUserId,async(client)=>{
  const result=await client.query<ProjectRow>("INSERT INTO projects(organization_id,created_by,name,description) VALUES($1,$2,$3,$4) RETURNING id,organization_id,name,description,status,created_at,updated_at",[input.organizationId,input.actorUserId,name,description]);
  return mapProject(result.rows[0]);
 });
}
