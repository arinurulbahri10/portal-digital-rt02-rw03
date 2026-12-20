import type { SupabaseClient } from "@supabase/supabase-js";

export function signInWithPassword(
  client: SupabaseClient,
  email: string,
  password: string
) {
  return client.auth.signInWithPassword({ email, password });
}

export function updateAccountProfile(
  client: SupabaseClient,
  fullName: string
) {
  return client.auth.updateUser({
    data: {
      full_name: fullName,
      name: fullName,
      nama_lengkap: fullName,
    },
  });
}

export function signOutLocal(client: SupabaseClient) {
  return client.auth.signOut({ scope: "local" });
}
