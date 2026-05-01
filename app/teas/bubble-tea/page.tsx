import Link from "next/link";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getTeaTheme } from "@/lib/teaTheme";
import { TeaTable, type TeaRow } from "@/components/TeaTable";

export const dynamic = "force-dynamic";

export default async function BubbleTeaPage() {
  const supabase = createSupabaseServerClient();
  const { data } = await supabase
    .from("tea_average_scores")
    .select("tea_id, tea_name, tea_type_name, avg_overall, creator_display, first_photo, tea_created_at, shop_name, shop_city")
    .eq("tea_type_name", "Bubble Tea")
    .order("avg_overall", { ascending: false, nullsFirst: false });

  const rows = (data ?? []) as TeaRow[];
  const theme = getTeaTheme("bubble-tea");

  return (
    <div>
      <Link href="/teas" className="text-sm text-stone-400 hover:text-stone-600">
        ← All teas
      </Link>
      <h1 className={`mt-2 text-2xl font-bold ${theme.headingText}`}>Bubble Tea</h1>
      <TeaTable rows={rows} theme={theme} />
    </div>
  );
}
