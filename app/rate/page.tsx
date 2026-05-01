import { createSupabaseServerClient } from "@/lib/supabase/server";
import RatingForm from "@/components/RatingForm";
import type { RatingDimension, TeaType } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function RatePage() {
  const supabase = createSupabaseServerClient();
  const [{ data: teaTypes }, { data: dimensions }] = await Promise.all([
    supabase.from("tea_types").select("id, name, slug").order("name"),
    supabase
      .from("rating_dimensions")
      .select("id, tea_type_id, name, slug, display_order, active")
      .eq("active", true),
  ]);

  return (
    <div className="mx-auto max-w-xl">
      <h1 className="text-2xl font-bold text-stone-700">Rate a tea</h1>
      <p className="mt-1 text-stone-400">Capture a quick rating with per-dimension scores.</p>
      <div className="mt-6">
        <RatingForm
          teaTypes={(teaTypes ?? []) as TeaType[]}
          dimensions={(dimensions ?? []) as RatingDimension[]}
          googleMapsKey={process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY}
        />
      </div>
    </div>
  );
}
