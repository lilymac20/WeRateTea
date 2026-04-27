"use client";

import { useMemo, useState } from "react";
import type { RatingDimension, TeaType } from "@/lib/types";

type Props = {
  teaTypes: TeaType[];
  dimensions: RatingDimension[];
};

export default function DimensionAdmin({ teaTypes, dimensions }: Props) {
  const [activeType, setActiveType] = useState(teaTypes[0]?.id ?? "");
  const filtered = useMemo(
    () => dimensions.filter((d) => d.tea_type_id === activeType),
    [dimensions, activeType]
  );

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        {teaTypes.map((t) => (
          <button
            key={t.id}
            onClick={() => setActiveType(t.id)}
            className={`rounded px-3 py-1 text-sm ${
              activeType === t.id
                ? "bg-stone-900 text-white"
                : "border border-stone-300 bg-white"
            }`}
          >
            {t.name}
          </button>
        ))}
      </div>
      <ul className="divide-y divide-stone-200 rounded-md border border-stone-200 bg-white">
        {filtered.length === 0 && (
          <li className="px-4 py-3 text-sm text-stone-600">No dimensions configured.</li>
        )}
        {filtered.map((d) => (
          <li key={d.id} className="flex items-center justify-between px-4 py-3 text-sm">
            <div>
              <span className="font-medium">{d.name}</span>
              <span className="ml-2 text-xs text-stone-500">order {d.display_order}</span>
            </div>
            <span
              className={`rounded px-2 py-0.5 text-xs ${
                d.active ? "bg-green-100 text-green-800" : "bg-stone-100 text-stone-600"
              }`}
            >
              {d.active ? "active" : "inactive"}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
