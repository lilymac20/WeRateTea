import { createSupabaseServerClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

type Tea = {
  id: string;
  name: string;
  notes: string | null;
  tea_types: { name: string } | null;
  shops: { name: string; address: string | null } | null;
};

type Rating = {
  id: string;
  overall_score: number | null;
  comment: string | null;
  created_at: string;
  rating_scores: { score: number; rating_dimensions: { name: string } | null }[];
};

type DimAvg = {
  dimension_id: string;
  dimension_name: string;
  avg_score: number;
  score_count: number;
};

export default async function TeaDetailPage({ params }: { params: { id: string } }) {
  const supabase = createSupabaseServerClient();

  const { data: teaRaw } = await supabase
    .from("teas")
    .select(
      "id, name, notes, tea_types:tea_type_id(name), shops:shop_id(name, address)"
    )
    .eq("id", params.id)
    .maybeSingle();

  if (!teaRaw) return notFound();
  const tea = teaRaw as unknown as Tea;

  const { data: ratingsRaw } = await supabase
    .from("ratings")
    .select(
      "id, overall_score, comment, created_at, rating_scores ( score, rating_dimensions:dimension_id(name) )"
    )
    .eq("tea_id", params.id)
    .order("created_at", { ascending: false });

  const ratings = (ratingsRaw ?? []) as unknown as Rating[];

  const { data: dimAvgRaw } = await supabase
    .from("dimension_average_scores")
    .select("dimension_id, dimension_name, avg_score, score_count")
    .eq("tea_id", params.id);
  const dimAvgs = (dimAvgRaw ?? []) as DimAvg[];

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-2xl font-semibold">{tea.name}</h1>
        <p className="text-stone-600">
          {tea.tea_types?.name}
          {tea.shops?.name ? ` · ${tea.shops.name}` : ""}
          {tea.shops?.address ? ` — ${tea.shops.address}` : ""}
        </p>
      </header>

      <section>
        <h2 className="text-lg font-semibold">Dimension averages</h2>
        {dimAvgs.length === 0 ? (
          <p className="mt-2 text-stone-600">No per-dimension scores yet.</p>
        ) : (
          <ul className="mt-2 grid gap-2 sm:grid-cols-2">
            {dimAvgs.map((d) => (
              <li
                key={d.dimension_id}
                className="flex items-center justify-between rounded border border-stone-200 bg-white px-3 py-2"
              >
                <span>{d.dimension_name}</span>
                <span className="font-medium">
                  {Number(d.avg_score).toFixed(1)}
                  <span className="ml-1 text-xs text-stone-500">({d.score_count})</span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="text-lg font-semibold">Ratings</h2>
        {ratings.length === 0 ? (
          <p className="mt-2 text-stone-600">No ratings yet.</p>
        ) : (
          <ul className="mt-2 space-y-3">
            {ratings.map((r) => (
              <li key={r.id} className="rounded border border-stone-200 bg-white p-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-stone-500">
                    {new Date(r.created_at).toLocaleDateString()}
                  </span>
                  <span className="font-semibold">
                    {r.overall_score ?? "—"}
                    <span className="text-xs font-normal text-stone-500">/10</span>
                  </span>
                </div>
                {r.comment && <p className="mt-1 text-sm">{r.comment}</p>}
                {r.rating_scores.length > 0 && (
                  <ul className="mt-2 flex flex-wrap gap-2 text-xs text-stone-600">
                    {r.rating_scores.map((s, i) => (
                      <li key={i} className="rounded bg-stone-100 px-2 py-0.5">
                        {s.rating_dimensions?.name}: {s.score}
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
