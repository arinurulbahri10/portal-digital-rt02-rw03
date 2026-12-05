import type { SupabaseClient } from "@supabase/supabase-js";

export function invokeAdminManagement(
  supabase: SupabaseClient,
  action: string,
  payload: Record<string, unknown> = {}
) {
  return supabase.functions.invoke("manage-rt-staff", {
    body: { action, ...payload },
  });
}
