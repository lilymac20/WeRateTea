import { createSupabaseServerClient } from "@/lib/supabase/server";
import DimensionAdmin from "@/components/DimensionAdmin";
import type { RatingDimension, TeaType } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function AdminDimensionsPage() {
  const supabase = createSupabaseServerClient();
  const [{ data: teaTypes }, { data: dimensions }] = await Promise.all([
    supabase.from("tea_types").select("id, name, slug").order("name"),
    supabase
      .from("rating_dimensions")
      .select("id, tea_type_id, name, slug, display_order, active")
      .order("display_order"),
  ]);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Rating dimensions</h1>
        <p className="text-stone-600">
          Add, reorder, or deactivate the per-tea-type dimensions used by the rating form.
        </p>
        <p className="mt-2 text-xs text-stone-500">
          Note: Row-level security only allows reads here. To insert/update dimensions, use the
          Supabase SQL editor or temporarily relax the RLS policy on <code>rating_dimensions</code>.
        </p>
      </div>
      <DimensionAdmin
        teaTypes={(teaTypes ?? []) as TeaType[]}
        dimensions={(dimensions ?? []) as RatingDimension[]}
      />
    </div>
  );
}
