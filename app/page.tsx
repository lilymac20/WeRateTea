import Link from "next/link";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getTeaTheme, teaIcon } from "@/lib/teaTheme";

export const dynamic = "force-dynamic";

type RecentRating = {
  id: string;
  user_id: string;
  overall_score: number | null;
  comment: string | null;
  created_at: string;
  teas: {
    id: string;
    name: string;
    tea_types: { name: string; slug: string } | null;
    shops: { name: string } | null;
  } | null;
  rating_photos: { storage_path: string }[];
};

type Profile = {
  id: string;
  email: string | null;
  display_name: string | null;
};

export default async function HomePage() {
  const supabase = createSupabaseServerClient();

  const { data: ratings } = await supabase
    .from("ratings")
    .select(
      "id, user_id, overall_score, comment, created_at, teas:tea_id ( id, name, tea_types:tea_type_id(name, slug), shops:shop_id(name) ), rating_photos ( storage_path )"
    )
    .order("created_at", { ascending: false })
    .limit(10);

  const recent = (ratings ?? []) as unknown as RecentRating[];
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;

  // Resolve display names for raters
  const userIds = [...new Set(recent.map((r) => r.user_id).filter(Boolean))];
  const profileMap: Record<string, string> = {};
  if (userIds.length > 0) {
    const { data: profiles } = await supabase
      .from("profiles")
      .select("id, email, display_name")
      .in("id", userIds);
    for (const p of (profiles ?? []) as Profile[]) {
      profileMap[p.id] = p.display_name ?? p.email?.split("@")[0] ?? "Unknown";
    }
  }

  return (
    <div className="space-y-8">
      <section>
        <h1 className="text-3xl font-bold tracking-tight text-rose-600">WeRateTea 🍵</h1>
        <p className="mt-2 text-stone-500">
          Track and compare chai, matcha, and bubble tea across shops.
        </p>
        <div className="mt-4 flex gap-3">
          <Link
            href="/rate"
            className="rounded-xl bg-rose-200 px-4 py-2 text-sm font-semibold text-rose-800 hover:bg-rose-300"
          >
            Add a rating
          </Link>
          <Link
            href="/shops"
            className="rounded-xl border border-rose-200 px-4 py-2 text-sm font-semibold text-stone-600 hover:bg-rose-50"
          >
            Map view
          </Link>
        </div>
      </section>

      <section>
        <h2 className="text-xl font-bold text-stone-700">Recent ratings</h2>
        {recent.length === 0 ? (
          <p className="mt-3 text-stone-500">No ratings yet — be the first.</p>
        ) : (
          <ul className="mt-3 divide-y divide-rose-100 rounded-2xl border border-rose-200 bg-white shadow-sm">
            {recent.map((r) => {
              const slug = r.teas?.tea_types?.slug;
              const theme = getTeaTheme(slug);
              const firstPhoto = r.rating_photos?.[0];
              const photoUrl = firstPhoto
                ? `${supabaseUrl}/storage/v1/object/public/rating-photos/${firstPhoto.storage_path}`
                : null;
              const user = profileMap[r.user_id] ?? "Unknown";
              const date = new Date(r.created_at).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
              });

              return (
                <li key={r.id}>
                <Link href={`/teas/${r.teas?.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-rose-50 transition-colors">
                  {photoUrl ? (
                    <img
                      src={photoUrl}
                      alt="tea photo"
                      className="h-14 w-14 flex-shrink-0 rounded-xl object-cover"
                    />
                  ) : (
                    <div className={`flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-xl text-2xl ${theme.softBg}`}>
                    {teaIcon(slug)}
                  </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-stone-800">
                      {r.teas?.name ?? "Unknown tea"}
                      {r.teas?.tea_types?.name ? (
                        <span className={`ml-2 rounded-full px-2 py-0.5 text-xs font-semibold uppercase tracking-wide ${theme.softBg} ${theme.badgeText}`}>
                          {r.teas.tea_types.name}
                        </span>
                      ) : null}
                    </div>
                    <div className="truncate text-sm text-stone-400">
                      {r.teas?.shops?.name ?? "—"}
                      {r.comment ? ` · ${r.comment}` : ""}
                    </div>
                    <div className="mt-0.5 text-xs text-stone-400">
                      {user} · {date}
                    </div>
                  </div>

                  <div className={`flex-shrink-0 text-xl font-bold ${theme.scoreText}`}>
                    {r.overall_score ?? "—"}
                    <span className="text-sm font-normal text-stone-400">/5</span>
                  </div>
                </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
