import { createSupabaseServerClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { RatingView, type RatingViewData } from "@/components/RatingView";

export const dynamic = "force-dynamic";

type Tea = {
  id: string;
  name: string;
  notes: string | null;
  tea_types: { name: string } | null;
  shops: { name: string; address: string | null } | null;
};

type Profile = {
  id: string;
  email: string | null;
  display_name: string | null;
};

export default async function TeaDetailPage({ params }: { params: { id: string } }) {
  const supabase = createSupabaseServerClient();

  const [{ data: teaRaw }, { data: authData }] = await Promise.all([
    supabase
      .from("teas")
      .select("id, name, notes, tea_types:tea_type_id(name), shops:shop_id(name, address)")
      .eq("id", params.id)
      .maybeSingle(),
    supabase.auth.getUser(),
  ]);

  if (!teaRaw) return notFound();
  const tea = teaRaw as unknown as Tea;
  const currentUserId = authData.user?.id ?? null;

  const { data: ratingsRaw } = await supabase
    .from("ratings")
    .select(
      "id, user_id, overall_score, comment, created_at, rating_scores ( score, dimension_id, rating_dimensions:dimension_id(name) ), rating_photos ( storage_path )"
    )
    .eq("tea_id", params.id)
    .order("created_at", { ascending: false })
    .limit(1);

  const rating = ((ratingsRaw ?? []) as unknown as RatingViewData[])[0] ?? null;

  let creatorDisplay = "Unknown";
  if (rating) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("id, email, display_name")
      .eq("id", rating.user_id)
      .maybeSingle();
    const p = profile as Profile | null;
    creatorDisplay = p?.display_name ?? p?.email?.split("@")[0] ?? "Unknown";
  }

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <header>
        <h1 className="text-2xl font-semibold text-stone-800">{tea.name}</h1>
        <p className="mt-0.5 text-stone-500">
          {tea.tea_types?.name}
          {tea.shops?.name ? ` · ${tea.shops.name}` : ""}
          {tea.shops?.address ? ` — ${tea.shops.address}` : ""}
        </p>
      </header>

      {rating ? (
        <RatingView
          rating={rating}
          teaId={params.id}
          isOwn={currentUserId === rating.user_id}
          creatorDisplay={creatorDisplay}
        />
      ) : (
        <p className="text-stone-500">No rating yet.</p>
      )}
    </div>
  );
}
