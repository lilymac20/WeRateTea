import Link from "next/link";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default async function Nav() {
  const supabase = createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <header className="border-b border-rose-200 bg-white">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
        <Link href="/" className="text-lg font-semibold tracking-tight text-rose-700">
          WeRateTea
        </Link>
        <nav className="flex items-center gap-4 text-sm">
          <Link href="/rate" className="text-stone-600 hover:text-rose-600">
            Rate
          </Link>
          <Link href="/teas" className="text-stone-600 hover:text-rose-600">
            Teas
          </Link>
          <Link href="/shops" className="text-stone-600 hover:text-rose-600">
            Shops
          </Link>
          <Link href="/admin/dimensions" className="text-stone-600 hover:text-rose-600">
            Admin
          </Link>
          {user ? (
            <form action="/auth/signout" method="post">
              <button
                type="submit"
                className="rounded border border-rose-200 px-2 py-1 text-xs text-stone-600 hover:bg-rose-50"
              >
                Sign out ({user.email})
              </button>
            </form>
          ) : (
            <Link
              href="/login"
              className="rounded bg-rose-400 px-3 py-1 text-xs font-medium text-white hover:bg-rose-500"
            >
              Sign in
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
