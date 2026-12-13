import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import Dashboard from "@/components/Dashboard";

export default async function HomePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Fetch lists
  const { data: lists } = await supabase
    .from("lists")
    .select("id, name, user_id, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: true });

  // Fetch all items for the user's lists
  const listIds = lists?.map((l) => l.id) || [];
  let items: any[] = [];

  if (listIds.length > 0) {
    const { data } = await supabase
      .from("items")
      .select("id, list_id, text, is_done, created_at, position")
      .in("list_id", listIds)
      .order("position", { ascending: true });
    items = data || [];
  }

  // Attach open counts
  const listsWithCounts = (lists || []).map((list) => ({
    ...list,
    open_count: items.filter((i) => i.list_id === list.id && !i.is_done).length,
  }));

  return (
    <Dashboard
      userEmail={user.email || ""}
      initialLists={listsWithCounts}
      initialItems={items}
    />
  );
}
