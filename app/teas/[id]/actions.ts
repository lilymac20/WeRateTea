"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function deleteRating(ratingId: string, teaId: string) {
  const supabase = createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not signed in");

  const { error } = await supabase
    .from("ratings")
    .delete()
    .eq("id", ratingId)
    .eq("user_id", user.id);
  if (error) throw error;

  revalidatePath(`/teas/${teaId}`);
}

export async function updateRating(
  ratingId: string,
  teaId: string,
  overall: number,
  comment: string,
  scores: { dimensionId: string; score: number }[]
) {
  const supabase = createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not signed in");

  const { error: rErr } = await supabase
    .from("ratings")
    .update({ overall_score: overall, comment: comment || null })
    .eq("id", ratingId)
    .eq("user_id", user.id);
  if (rErr) throw rErr;

  if (scores.length) {
    const { error: sErr } = await supabase.from("rating_scores").upsert(
      scores.map(({ dimensionId, score }) => ({
        rating_id: ratingId,
        dimension_id: dimensionId,
        score,
      })),
      { onConflict: "rating_id,dimension_id" }
    );
    if (sErr) throw sErr;
  }

  revalidatePath(`/teas/${teaId}`);
}
