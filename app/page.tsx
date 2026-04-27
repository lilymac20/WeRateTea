import Link from "next/link";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

type RecentRating = {
  id: string;
  overall_score: number | null;
  comment: string | null;
  created_at: string;
  teas: { name: string; tea_types: { name: string } | null; shops: { name: string } | null } | null;
};

export default async function HomePage() {
  const supabase = createSupabaseServerClient();

  const { data: ratings } = await supabase
    .from("ratings")
    .select(
      "id, overall_score, comment, created_at, teas:tea_id ( name, tea_types:tea_type_id(name), shops:shop_id(name) )"
    )
    .order("created_at", { ascending: false })
    .limit(10);

  const recent = (ratings ?? []) as unknown as RecentRating[];

  return (
    <div className="space-y-8">
      <section>
        <h1 className="text-3xl font-semibold tracking-tight">WeRateTea</h1>
        <p className="mt-2 text-stone-600">
          Track and compare chai, matcha, and bubble tea across shops.
        </p>
        <div className="mt-4 flex gap-3">
          <Link
            href="/rate"
            className="rounded-md bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-700"
          >
            Add a rating
          </Link>
          <Link
            href="/shops"
            className="rounded-md border border-stone-300 px-4 py-2 text-sm font-medium hover:bg-stone-100"
          >
            Map view
          </Link>
        </div>
      </section>

      <section>
        <h2 className="text-xl font-semibold">Recent ratings</h2>
        {recent.length === 0 ? (
          <p className="mt-3 text-stone-600">No ratings yet — be the first.</p>
        ) : (
          <ul className="mt-3 divide-y divide-stone-200 rounded-md border border-stone-200 bg-white">
            {recent.map((r) => (
              <li key={r.id} className="flex items-center justify-between px-4 py-3">
                <div>
                  <div className="font-medium">
                    {r.teas?.name ?? "Unknown tea"}
                    {r.teas?.tea_types?.name ? (
                      <span className="ml-2 text-xs uppercase tracking-wide text-stone-500">
                        {r.teas.tea_types.name}
                      </span>
                    ) : null}
                  </div>
                  <div className="text-sm text-stone-600">
                    {r.teas?.shops?.name ?? "—"}
                    {r.comment ? ` · ${r.comment}` : ""}
                  </div>
                </div>
                <div className="text-lg font-semibold">
                  {r.overall_score ?? "—"}
                  <span className="text-sm font-normal text-stone-500">/10</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
