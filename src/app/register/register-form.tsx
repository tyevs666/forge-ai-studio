"use client";
import { useActionState } from "react";
import Link from "next/link";
import { registerAction,type RegisterState } from "./actions";
export function RegisterForm() {
  const [state,action,pending]=useActionState(registerAction,{} as RegisterState);
  if(state.success) return <div className="mt-8 space-y-4"><p role="status">Your account has been created.</p><Link className="underline" href="/login">Continue to sign in</Link></div>;
  return <form action={action} className="mt-8 space-y-4">
    <label className="block text-sm">Name<input name="displayName" autoComplete="name" required maxLength={120} className="mt-1 block w-full rounded border p-3"/></label>
    <label className="block text-sm">Email<input name="email" type="email" autoComplete="email" required maxLength={254} className="mt-1 block w-full rounded border p-3"/></label>
    <label className="block text-sm">Password (at least 12 characters)<input name="password" type="password" autoComplete="new-password" required minLength={12} maxLength={72} className="mt-1 block w-full rounded border p-3"/></label>
    {state.error?<p role="alert" className="text-sm text-red-600">{state.error}</p>:null}
    <button disabled={pending} type="submit" className="w-full rounded bg-black px-4 py-3 font-medium text-white">{pending?"Creating account…":"Create account"}</button>
  </form>;
}
