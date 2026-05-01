import { createSupabaseServerClient } from "@/lib/supabase/server";
import MapView, { type ShopMarker } from "@/components/MapView";

export const dynamic = "force-dynamic";

type ShopRow = {
  id: string;
  name: string;
  lat: number | null;
  lng: number | null;
  teas: { ratings: { overall_score: number | null }[] }[];
};

export default async function ShopsPage() {
  const supabase = createSupabaseServerClient();
  const { data } = await supabase
    .from("shops")
    .select("id, name, lat, lng, teas ( ratings ( overall_score ) )");

  const rows = (data ?? []) as unknown as ShopRow[];
  const markers: ShopMarker[] = rows
    .filter((s) => s.lat != null && s.lng != null)
    .map((s) => {
      const scores: number[] = [];
      for (const t of s.teas ?? []) for (const r of t.ratings ?? []) {
        if (r.overall_score != null) scores.push(Number(r.overall_score));
      }
      const avg = scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : null;
      return {
        id: s.id,
        name: s.name,
        lat: s.lat as number,
        lng: s.lng as number,
        avg,
        count: scores.length,
      };
    });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-stone-700">Shops</h1>
        <p className="text-stone-400">Where everyone&apos;s been drinking tea.</p>
      </div>
      <MapView apiKey={process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY} markers={markers} />
    </div>
  );
}
