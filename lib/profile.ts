import type { SupabaseClient } from "@supabase/supabase-js";

export type PortalRole = "worker" | "admin";

export async function getPortalRole(supabase: SupabaseClient): Promise<PortalRole> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return "worker";

  const { data } = await supabase
    .from("profiles")
    .select("portal_role")
    .eq("id", user.id)
    .maybeSingle();

  return data?.portal_role === "admin" ? "admin" : "worker";
}
