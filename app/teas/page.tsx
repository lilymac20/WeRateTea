import Link from "next/link";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

type Row = {
  tea_id: string;
  tea_name: string;
  tea_type_name: string;
  rating_count: number;
  avg_overall: number | null;
};

export default async function TeasPage() {
  const supabase = createSupabaseServerClient();
  const { data } = await supabase
    .from("tea_average_scores")
    .select("tea_id, tea_name, tea_type_name, rating_count, avg_overall")
    .order("avg_overall", { ascending: false, nullsFirst: false });

  const rows = (data ?? []) as Row[];

  return (
    <div>
      <h1 className="text-2xl font-semibold">Teas</h1>
      {rows.length === 0 ? (
        <p className="mt-3 text-stone-600">No teas yet. Add one from the Rate page.</p>
      ) : (
        <table className="mt-4 w-full overflow-hidden rounded-md border border-stone-200 bg-white text-sm">
          <thead className="bg-stone-100 text-left">
            <tr>
              <th className="px-3 py-2">Drink</th>
              <th className="px-3 py-2">Type</th>
              <th className="px-3 py-2 text-right">Avg</th>
              <th className="px-3 py-2 text-right">Ratings</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-200">
            {rows.map((r) => (
              <tr key={r.tea_id}>
                <td className="px-3 py-2">
                  <Link href={`/teas/${r.tea_id}`} className="hover:underline">
                    {r.tea_name}
                  </Link>
                </td>
                <td className="px-3 py-2 text-stone-600">{r.tea_type_name}</td>
                <td className="px-3 py-2 text-right">
                  {r.avg_overall != null ? r.avg_overall.toFixed(1) : "—"}
                </td>
                <td className="px-3 py-2 text-right">{r.rating_count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
