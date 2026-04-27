"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import ShopAutocomplete, { type SelectedShop } from "./ShopAutocomplete";
import type { RatingDimension, TeaType } from "@/lib/types";

type Props = {
  teaTypes: TeaType[];
  dimensions: RatingDimension[];
  googleMapsKey: string | undefined;
};

export default function RatingForm({ teaTypes, dimensions, googleMapsKey }: Props) {
  const router = useRouter();
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);

  const [teaTypeId, setTeaTypeId] = useState(teaTypes[0]?.id ?? "");
  const [teaName, setTeaName] = useState("");
  const [shop, setShop] = useState<SelectedShop | null>(null);
  const [overall, setOverall] = useState<number>(7);
  const [comment, setComment] = useState("");
  const [scores, setScores] = useState<Record<string, number>>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeDimensions = useMemo(
    () =>
      dimensions
        .filter((d) => d.tea_type_id === teaTypeId && d.active)
        .sort((a, b) => a.display_order - b.display_order),
    [dimensions, teaTypeId]
  );

  // Initialize per-dimension defaults when tea type changes.
  useEffect(() => {
    setScores((prev) => {
      const next: Record<string, number> = {};
      for (const d of activeDimensions) {
        next[d.id] = prev[d.id] ?? 7;
      }
      return next;
    });
  }, [activeDimensions]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Not signed in.");
      if (!teaName.trim()) throw new Error("Tea name is required.");
      if (!shop) throw new Error("Select or enter a shop.");

      // Upsert shop by google_place_id.
      let shopId: string | null = null;
      const { data: existingShop } = await supabase
        .from("shops")
        .select("id")
        .eq("google_place_id", shop.google_place_id)
        .maybeSingle();

      if (existingShop) {
        shopId = existingShop.id;
      } else {
        const { data: newShop, error: shopErr } = await supabase
          .from("shops")
          .insert({
            name: shop.name,
            address: shop.address,
            google_place_id: shop.google_place_id,
            lat: shop.lat,
            lng: shop.lng,
            created_by: user.id,
          })
          .select("id")
          .single();
        if (shopErr) throw shopErr;
        shopId = newShop.id;
      }

      // Create tea row (we always create a fresh tea row per rating session — simpler model).
      const { data: tea, error: teaErr } = await supabase
        .from("teas")
        .insert({
          tea_type_id: teaTypeId,
          shop_id: shopId,
          name: teaName.trim(),
          created_by: user.id,
        })
        .select("id")
        .single();
      if (teaErr) throw teaErr;

      // Create rating
      const { data: rating, error: rErr } = await supabase
        .from("ratings")
        .insert({
          tea_id: tea.id,
          user_id: user.id,
          overall_score: overall,
          comment: comment.trim() || null,
        })
        .select("id")
        .single();
      if (rErr) throw rErr;

      // Per-dimension scores
      const rows = activeDimensions.map((d) => ({
        rating_id: rating.id,
        dimension_id: d.id,
        score: scores[d.id] ?? 7,
      }));
      if (rows.length) {
        const { error: sErr } = await supabase.from("rating_scores").insert(rows);
        if (sErr) throw sErr;
      }

      router.push("/");
      router.refresh();
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Something went wrong.";
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="rounded border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">
          {error}
        </div>
      )}

      <div>
        <label className="block text-sm font-medium">Tea type</label>
        <select
          value={teaTypeId}
          onChange={(e) => setTeaTypeId(e.target.value)}
          className="mt-1 w-full rounded border border-stone-300 px-3 py-2"
        >
          {teaTypes.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium">Drink name</label>
        <input
          type="text"
          value={teaName}
          onChange={(e) => setTeaName(e.target.value)}
          placeholder="e.g. Brown sugar boba milk tea"
          className="mt-1 w-full rounded border border-stone-300 px-3 py-2"
        />
      </div>

      <div>
        <label className="block text-sm font-medium">Shop</label>
        <div className="mt-1">
          <ShopAutocomplete apiKey={googleMapsKey} onChange={setShop} />
        </div>
        {shop && (
          <p className="mt-1 text-xs text-stone-500">
            Selected: {shop.name}
            {shop.address ? ` — ${shop.address}` : ""}
          </p>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium">Overall ({overall}/10)</label>
        <input
          type="range"
          min={0}
          max={10}
          step={0.5}
          value={overall}
          onChange={(e) => setOverall(Number(e.target.value))}
          className="mt-1 w-full"
        />
      </div>

      <div className="space-y-3">
        <h3 className="text-sm font-semibold">Dimensions</h3>
        {activeDimensions.length === 0 && (
          <p className="text-sm text-stone-500">
            No dimensions configured for this tea type yet. Add some on the Admin page.
          </p>
        )}
        {activeDimensions.map((d) => (
          <div key={d.id}>
            <label className="block text-sm">
              {d.name} ({scores[d.id] ?? 7}/10)
            </label>
            <input
              type="range"
              min={0}
              max={10}
              step={0.5}
              value={scores[d.id] ?? 7}
              onChange={(e) =>
                setScores((s) => ({ ...s, [d.id]: Number(e.target.value) }))
              }
              className="mt-1 w-full"
            />
          </div>
        ))}
      </div>

      <div>
        <label className="block text-sm font-medium">Notes</label>
        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          rows={3}
          className="mt-1 w-full rounded border border-stone-300 px-3 py-2"
          placeholder="Anything memorable about it?"
        />
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="rounded-md bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-700 disabled:opacity-50"
      >
        {submitting ? "Saving…" : "Save rating"}
      </button>
    </form>
  );
}
