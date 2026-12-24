import type { SupabaseClient } from "@supabase/supabase-js";

type AdminAction = "list" | "create" | "update_password" | "set_role" | "enable" | "disable";

export function invokeAdminManagement(
  supabase: SupabaseClient,
  action: AdminAction,
  payload: Record<string, unknown> = {}
) {
  return supabase.functions.invoke("manage-rt-staff", {
    body: { action, ...payload },
  });
}

export function listAdminAccounts(client: SupabaseClient) {
  return invokeAdminManagement(client, "list");
}

export function createAdminAccount(
  client: SupabaseClient,
  input: { nama: string; email: string; password: string; role: string }
) {
  return invokeAdminManagement(client, "create", input);
}

export function updateAdminAccountPassword(
  client: SupabaseClient,
  input: { id: string; password: string }
) {
  return invokeAdminManagement(client, "update_password", input);
}

export function updateAdminAccountRole(client: SupabaseClient, id: string, role: string) {
  return invokeAdminManagement(client, "set_role", { id, role });
}

export function setAdminAccountActive(
  client: SupabaseClient,
  id: string,
  active: boolean
) {
  return invokeAdminManagement(client, active ? "enable" : "disable", { id });
}
