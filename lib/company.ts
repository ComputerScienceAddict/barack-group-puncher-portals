import type { SupabaseClient } from "@supabase/supabase-js";

export async function resolveCompanyId(supabase: SupabaseClient, userId: string) {
  const envCompanyId = process.env.NEXT_PUBLIC_COMPANY_ID;
  if (envCompanyId) return envCompanyId;

  const { data: profile } = await supabase
    .from("profiles")
    .select("default_company_id")
    .eq("id", userId)
    .maybeSingle();

  if (profile?.default_company_id) return profile.default_company_id as string;

  const { data: membership } = await supabase
    .from("company_members")
    .select("company_id")
    .eq("user_id", userId)
    .eq("status", "active")
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  return membership?.company_id as string | undefined;
}

export function getRpcErrorMessage(error: { message?: string } | null) {
  if (!error?.message) return "Something went wrong.";
  return error.message.replace(/^.*?: /, "");
}
