"use client";

import { useState, useTransition } from "react";
import { deleteRating, updateRating } from "@/app/teas/[id]/actions";

type Score = {
  score: number;
  dimension_id: string;
  rating_dimensions: { name: string } | null;
};

export type RatingData = {
  id: string;
  user_id: string;
  overall_score: number | null;
  comment: string | null;
  created_at: string;
  rating_scores: Score[];
};

type Props = {
  rating: RatingData;
  teaId: string;
  isOwn: boolean;
  creatorDisplay: string;
};

export function RatingCard({ rating, teaId, isOwn, creatorDisplay }: Props) {
  const [editing, setEditing] = useState(false);
  const [overall, setOverall] = useState(rating.overall_score ?? 0);
  const [comment, setComment] = useState(rating.comment ?? "");
  const [dimScores, setDimScores] = useState<Record<string, number>>(
    Object.fromEntries(rating.rating_scores.map((s) => [s.dimension_id, s.score]))
  );
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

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

  return (
    <li className="rounded border border-stone-200 bg-white p-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <span className="text-sm font-medium text-stone-700">{creatorDisplay}</span>
          <span className="ml-2 text-xs text-stone-400">
            {new Date(rating.created_at).toLocaleDateString()}
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          {!editing && (
            <span className="font-semibold text-stone-700">
              {rating.overall_score ?? "—"}
              <span className="text-xs font-normal text-stone-400">/5</span>
            </span>
          )}
          {isOwn && !editing && (
            <>
              <button
                onClick={() => { setEditing(true); setError(null); }}
                className="text-xs text-stone-400 underline hover:text-stone-700"
              >
                Edit
              </button>
              <button
                onClick={handleDelete}
                disabled={isPending}
                className="text-xs text-stone-400 underline hover:text-rose-600 disabled:opacity-50"
              >
                Delete
              </button>
            </>
          )}
        </div>
      </div>

      {error && <p className="mt-1 text-xs text-rose-600">{error}</p>}

      {editing ? (
        <div className="mt-3 space-y-3">
          <div>
            <label className="block text-sm text-stone-600">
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
              <label className="block text-sm text-stone-600">
                {s.rating_dimensions?.name}{" "}
                <span className="font-bold text-stone-800">{dimScores[s.dimension_id] ?? s.score}</span>/5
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
            <label className="block text-sm text-stone-600">Notes</label>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={2}
              className="mt-1 w-full rounded border border-stone-200 px-2 py-1 text-sm text-stone-800 focus:outline-none focus:ring-2 focus:ring-stone-300"
            />
          </div>
          <div className="flex gap-2">
            <button
              onClick={handleSave}
              disabled={isPending}
              className="rounded bg-stone-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-50"
            >
              {isPending ? "Saving…" : "Save"}
            </button>
            <button
              onClick={() => { setEditing(false); setError(null); }}
              disabled={isPending}
              className="rounded border border-stone-200 px-3 py-1.5 text-xs text-stone-600 hover:bg-stone-50"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <>
          {rating.comment && <p className="mt-1.5 text-sm text-stone-700">{rating.comment}</p>}
          {rating.rating_scores.length > 0 && (
            <ul className="mt-2 flex flex-wrap gap-2 text-xs text-stone-600">
              {rating.rating_scores.map((s, i) => (
                <li key={i} className="rounded bg-stone-100 px-2 py-0.5">
                  {s.rating_dimensions?.name}: {s.score}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </li>
  );
}
