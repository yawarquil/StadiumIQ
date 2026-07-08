import { type Metadata } from "next";
import { LoginForm } from "@/features/auth/LoginForm";

/** Per-route <title> for /login — staff/volunteer sign-in. */
export const metadata: Metadata = { title: "Sign in" };

/** Route: /login — staff/volunteer sign-in. */
export default async function LoginPage({
  searchParams,
}: {
  readonly searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const fromParam = params.from;
  // Only allow same-app relative redirect targets.
  const from =
    typeof fromParam === "string" && fromParam.startsWith("/") && !fromParam.startsWith("//")
      ? fromParam
      : null;

  return (
    <div className="flex min-h-dvh flex-col bg-[#f7f8fa]">
      <LoginForm from={from} />
    </div>
  );
}
