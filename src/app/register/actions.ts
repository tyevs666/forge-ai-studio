"use server";
import { hash } from "bcryptjs";
import { registrationSchema } from "@/server/auth/credentials-schema";
import { getDatabasePool } from "@/server/db/pool";
export type RegisterState={error?:string;success?:boolean};
export async function registerAction(_prev:RegisterState,formData:FormData):Promise<RegisterState> {
  const parsed=registrationSchema.safeParse({displayName:formData.get("displayName"),email:formData.get("email"),password:formData.get("password")});
  if(!parsed.success) return {error:parsed.error.issues[0]?.message??"Please check your details."};
  try {
    const passwordHash=await hash(parsed.data.password,12);
    const result=await getDatabasePool().query(
      `INSERT INTO users(email,display_name,password_hash) VALUES($1,$2,$3)
       ON CONFLICT (lower(email)) DO NOTHING RETURNING id`,
      [parsed.data.email,parsed.data.displayName,passwordHash],
    );
    return result.rowCount===0?{error:"An account with that email already exists."}:{success:true};
  } catch { return {error:"Account registration is temporarily unavailable. Please try again."}; }
}
