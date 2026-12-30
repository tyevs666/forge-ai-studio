import { loginAction } from "./actions";
import Link from "next/link";

export const instant = false;

export default async function LoginPage({searchParams}:{searchParams:Promise<{error?:string}>}) {
  const params=await searchParams;
  return <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 py-12">
    <h1 className="text-3xl font-semibold">Sign in to Forge</h1>
    <p className="mt-2 text-sm text-gray-500">Use your Forge account credentials.</p>
    {params.error?<p role="alert" className="mt-4 text-sm text-red-600">Email or password is incorrect.</p>:null}
    <form action={loginAction} className="mt-8 space-y-4">
      <label className="block text-sm">Email<input name="email" type="email" autoComplete="email" required maxLength={254} className="mt-1 block w-full rounded border p-3"/></label>
      <label className="block text-sm">Password<input name="password" type="password" autoComplete="current-password" required className="mt-1 block w-full rounded border p-3"/></label>
      <button type="submit" className="w-full rounded bg-black px-4 py-3 font-medium text-white">Sign in</button>
    </form>
    <p className="mt-6 text-sm">New to Forge? <Link className="underline" href="/register">Create an account</Link></p>
  </main>;
}
