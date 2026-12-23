import type { Metadata } from "next";
import Link from "next/link";
import { buildAuthLoginUrl } from "@/lib/auth-urls";

export const metadata: Metadata = { title: "Signed out" };

// Screen E of the single sign-on design: the ISCE session ended somewhere else.
// Shown instead of a bare sign-in page; it never signs anyone in by itself.
function ownRedirect(requested: string | undefined): string {
  const own = process.env.NEXT_PUBLIC_URL;
  if (!requested || !own) return "/";
  try {
    const u = new URL(requested, own);
    if (u.origin === new URL(own).origin) return u.toString();
  } catch {}
  return "/";
}

export default async function SessionEndedPage({
  searchParams,
}: {
  searchParams: Promise<{ redirect?: string }>;
}) {
  const { redirect } = await searchParams;
  const signIn = buildAuthLoginUrl(ownRedirect(redirect));

  return (
    <main className="min-h-[100svh] bg-black text-white flex items-center justify-center px-6">
      <div className="max-w-sm w-full flex flex-col items-center text-center gap-5">
        <h1 className="text-2xl font-bold">You were signed out</h1>
        <p className="text-sm text-white/60 leading-relaxed">
          Your ISCE session ended, for example because you signed out from
          another ISCE app. Sign in again to carry on.
        </p>
        <Link
          href={signIn}
          className="w-full rounded-xl bg-white text-black font-medium py-3 hover:bg-white/90 transition"
        >
          Sign in
        </Link>
      </div>
    </main>
  );
}
