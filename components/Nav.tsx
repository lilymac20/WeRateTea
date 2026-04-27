import Link from "next/link";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default async function Nav() {
  const supabase = createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <header className="border-b border-stone-200 bg-white">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
        <Link href="/" className="text-lg font-semibold tracking-tight">
          WeRateTea
        </Link>
        <nav className="flex items-center gap-4 text-sm">
          <Link href="/rate" className="hover:underline">
            Rate
          </Link>
          <Link href="/teas" className="hover:underline">
            Teas
          </Link>
          <Link href="/shops" className="hover:underline">
            Shops
          </Link>
          <Link href="/admin/dimensions" className="hover:underline">
            Admin
          </Link>
          {user ? (
            <form action="/auth/signout" method="post">
              <button
                type="submit"
                className="rounded border border-stone-300 px-2 py-1 text-xs hover:bg-stone-100"
              >
                Sign out ({user.email})
              </button>
            </form>
          ) : (
            <Link
              href="/login"
              className="rounded bg-stone-900 px-3 py-1 text-xs font-medium text-white hover:bg-stone-700"
            >
              Sign in
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
