"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { getTeaTheme, nameToSlug, teaIcon } from "@/lib/teaTheme";

export type TeaRow = {
  tea_id: string;
  tea_name: string;
  tea_type_name: string;
  avg_overall: number | null;
  creator_display: string | null;
  first_photo: string | null;
  tea_created_at: string | null;
  shop_name: string | null;
  shop_city: string | null;
};

type SortCol = "tea_name" | "shop_name" | "shop_city" | "creator_display" | "avg_overall" | "tea_created_at";

export function TeaTable({
  rows,
  showFilters = true,
  theme: themeProp,
}: {
  rows: TeaRow[];
  showFilters?: boolean;
  theme?: ReturnType<typeof getTeaTheme>;
}) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const theme = themeProp ?? getTeaTheme();
  // derive a border-*-100 class from the divide-*-100 divider token
  const lightBorder = theme.divider.replace("divide-", "border-");
  const INPUT = `w-full rounded border border-stone-200 bg-white px-2 py-1 text-xs text-stone-700 placeholder-stone-300 focus:outline-none focus:ring-1 ${theme.ring}`;

  const [sortCol, setSortCol] = useState<SortCol | null>("tea_created_at");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [filterDrink, setFilterDrink] = useState("");
  const [filterShop, setFilterShop] = useState("");
  const [filterCity, setFilterCity] = useState("");
  const [filterUser, setFilterUser] = useState("");
  const [filterScoreMin, setFilterScoreMin] = useState("");
  const [filterDateFrom, setFilterDateFrom] = useState("");

  function handleSort(col: SortCol) {
    if (sortCol === col) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortCol(col);
      setSortDir("asc");
    }
  }

  const visible = useMemo(() => {
    let result = [...rows];

    if (filterDrink) {
      const q = filterDrink.toLowerCase();
      result = result.filter((r) => r.tea_name.toLowerCase().includes(q));
    }
    if (filterShop) {
      const q = filterShop.toLowerCase();
      result = result.filter((r) => (r.shop_name ?? "").toLowerCase().includes(q));
    }
    if (filterCity) {
      const q = filterCity.toLowerCase();
      result = result.filter((r) => (r.shop_city ?? "").toLowerCase().includes(q));
    }
    if (filterUser) {
      const q = filterUser.toLowerCase();
      result = result.filter((r) =>
        (r.creator_display ?? "").toLowerCase().includes(q)
      );
    }
    if (filterScoreMin !== "") {
      const min = Number(filterScoreMin);
      result = result.filter(
        (r) => r.avg_overall != null && Number(r.avg_overall) >= min
      );
    }
    if (filterDateFrom) {
      result = result.filter(
        (r) => r.tea_created_at != null && r.tea_created_at.slice(0, 10) >= filterDateFrom
      );
    }

    if (sortCol) {
      result.sort((a, b) => {
        const av = a[sortCol] ?? "";
        const bv = b[sortCol] ?? "";
        const cmp = av < bv ? -1 : av > bv ? 1 : 0;
        return sortDir === "asc" ? cmp : -cmp;
      });
    }

    return result;
  }, [rows, sortCol, sortDir, filterDrink, filterShop, filterCity, filterUser, filterScoreMin, filterDateFrom]);

  if (rows.length === 0) {
    return (
      <p className="mt-3 text-stone-500">No teas yet. Add one from the Rate page.</p>
    );
  }

  function arrow(col: SortCol) {
    if (sortCol !== col) return <span className="ml-1 text-stone-300">↕</span>;
    return (
      <span className={`ml-1 ${theme.scoreText}`}>{sortDir === "asc" ? "↑" : "↓"}</span>
    );
  }

  const thSort =
    "px-4 py-2.5 font-semibold cursor-pointer select-none hover:text-stone-700 whitespace-nowrap";

  return (
    <div className={`mt-4 overflow-x-auto rounded-2xl border bg-white shadow-sm ${theme.border}`}>
      <table className="w-full text-sm">
        <thead className={`${theme.tableHead} text-left text-stone-500`}>
          {/* Sort row */}
          <tr>
            <th className="w-14 px-3 py-2.5" />
            <th className={thSort} onClick={() => handleSort("tea_name")}>
              Drink {arrow("tea_name")}
            </th>
            <th className={thSort} onClick={() => handleSort("shop_name")}>
              Shop {arrow("shop_name")}
            </th>
            <th className={thSort} onClick={() => handleSort("shop_city")}>
              City {arrow("shop_city")}
            </th>
            <th className={thSort} onClick={() => handleSort("creator_display")}>
              User {arrow("creator_display")}
            </th>
            <th
              className={`${thSort} text-right`}
              onClick={() => handleSort("avg_overall")}
            >
              Total Score {arrow("avg_overall")}
            </th>
            <th
              className={`${thSort} text-right`}
              onClick={() => handleSort("tea_created_at")}
            >
              Date &amp; Time {arrow("tea_created_at")}
            </th>
          </tr>
          {/* Filter row */}
          {showFilters && (
            <tr className={`border-t ${lightBorder}`}>
              <td className="px-3 pb-2" />
              <td className="px-4 pb-2">
                <input
                  type="text"
                  value={filterDrink}
                  onChange={(e) => setFilterDrink(e.target.value)}
                  placeholder="Filter drinks…"
                  className={INPUT}
                />
              </td>
              <td className="px-4 pb-2">
                <input
                  type="text"
                  value={filterShop}
                  onChange={(e) => setFilterShop(e.target.value)}
                  placeholder="Filter shops…"
                  className={INPUT}
                />
              </td>
              <td className="px-4 pb-2">
                <input
                  type="text"
                  value={filterCity}
                  onChange={(e) => setFilterCity(e.target.value)}
                  placeholder="Filter cities…"
                  className={INPUT}
                />
              </td>
              <td className="px-4 pb-2">
                <input
                  type="text"
                  value={filterUser}
                  onChange={(e) => setFilterUser(e.target.value)}
                  placeholder="Filter users…"
                  className={INPUT}
                />
              </td>
              <td className="px-4 pb-2">
                <input
                  type="number"
                  value={filterScoreMin}
                  onChange={(e) => setFilterScoreMin(e.target.value)}
                  placeholder="Min score"
                  min={0}
                  max={5}
                  step={0.5}
                  className={`${INPUT} text-right`}
                />
              </td>
              <td className="px-4 pb-2">
                <input
                  type="date"
                  value={filterDateFrom}
                  onChange={(e) => setFilterDateFrom(e.target.value)}
                  className={`${INPUT} text-right`}
                />
              </td>
            </tr>
          )}
        </thead>
        <tbody className={`divide-y ${theme.divider}`}>
          {visible.length === 0 ? (
            <tr>
              <td
                colSpan={7}
                className="px-4 py-8 text-center text-sm text-stone-400"
              >
                No results match your filters.
              </td>
            </tr>
          ) : (
            visible.map((r) => {
              const slug = nameToSlug(r.tea_type_name);
              const theme = getTeaTheme(slug);
              const photoUrl = r.first_photo
                ? `${supabaseUrl}/storage/v1/object/public/rating-photos/${r.first_photo}`
                : null;

              return (
                <tr key={r.tea_id} className={theme.rowHover}>
                  <td className="py-2 pl-3">
                    {photoUrl ? (
                      <img
                        src={photoUrl}
                        alt=""
                        className="h-10 w-10 rounded-lg object-cover"
                      />
                    ) : (
                      <div className={`flex h-10 w-10 items-center justify-center rounded-lg text-xl ${theme.softBg}`}>
                        {teaIcon(slug)}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-2">
                    <Link
                      href={`/teas/${r.tea_id}`}
                      className={`font-medium hover:underline ${theme.linkText}`}
                    >
                      {r.tea_name}
                    </Link>
                  </td>
                  <td className="px-4 py-2 text-stone-500">{r.shop_name ?? "—"}</td>
                  <td className="px-4 py-2 text-stone-500">{r.shop_city ?? "—"}</td>
                  <td className="px-4 py-2 text-stone-500">
                    {r.creator_display ?? "—"}
                  </td>
                  <td className={`px-4 py-2 text-right font-bold ${theme.scoreText}`}>
                    {r.avg_overall != null ? Number(r.avg_overall).toFixed(1) : "—"}
                  </td>
                  <td
                    suppressHydrationWarning
                    className="px-4 py-2 text-right text-stone-400 whitespace-nowrap"
                  >
                    {r.tea_created_at
                      ? new Date(r.tea_created_at).toLocaleString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                          hour: "numeric",
                          minute: "2-digit",
                        })
                      : "—"}
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}
