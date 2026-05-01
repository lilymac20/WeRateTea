"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const params = useSearchParams();
  const denied = params.get("denied") === "1";
  const next = params.get("next") || "/";
  const [loading, setLoading] = useState(false);

  async function signInWithGoogle() {
    setLoading(true);
    const supabase = createSupabaseBrowserClient();
    const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo },
    });
  }

  return (
    <div className="mx-auto max-w-md py-12">
      <h1 className="text-2xl font-semibold text-stone-700">Sign in to WeRateTea</h1>
      <p className="mt-2 text-stone-500">
        Access is limited to invited emails. If yours isn&apos;t on the list, ask Lily to add you.
      </p>
      {denied && (
        <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
          That email isn&apos;t on the allowlist. Sign out of Google and try a different account, or
          ask to be added.
        </div>
      )}
      <button
        onClick={signInWithGoogle}
        disabled={loading}
        className="mt-6 inline-flex items-center justify-center rounded-lg bg-rose-400 px-5 py-2 text-sm font-medium text-white hover:bg-rose-500 disabled:opacity-50"
      >
        {loading ? "Redirecting…" : "Continue with Google"}
      </button>
    </div>
  );
}
