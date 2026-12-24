import type { Dispatch, SetStateAction } from "react";
import type { Notice, Role } from "../types";
import { supabase } from "../lib/supabase";
import {
  createAdminAccount,
  listAdminAccounts,
  setAdminAccountActive,
  updateAdminAccountPassword,
  updateAdminAccountRole,
} from "../services/adminService";

type AdminForm = {
  nama_lengkap: string;
  email: string;
  password: string;
  role: string;
};

type ConfirmationConfig = {
  title: string;
  message: string;
  details?: string[];
  confirmLabel: string;
  tone?: "danger" | "warning" | "primary";
  onConfirm: () => void;
};

type UseAdminAccountManagementOptions = {
  role: Role | null;
  adminForm: AdminForm;
  setAdminForm: Dispatch<SetStateAction<AdminForm>>;
  adminBusy: boolean;
  setAdminBusy: Dispatch<SetStateAction<boolean>>;
  setAdminUsers: Dispatch<SetStateAction<any[]>>;
  setNotice: Dispatch<SetStateAction<Notice | null>>;
  requestConfirmation: (config: ConfirmationConfig) => void;
};

export function useAdminAccountManagement({
  role,
  adminForm,
  setAdminForm,
  adminBusy,
  setAdminBusy,
  setAdminUsers,
  setNotice,
  requestConfirmation,
}: UseAdminAccountManagementOptions) {
  async function manageAdminUsers(action: string, payload: Record<string, unknown> = {}) {
    if (!supabase || role !== "super_admin") return null;
    const { data, error } = await (
      action === "list"
        ? listAdminAccounts(supabase)
        : action === "create"
          ? createAdminAccount(supabase, payload as { nama: string; email: string; password: string; role: string })
          : action === "update_password"
            ? updateAdminAccountPassword(supabase, payload as { id: string; password: string })
            : action === "set_role"
              ? updateAdminAccountRole(supabase, String(payload.id || ""), String(payload.role || ""))
              : setAdminAccountActive(supabase, String(payload.id || ""), action === "enable")
    );
    if (error) {
      setNotice({ type: "error", text: data?.error || error.message || "Permintaan pengelolaan akun gagal." });
      return null;
    }
    if (data?.error) {
      setNotice({ type: "error", text: data.error });
      return null;
    }
    return data;
  }

  async function loadAdminUsers() {
    const data = await manageAdminUsers("list");
    if (data?.users) setAdminUsers(data.users);
  }

  async function createAdmin(event: { preventDefault: () => void }) {
    event.preventDefault();
    if (adminBusy) return;
    setAdminBusy(true);
    try {
      const data = await manageAdminUsers("create", {
        nama: adminForm.nama_lengkap,
        email: adminForm.email,
        password: adminForm.password,
        role: adminForm.role,
      });
      if (data?.success) {
        setNotice({ type: "success", text: "Akun Admin berhasil dibuat." });
        setAdminForm({ nama_lengkap: "", email: "", password: "", role: "petugas" });
        await loadAdminUsers();
      }
    } catch (error) {
      setNotice({
        type: "error",
        text: error instanceof Error
          ? "Gagal membuat akun Admin: " + error.message
          : "Terjadi kesalahan saat membuat akun Admin.",
      });
    } finally {
      setAdminBusy(false);
    }
  }

  async function resetAdminPassword(userId: string) {
    const password = window.prompt("Masukkan kata sandi baru (minimal 8 karakter):");
    if (password === null) return;
    if (password.length < 8) {
      setNotice({ type: "error", text: "Kata sandi minimal 8 karakter." });
      return;
    }
    const data = await manageAdminUsers("update_password", { id: userId, password });
    if (data?.success) setNotice({ type: "success", text: "Kata sandi Admin berhasil diperbarui." });
  }

  async function updateAdminRole(userId: string, nextRole: string) {
    const data = await manageAdminUsers("set_role", { id: userId, role: nextRole });
    if (data?.success) {
      setNotice({ type: "success", text: "Peran akun berhasil diperbarui." });
      await loadAdminUsers();
    }
  }

  function toggleAdminUser(userId: string, active: boolean) {
    requestConfirmation({
      title: active ? "Aktifkan Akun Admin?" : "Nonaktifkan Akun Admin?",
      message: active
        ? "Akun ini akan dapat digunakan kembali untuk masuk ke portal."
        : "Akun ini tidak dapat digunakan untuk masuk sampai diaktifkan kembali.",
      confirmLabel: active ? "Ya, Aktifkan" : "Ya, Nonaktifkan",
      tone: active ? "primary" : "warning",
      onConfirm: async () => {
        const data = await manageAdminUsers(active ? "enable" : "disable", { id: userId });
        if (data?.success) {
          setNotice({ type: "success", text: active ? "Akun Admin diaktifkan." : "Akun Admin dinonaktifkan." });
          await loadAdminUsers();
        }
      },
    });
  }

  return { loadAdminUsers, createAdmin, resetAdminPassword, toggleAdminUser, updateAdminRole };
}
