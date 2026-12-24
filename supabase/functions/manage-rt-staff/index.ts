import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply({ error: "Method tidak diizinkan." }, 405);

  try {
    const url = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !anonKey || !serviceKey) throw new Error("Konfigurasi server belum lengkap.");

    const authHeader = req.headers.get("Authorization") || "";
    if (!authHeader.startsWith("Bearer ")) return reply({ error: "Sesi login tidak ditemukan." }, 401);

    const callerClient = createClient(url, anonKey, {
      global: { headers: { Authorization: authHeader } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: callerData, error: callerError } = await callerClient.auth.getUser();
    if (callerError || !callerData.user) return reply({ error: "Sesi login tidak valid." }, 401);

    const admin = createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: callerRole, error: roleError } = await callerClient.rpc("get_my_role");
    if (roleError || callerRole !== "super_admin")
      return reply({ error: "Hanya Super Admin yang boleh mengelola akun." }, 403);

    const body = await req.json();
    const action = String(body.action || "");

    if (action === "list") {
      const users: any[] = [];
      const perPage = 1000;
      for (let page = 1; page <= 100; page++) {
        const { data, error } = await admin.auth.admin.listUsers({ page, perPage });
        if (error) throw error;
        users.push(...data.users);
        if (data.users.length < perPage) break;
        if (page === 100) throw new Error("Jumlah akun melewati batas aman pemuatan. Hubungi pengelola sistem.");
      }

      const ids = users.map(u => u.id);
      const profiles: any[] = [];
      const roles: any[] = [];
      for (let i = 0; i < ids.length; i += 500) {
        const chunk = ids.slice(i, i + 500);
        if (!chunk.length) continue;
        const [profileResult, roleResult] = await Promise.all([
          admin.from("profiles").select("id,nama_lengkap,email").in("id", chunk),
          admin.from("user_roles").select("user_id,role").in("user_id", chunk),
        ]);
        if (profileResult.error) throw profileResult.error;
        if (roleResult.error) throw roleResult.error;
        profiles.push(...(profileResult.data || []));
        roles.push(...(roleResult.data || []));
      }
      const profileMap = new Map(profiles.map(p => [p.id, p]));
      const roleMap = new Map(roles.map(r => [r.user_id, r.role]));
      const now = Date.now();
      return reply({
        users: users.map(u => {
          const bannedUntil = u.banned_until ? Date.parse(u.banned_until) : NaN;
          return {
            id: u.id,
            email: u.email || "",
            nama: profileMap.get(u.id)?.nama_lengkap || u.user_metadata?.full_name || "",
            role: roleMap.get(u.id) || "tanpa_role",
            aktif: !u.banned_until || (!Number.isNaN(bannedUntil) && bannedUntil <= now),
            created_at: u.created_at,
          };
        }),
      });
    }

    if (action === "create") {
      const nama = String(body.nama || "").trim();
      const email = String(body.email || "").trim().toLowerCase();
      const password = String(body.password || "");
      const role = String(body.role || "petugas");
      const allowedRoles = ["admin", "ketua_rt", "bendahara", "sekretaris", "petugas"];
      if (!nama || nama.length > 100 || !email || password.length < 8)
        return reply({ error: "Nama (maksimal 100 karakter), email, dan kata sandi minimal 8 karakter wajib diisi." }, 400);
      if (!allowedRoles.includes(role))
        return reply({ error: "Peran akun tidak valid." }, 400);

      const { data, error } = await admin.auth.admin.createUser({
        email, password, email_confirm: true, user_metadata: { full_name: nama },
      });
      if (error) throw error;
      const userId = data.user.id;

      const { error: profileError } = await admin.from("profiles")
        .insert({ id: userId, nama_lengkap: nama, email });
      if (profileError) {
        await admin.auth.admin.deleteUser(userId);
        throw profileError;
      }
      const { error: roleInsertError } = await admin.from("user_roles")
        .insert({ user_id: userId, role });
      if (roleInsertError) {
        await admin.from("profiles").delete().eq("id", userId);
        await admin.auth.admin.deleteUser(userId);
        throw roleInsertError;
      }
      return reply({ success: true, id: userId });
    }

    const userId = String(body.id || "");
    if (!userId) return reply({ error: "ID akun wajib diisi." }, 400);
    if (!["update", "update_email", "update_password", "set_role", "disable", "enable", "reset"].includes(action))
      return reply({ error: "Aksi tidak dikenal." }, 400);
    if (userId === callerData.user.id && ["disable", "reset"].includes(action))
      return reply({ error: "Tindakan ini tidak dapat dilakukan pada akun Super Admin yang sedang digunakan." }, 400);

    const { data: targetRole, error: targetRoleError } = await admin.from("user_roles")
      .select("role").eq("user_id", userId).maybeSingle();
    if (targetRoleError) throw targetRoleError;
    if (!targetRole || targetRole.role === "super_admin")
      return reply({ error: "Akun target tidak memiliki role operasional yang dapat dikelola." }, 400);

    if (action === "set_role") {
      const nextRole = String(body.role || "");
      const allowedRoles = ["admin", "ketua_rt", "bendahara", "sekretaris", "petugas"];
      if (!allowedRoles.includes(nextRole))
        return reply({ error: "Peran akun tidak valid." }, 400);
      const { error } = await admin.from("user_roles")
        .update({ role: nextRole })
        .eq("user_id", userId);
      if (error) throw error;
      return reply({ success: true });
    }

    if (action === "update") {
      const nama = String(body.nama || "").trim();
      if (!nama || nama.length > 100)
        return reply({ error: "Nama wajib diisi dan maksimal 100 karakter." }, 400);

      const { data: oldUserData, error: oldUserError } = await admin.auth.admin.getUserById(userId);
      if (oldUserError) throw oldUserError;
      const oldMetadata = oldUserData.user.user_metadata || {};
      const { error: authUpdateError } = await admin.auth.admin.updateUserById(userId, {
        user_metadata: { ...oldMetadata, full_name: nama },
      });
      if (authUpdateError) throw authUpdateError;

      const { error: profileError } = await admin.from("profiles").upsert({
        id: userId, nama_lengkap: nama, email: oldUserData.user.email || "",
        updated_at: new Date().toISOString(),
      }, { onConflict: "id" });
      if (profileError) {
        await admin.auth.admin.updateUserById(userId, { user_metadata: oldMetadata });
        throw profileError;
      }
      return reply({ success: true });
    }

    if (action === "update_password") {
      const password = String(body.password || "");
      if (password.length < 8 || password.length > 72) {
        return reply({ error: "Kata sandi harus terdiri dari 8 sampai 72 karakter." }, 400);
      }
      const { error: passwordError } = await admin.auth.admin.updateUserById(userId, { password });
      if (passwordError) throw passwordError;
      return reply({ success: true });
    }

    if (action === "update_email") {
      const email = String(body.email || "").trim().toLowerCase();
      const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!email || email.length > 254 || !emailPattern.test(email))
        return reply({ error: "Format email tidak valid." }, 400);

      const { data: oldUserData, error: oldUserError } = await admin.auth.admin.getUserById(userId);
      if (oldUserError) throw oldUserError;
      const oldEmail = String(oldUserData.user.email || "").trim().toLowerCase();
      if (!oldEmail) return reply({ error: "Akun target tidak memiliki email yang dapat diubah." }, 400);
      if (email === oldEmail) return reply({ success: true, unchanged: true, email });

      const { error: authEmailError } = await admin.auth.admin.updateUserById(userId, { email });
      if (authEmailError) throw authEmailError;

      const { error: profileEmailError } = await admin.from("profiles")
        .update({ email, updated_at: new Date().toISOString() })
        .eq("id", userId);
      if (profileEmailError) {
        const { error: rollbackError } = await admin.auth.admin.updateUserById(userId, { email: oldEmail });
        if (rollbackError) {
          throw new Error("Email Auth berhasil berubah, tetapi sinkronisasi profil dan pemulihan email lama gagal. Perlu pemeriksaan Super Admin.");
        }
        throw profileEmailError;
      }
      return reply({ success: true, email });
    }

    if (action === "disable" || action === "enable") {
      const { error } = await admin.auth.admin.updateUserById(userId, {
        ban_duration: action === "disable" ? "876000h" : "none",
      });
      if (error) throw error;
      return reply({ success: true });
    }

    if (action === "reset") {
      const { data: userData, error: userError } = await admin.auth.admin.getUserById(userId);
      if (userError) throw userError;
      if (!userData.user.email) return reply({ error: "Akun tidak memiliki email." }, 400);
      const { data, error } = await admin.auth.admin.generateLink({
        type: "recovery", email: userData.user.email,
      });
      if (error) throw error;
      return reply({
        success: true,
        action_link: data.properties?.action_link || null,
        email: userData.user.email,
      });
    }

    return reply({ error: "Aksi tidak dikenal." }, 400);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Terjadi kesalahan pada server.";
    return reply({ error: message }, 400);
  }
});