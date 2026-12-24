// Read-only snapshot of deployed admin-users v2 retrieved 2026-12-24.
// Historical reference only; do not deploy. Its account-disable implementation
// deletes user_roles rows and conflicts with manage-rt-staff's Auth ban approach.

import { createClient } from "npm:@supabase/supabase-js@2.89.0";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: cors });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply({ error: "Method tidak diizinkan." }, 405);

  try {
    const url = Deno.env.get("SUPABASE_URL") ?? "";
    const anon = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
    const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    const authorization = req.headers.get("Authorization") ?? "";
    if (!url || !anon || !service || !authorization.startsWith("Bearer ")) {
      return reply({ error: "Konfigurasi atau sesi autentikasi tidak tersedia." }, 500);
    }

    const caller = createClient(url, anon, {
      global: { headers: { Authorization: authorization } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: userData, error: userError } = await caller.auth.getUser();
    if (userError || !userData.user) return reply({ error: "Sesi tidak valid. Silakan masuk kembali." }, 401);

    const { data: callerRole, error: roleError } = await caller.rpc("get_my_role");
    if (roleError || callerRole !== "super_admin") return reply({ error: "Akses ditolak. Hanya Super Admin." }, 403);

    const admin = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
    const body = await req.json();
    const action = String(body.action ?? "");

    if (action === "list") {
      const [{ data: users, error: usersError }, { data: roles, error: rolesError }, { data: profiles, error: profilesError }] = await Promise.all([
        admin.auth.admin.listUsers({ page: 1, perPage: 200 }),
        admin.from("user_roles").select("user_id,role"),
        admin.from("profiles").select("id,nama_lengkap,email"),
      ]);
      if (usersError || rolesError || profilesError) throw usersError ?? rolesError ?? profilesError;
      const roleMap = new Map((roles ?? []).map((x: any) => [x.user_id, x.role]));
      const profileMap = new Map((profiles ?? []).map((x: any) => [x.id, x]));
      return reply({ users: (users ?? []).map((u: any) => ({
        id: u.id, email: u.email, role: roleMap.get(u.id) ?? null,
        nama_lengkap: profileMap.get(u.id)?.nama_lengkap ?? "",
        last_sign_in_at: u.last_sign_in_at ?? null,
        created_at: u.created_at,
      })) });
    }

    if (action === "create") {
      const email = String(body.email ?? "").trim().toLowerCase();
      const password = String(body.password ?? "");
      const name = String(body.nama_lengkap ?? "").trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return reply({ error: "Alamat email tidak valid." }, 400);
      if (password.length < 8) return reply({ error: "Kata sandi minimal 8 karakter." }, 400);
      if (!name) return reply({ error: "Nama lengkap wajib diisi." }, 400);
      const { data: created, error: createError } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
      if (createError || !created.user) return reply({ error: createError?.message ?? "Akun gagal dibuat." }, 400);
      const userId = created.user.id;
      const { error: profileError } = await admin.from("profiles").upsert({ id: userId, nama_lengkap: name, email }, { onConflict: "id" });
      const { error: roleInsertError } = await admin.from("user_roles").insert({ user_id: userId, role: "admin" });
      if (profileError || roleInsertError) {
        await admin.auth.admin.deleteUser(userId);
        throw profileError ?? roleInsertError;
      }
      return reply({ ok: true, message: "Akun Admin berhasil dibuat." });
    }

    if (action === "reset_password") {
      const userId = String(body.user_id ?? "");
      const password = String(body.password ?? "");
      if (!userId || password.length < 8) return reply({ error: "ID akun atau kata sandi minimal 8 karakter tidak valid." }, 400);
      const { data: targetRole, error: targetRoleError } = await admin.from("user_roles").select("role").eq("user_id", userId).maybeSingle();
      if (targetRoleError) throw targetRoleError;
      if (!targetRole || targetRole.role !== "admin") return reply({ error: "Hanya akun Admin yang dapat diatur dari menu ini." }, 403);
      const { error } = await admin.auth.admin.updateUserById(userId, { password });
      if (error) throw error;
      return reply({ ok: true, message: "Kata sandi Admin berhasil diperbarui." });
    }

    if (action === "set_active") {
      const userId = String(body.user_id ?? "");
      const active = Boolean(body.active);
      if (!userId) return reply({ error: "ID akun tidak valid." }, 400);
      const { data: targetRole, error: targetRoleError } = await admin.from("user_roles").select("role").eq("user_id", userId).maybeSingle();
      if (targetRoleError) throw targetRoleError;
      if (active) {
        if (targetRole) return reply({ ok: true, message: "Akun sudah aktif." });
        const { error } = await admin.from("user_roles").insert({ user_id: userId, role: "admin" });
        if (error) throw error;
      } else {
        if (!targetRole) return reply({ ok: true, message: "Akun sudah nonaktif." });
        if (targetRole.role !== "admin") return reply({ error: "Akun Super Admin tidak dapat dinonaktifkan dari menu ini." }, 403);
        if (userId === userData.user.id) return reply({ error: "Anda tidak dapat menonaktifkan akun sendiri." }, 400);
        const { error } = await admin.from("user_roles").delete().eq("user_id", userId).eq("role", "admin");
        if (error) throw error;
      }
      return reply({ ok: true, message: active ? "Akun Admin diaktifkan." : "Akun Admin dinonaktifkan." });
    }

    return reply({ error: "Aksi tidak dikenali." }, 400);
  } catch (error) {
    console.error("admin-users:", error);
    return reply({ error: error instanceof Error ? error.message : "Terjadi kesalahan pada server." }, 500);
  }
});