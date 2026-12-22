import type { Dispatch, FormEvent, SetStateAction } from "react";
import { supabase } from "../lib/supabase";
import { signInWithPassword, signOutLocal, updateAccountProfile } from "../services/authService";
import type { Notice, Role } from "../types";
import type { ConfirmationConfig, ConfirmationState } from "../utils/confirmation";

type Props = {
  email: string;
  password: string;
  profileNameDraft: string;
  setProfileSaving: Dispatch<SetStateAction<boolean>>;
  setNotice: Dispatch<SetStateAction<Notice | null>>;
  setSignedIn: Dispatch<SetStateAction<boolean>>;
  setRole: Dispatch<SetStateAction<Role | null>>;
  setPassword: Dispatch<SetStateAction<string>>;
  setAccountName: Dispatch<SetStateAction<string>>;
  setProfileNameDraft: Dispatch<SetStateAction<string>>;
  setAccountMenuOpen: Dispatch<SetStateAction<boolean>>;
  setSidebarOpen: Dispatch<SetStateAction<boolean>>;
  setActive: Dispatch<SetStateAction<any>>;
  setConfirmation: Dispatch<SetStateAction<ConfirmationState | null>>;
  requestConfirmation: (config: ConfirmationConfig) => void;
};

export function useAccountActions({
  email,
  password,
  profileNameDraft,
  setProfileSaving,
  setNotice,
  setSignedIn,
  setRole,
  setPassword,
  setAccountName,
  setProfileNameDraft,
  setAccountMenuOpen,
  setSidebarOpen,
  setActive,
  setConfirmation,
  requestConfirmation,
}: Props) {
  async function signIn(event: FormEvent) {
    event.preventDefault();
    setNotice(null);
    if (!supabase) {
      setNotice({ type: "error", text: "Konfigurasi Supabase belum tersedia." });
      return;
    }
    const { error } = await signInWithPassword(supabase, email, password);
    if (error) setNotice({ type: "error", text: error.message });
  }

  async function saveMyProfile(event: FormEvent) {
    event.preventDefault();
    if (!supabase) return;
    const cleanName = profileNameDraft.trim();
    if (!cleanName) {
      setNotice({ type: "error", text: "Nama lengkap tidak boleh kosong." });
      return;
    }
    setProfileSaving(true);
    try {
      const { error } = await updateAccountProfile(supabase, cleanName);
      if (error) {
        setNotice({ type: "error", text: "Gagal menyimpan profil: " + error.message });
        return;
      }
      setAccountName(cleanName);
      setNotice({ type: "success", text: "Nama profil berhasil diperbarui." });
    } catch (error) {
      setNotice({
        type: "error",
        text: error instanceof Error
          ? "Gagal menyimpan profil: " + error.message
          : "Terjadi kesalahan saat menyimpan profil.",
      });
    } finally {
      setProfileSaving(false);
    }
  }

  async function signOut() {
    if (!supabase) return;
    const { error } = await signOutLocal(supabase);
    const missingSession = Boolean(
      error &&
      (error.name === "AuthSessionMissingError" ||
        error.message?.toLowerCase().includes("auth session missing"))
    );
    if (error && !missingSession) {
      setNotice({ type: "error", text: "Gagal mengakhiri sesi lokal: " + error.message });
      return;
    }
    setSignedIn(false);
    setRole(null);
    setPassword("");
    setAccountName("Pengurus");
    setProfileNameDraft("");
    setAccountMenuOpen(false);
    setSidebarOpen(false);
    setActive("Dashboard");
    setConfirmation(null);
    setNotice({
      type: "success",
      text: missingSession
        ? "Sesi lokal sudah tidak tersedia. Anda telah keluar dari portal pada perangkat ini."
        : "Berhasil keluar dari akun pada perangkat ini.",
    });
  }

  function requestSignOut() {
    requestConfirmation({
      title: "Keluar dari akun?",
      message: "Apakah kamu yakin ingin keluar dari Portal Digital RT 02 / RW 03?",
      confirmLabel: "Ya, keluar",
      tone: "danger",
      onConfirm: signOut,
    });
  }

  return { signIn, saveMyProfile, requestSignOut };
}
