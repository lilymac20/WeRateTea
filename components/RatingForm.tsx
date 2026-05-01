"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import ShopAutocomplete, { type SelectedShop } from "./ShopAutocomplete";
import type { RatingDimension, TeaType } from "@/lib/types";
import { getTeaTheme } from "@/lib/teaTheme";

type Props = {
  teaTypes: TeaType[];
  dimensions: RatingDimension[];
  googleMapsKey: string | undefined;
};

const MAX_PHOTO_SIZE_MB = 5;
const MAX_PHOTOS = 5;

export default function RatingForm({ teaTypes, dimensions, googleMapsKey }: Props) {
  const router = useRouter();
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [teaTypeId, setTeaTypeId] = useState(teaTypes[0]?.id ?? "");
  const [teaName, setTeaName] = useState("");
  const [shop, setShop] = useState<SelectedShop | null>(null);
  const [overall, setOverall] = useState<number>(3);
  const [comment, setComment] = useState("");
  const [scores, setScores] = useState<Record<string, number>>({});
  const [photos, setPhotos] = useState<File[]>([]);
  const [photoPreviews, setPhotoPreviews] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeTeaType = teaTypes.find((t) => t.id === teaTypeId);
  const theme = getTeaTheme(activeTeaType?.slug);

  const activeDimensions = useMemo(
    () =>
      dimensions
        .filter((d) => d.tea_type_id === teaTypeId && d.active)
        .sort((a, b) => a.display_order - b.display_order),
    [dimensions, teaTypeId]
  );

  useEffect(() => {
    setScores((prev) => {
      const next: Record<string, number> = {};
      for (const d of activeDimensions) {
        next[d.id] = prev[d.id] ?? 3;
      }
      return next;
    });
  }, [activeDimensions]);

  // Clean up object URLs when component unmounts or photos change.
  useEffect(() => {
    return () => {
      for (const url of photoPreviews) URL.revokeObjectURL(url);
    };
  }, [photoPreviews]);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    const valid = files.filter((f) => {
      if (f.size > MAX_PHOTO_SIZE_MB * 1024 * 1024) {
        setError(`"${f.name}" is over ${MAX_PHOTO_SIZE_MB} MB and was skipped.`);
        return false;
      }
      return true;
    });
    const combined = [...photos, ...valid].slice(0, MAX_PHOTOS);
    setPhotos(combined);
    setPhotoPreviews(combined.map((f) => URL.createObjectURL(f)));
    // Reset input so the same file can be re-added after removal.
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function removePhoto(index: number) {
    URL.revokeObjectURL(photoPreviews[index]);
    setPhotos((p) => p.filter((_, i) => i !== index));
    setPhotoPreviews((p) => p.filter((_, i) => i !== index));
  }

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

      let shopId: string | null = null;
      const { data: existingShop } = await supabase
        .from("shops")
        .select("id, city")
        .eq("google_place_id", shop.google_place_id)
        .maybeSingle();

      if (existingShop) {
        shopId = existingShop.id;
        if (shop.city && !existingShop.city) {
          await supabase.from("shops").update({ city: shop.city }).eq("id", shopId);
        }
      } else {
        const { data: newShop, error: shopErr } = await supabase
          .from("shops")
          .insert({
            name: shop.name,
            address: shop.address,
            city: shop.city,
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

      const rows = activeDimensions.map((d) => ({
        rating_id: rating.id,
        dimension_id: d.id,
        score: scores[d.id] ?? 3,
      }));
      if (rows.length) {
        const { error: sErr } = await supabase.from("rating_scores").insert(rows);
        if (sErr) throw sErr;
      }

      // Upload photos — non-fatal if individual uploads fail.
      if (photos.length) {
        const photoRows: { rating_id: string; storage_path: string }[] = [];
        for (const file of photos) {
          const ext = file.name.split(".").pop() ?? "jpg";
          const path = `${user.id}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
          const { error: uploadErr } = await supabase.storage
            .from("rating-photos")
            .upload(path, file, { contentType: file.type });
          if (!uploadErr) photoRows.push({ rating_id: rating.id, storage_path: path });
        }
        if (photoRows.length) {
          await supabase.from("rating_photos").insert(photoRows);
        }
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
    <div className={`rounded-2xl p-6 transition-colors duration-300 ${theme.softBg}`}>
      <form onSubmit={handleSubmit} className="space-y-5">
        {error && (
          <div className="rounded-xl border border-rose-200 bg-white px-3 py-2 text-sm text-rose-700">
            {error}
          </div>
        )}

        <div>
          <label className="block text-sm font-semibold text-stone-600">Tea type</label>
          <select
            value={teaTypeId}
            onChange={(e) => setTeaTypeId(e.target.value)}
            className={`mt-1 w-full rounded-xl border bg-white px-3 py-2 text-stone-800 focus:outline-none focus:ring-2 ${theme.border} ${theme.ring}`}
          >
            {teaTypes.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-semibold text-stone-600">Drink name</label>
          <input
            type="text"
            value={teaName}
            onChange={(e) => setTeaName(e.target.value)}
            placeholder="e.g. Brown sugar boba milk tea"
            className={`mt-1 w-full rounded-xl border bg-white px-3 py-2 text-stone-800 placeholder-stone-400 focus:outline-none focus:ring-2 ${theme.border} ${theme.ring}`}
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-stone-600">Shop</label>
          <div className="mt-1">
            <ShopAutocomplete apiKey={googleMapsKey} onChange={setShop} />
          </div>
          {shop && (
            <p className="mt-1 text-xs text-stone-400">
              Selected: {shop.name}
              {shop.address ? ` — ${shop.address}` : ""}
            </p>
          )}
        </div>

        <div>
          <label className="block text-sm font-semibold text-stone-600">
            Overall{" "}
            <span className={`font-bold ${theme.scoreText}`}>{overall}</span>
            <span className="text-stone-400">/5</span>
          </label>
          <input
            type="range"
            min={0}
            max={5}
            step={0.5}
            value={overall}
            onChange={(e) => setOverall(Number(e.target.value))}
            className={`mt-1 w-full ${theme.slider}`}
          />
        </div>

        {activeDimensions.length > 0 && (
          <div className="space-y-3">
            <h3 className={`text-sm font-bold ${theme.headingText}`}>Dimensions</h3>
            {activeDimensions.map((d) => (
              <div key={d.id}>
                <label className="block text-sm text-stone-600">
                  {d.name}{" "}
                  <span className={`font-bold ${theme.scoreText}`}>{scores[d.id] ?? 3}</span>
                  <span className="text-stone-400">/5</span>
                </label>
                <input
                  type="range"
                  min={0}
                  max={5}
                  step={0.5}
                  value={scores[d.id] ?? 3}
                  onChange={(e) =>
                    setScores((s) => ({ ...s, [d.id]: Number(e.target.value) }))
                  }
                  className={`mt-1 w-full ${theme.slider}`}
                />
              </div>
            ))}
          </div>
        )}

        <div>
          <label className="block text-sm font-semibold text-stone-600">Notes</label>
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            rows={3}
            className={`mt-1 w-full rounded-xl border bg-white px-3 py-2 text-stone-800 placeholder-stone-400 focus:outline-none focus:ring-2 ${theme.border} ${theme.ring}`}
            placeholder="Anything memorable about it?"
          />
        </div>

        {/* Photo upload */}
        <div>
          <label className="block text-sm font-semibold text-stone-600">
            Photos{" "}
            <span className="font-normal text-stone-400">(optional, up to {MAX_PHOTOS})</span>
          </label>

          {photoPreviews.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2">
              {photoPreviews.map((src, i) => (
                <div key={i} className="relative">
                  <img
                    src={src}
                    alt={`photo ${i + 1}`}
                    className="h-20 w-20 rounded-xl object-cover shadow-sm"
                  />
                  <button
                    type="button"
                    onClick={() => removePhoto(i)}
                    className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-white text-xs text-stone-500 shadow hover:text-rose-500"
                    aria-label="Remove photo"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}

          {photos.length < MAX_PHOTOS && (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className={`mt-2 rounded-xl border-2 border-dashed px-4 py-2 text-sm font-medium transition-colors ${theme.border} ${theme.headingText} hover:bg-white/60`}
            >
              + Add photos
            </button>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={handleFileChange}
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className={`rounded-xl px-5 py-2 text-sm font-bold disabled:opacity-50 ${theme.btn}`}
        >
          {submitting ? "Saving…" : "Save rating"}
        </button>
      </form>
    </div>
  );
}
