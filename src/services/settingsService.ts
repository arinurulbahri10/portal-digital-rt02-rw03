import { supabase } from "../lib/supabase";

type SupabaseClient = NonNullable<typeof supabase>;
type RtOfficerInput = { jabatan: string; nama: string };

export function saveRtSettingsAndOfficers(
  client: SupabaseClient,
  settings: Record<string, unknown>,
  officers: RtOfficerInput[]
) {
  return client.rpc("simpan_pengaturan_rt_dan_pengurus", {
    p_pengaturan: settings,
    p_pengurus: officers,
  });
}
