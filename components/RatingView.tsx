"use client";

import { useState, useTransition } from "react";
import { deleteRating, updateRating } from "@/app/teas/[id]/actions";

type Score = {
  score: number;
  dimension_id: string;
  rating_dimensions: { name: string } | null;
};

export type RatingViewData = {
  id: string;
  user_id: string;
  overall_score: number | null;
  comment: string | null;
  created_at: string;
  rating_scores: Score[];
  rating_photos: { storage_path: string }[];
};

type Props = {
  rating: RatingViewData;
  teaId: string;
  isOwn: boolean;
  creatorDisplay: string;
};

export function RatingView({ rating, teaId, isOwn, creatorDisplay }: Props) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;

  const [editing, setEditing] = useState(false);
  const [overall, setOverall] = useState(rating.overall_score ?? 0);
  const [comment, setComment] = useState(rating.comment ?? "");
  const [dimScores, setDimScores] = useState<Record<string, number>>(
    Object.fromEntries(rating.rating_scores.map((s) => [s.dimension_id, s.score]))
  );
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleSave() {
    startTransition(async () => {
      try {
        await updateRating(
          rating.id,
          teaId,
          overall,
          comment,
          rating.rating_scores.map((s) => ({
            dimensionId: s.dimension_id,
            score: dimScores[s.dimension_id] ?? s.score,
          }))
        );
        setEditing(false);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Failed to save");
      }
    });
  }

  function handleDelete() {
    if (!confirm("Delete this rating?")) return;
    startTransition(async () => {
      try {
        await deleteRating(rating.id, teaId);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Failed to delete");
      }
    });
  }

  if (editing) {
    return (
      <div className="space-y-4 rounded-2xl border border-stone-200 bg-white p-5">
        {error && <p className="text-sm text-rose-600">{error}</p>}
        <div>
          <label className="block text-sm font-medium text-stone-600">
            Overall <span className="font-bold text-stone-800">{overall}</span>/5
          </label>
          <input
            type="range" min={0} max={5} step={0.5}
            value={overall}
            onChange={(e) => setOverall(Number(e.target.value))}
            className="mt-1 w-full"
          />
        </div>
        {rating.rating_scores.map((s) => (
          <div key={s.dimension_id}>
            <label className="block text-sm font-medium text-stone-600">
              {s.rating_dimensions?.name}{" "}
              <span className="font-bold text-stone-800">
                {dimScores[s.dimension_id] ?? s.score}
              </span>/5
            </label>
            <input
              type="range" min={0} max={5} step={0.5}
              value={dimScores[s.dimension_id] ?? s.score}
              onChange={(e) =>
                setDimScores((prev) => ({ ...prev, [s.dimension_id]: Number(e.target.value) }))
              }
              className="mt-1 w-full"
            />
          </div>
        ))}
        <div>
          <label className="block text-sm font-medium text-stone-600">Notes</label>
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            rows={3}
            className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2 text-sm text-stone-800 focus:outline-none focus:ring-2 focus:ring-stone-300"
          />
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleSave}
            disabled={isPending}
            className="rounded-xl bg-stone-700 px-4 py-2 text-sm font-semibold text-white hover:bg-stone-800 disabled:opacity-50"
          >
            {isPending ? "Saving…" : "Save"}
          </button>
          <button
            onClick={() => { setEditing(false); setError(null); }}
            disabled={isPending}
            className="rounded-xl border border-stone-200 px-4 py-2 text-sm text-stone-600 hover:bg-stone-50"
          >
            Cancel
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {error && (
        <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {error}
        </p>
      )}

      {/* Score + attribution */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-medium text-stone-700">{creatorDisplay}</p>
          <p
            suppressHydrationWarning
            className="text-sm text-stone-400"
          >
            {new Date(rating.created_at).toLocaleString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
              hour: "numeric",
              minute: "2-digit",
            })}
          </p>
        </div>
        <div className="shrink-0 text-right">
          <span className="text-4xl font-bold text-stone-800">
            {rating.overall_score ?? "—"}
          </span>
          <span className="text-lg text-stone-400">/5</span>
        </div>
      </div>

      {/* Comment */}
      {rating.comment && (
        <p className="italic text-stone-600">&ldquo;{rating.comment}&rdquo;</p>
      )}

      {/* Photos */}
      {rating.rating_photos.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {rating.rating_photos.map((p, i) => (
            <img
              key={i}
              src={`${supabaseUrl}/storage/v1/object/public/rating-photos/${p.storage_path}`}
              alt={`photo ${i + 1}`}
              className="h-36 w-36 rounded-xl object-cover shadow-sm"
            />
          ))}
        </div>
      )}

      {/* Dimension scores */}
      {rating.rating_scores.length > 0 && (
        <ul className="grid gap-2 sm:grid-cols-2">
          {rating.rating_scores.map((s) => (
            <li
              key={s.dimension_id}
              className="flex items-center justify-between rounded-xl border border-stone-200 bg-white px-3 py-2"
            >
              <span className="text-stone-600">{s.rating_dimensions?.name}</span>
              <span className="font-semibold text-stone-800">
                {s.score}
                <span className="ml-0.5 text-xs font-normal text-stone-400">/5</span>
              </span>
            </li>
          ))}
        </ul>
      )}

      {/* Edit / Delete */}
      {isOwn && (
        <div className="flex gap-4 border-t border-stone-100 pt-4">
          <button
            onClick={() => { setEditing(true); setError(null); }}
            className="text-sm text-stone-400 underline hover:text-stone-700"
          >
            Edit rating
          </button>
          <button
            onClick={handleDelete}
            disabled={isPending}
            className="text-sm text-stone-400 underline hover:text-rose-600 disabled:opacity-50"
          >
            Delete rating
          </button>
        </div>
      )}
    </div>
  );
}
