import Link from "next/link";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getTeaTheme, nameToSlug } from "@/lib/teaTheme";
import { TeaTable, type TeaRow } from "@/components/TeaTable";

export const dynamic = "force-dynamic";

const TEA_TYPES = [
  { name: "Matcha", slug: "matcha" },
  { name: "Chai", slug: "chai" },
  { name: "Bubble Tea", slug: "bubble-tea" },
];

export default async function TeasPage() {
  const supabase = createSupabaseServerClient();
  const { data } = await supabase
    .from("tea_average_scores")
    .select("tea_id, tea_name, tea_type_name, avg_overall, creator_display, first_photo, tea_created_at, shop_name, shop_city")
    .order("avg_overall", { ascending: false, nullsFirst: false });

  const rows = (data ?? []) as TeaRow[];

  return (
    <div className="space-y-10">
      {TEA_TYPES.map(({ name, slug }) => {
        const theme = getTeaTheme(slug);
        const typeRows = rows.filter((r) => nameToSlug(r.tea_type_name) === slug);
        return (
          <section key={slug}>
            <div className="flex items-center justify-between">
              <Link href={`/teas/${slug}`} className={`text-xl font-semibold hover:underline ${theme.headingText}`}>
                {name}
              </Link>
              <Link href={`/teas/${slug}`} className={`text-sm hover:underline ${theme.linkText}`}>
                View all →
              </Link>
            </div>
            <TeaTable rows={typeRows} showFilters={false} theme={theme} />
          </section>
        );
      })}
    </div>
  );
}
