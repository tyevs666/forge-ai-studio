import Link from "next/link";
import { RegisterForm } from "./register-form";
export default function RegisterPage() {
 return <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 py-12">
  <h1 className="text-3xl font-semibold">Create your Forge account</h1>
  <p className="mt-2 text-sm text-gray-500">Your account is stored in your self-hosted PostgreSQL database.</p>
  <RegisterForm/>
  <p className="mt-6 text-sm">Already registered? <Link className="underline" href="/login">Sign in</Link></p>
 </main>;
}
