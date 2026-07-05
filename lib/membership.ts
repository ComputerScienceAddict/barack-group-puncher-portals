import type { SupabaseClient } from "@supabase/supabase-js";
import { getRpcErrorMessage } from "@/lib/company";

export async function ensureCompanyMembership(
  supabase: SupabaseClient,
  options: { fullName?: string } = {}
) {
  const companyId = process.env.NEXT_PUBLIC_COMPANY_ID;

  const { data, error } = await supabase.rpc("register_self_as_member", {
    p_role: "worker",
    p_full_name: options.fullName?.trim() || null,
    p_company_id: companyId || null
  });

  if (error) {
    throw new Error(getRpcErrorMessage(error));
  }

  return data;
}
