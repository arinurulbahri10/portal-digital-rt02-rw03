import type { Role } from "../types";

const ROLE_PAGES: Record<Exclude<Role, "admin">, readonly string[]> = {
  super_admin: [
    "Dashboard", "Data Keluarga", "Iuran & Tagihan", "Pembayaran",
    "Buku Kas", "Laporan", "Pengumuman", "Pengecualian Iuran", "Pengaturan",
    "Kategori Kas", "Profil Akun", "Peran & Akses", "Lainnya",
  ],
  ketua_rt: [
    "Dashboard", "Data Keluarga", "Iuran & Tagihan", "Pembayaran",
    "Buku Kas", "Laporan", "Pengumuman", "Profil Akun", "Lainnya",
  ],
  bendahara: [
    "Dashboard", "Iuran & Tagihan", "Pembayaran", "Buku Kas",
    "Laporan", "Profil Akun", "Lainnya",
  ],
  sekretaris: [
    "Dashboard", "Data Keluarga", "Pengumuman", "Profil Akun", "Lainnya",
  ],
  admin_petugas: ["Dashboard", "Profil Akun", "Lainnya"],
};

export function canAccessPage(role: Role | null, page: string): boolean {
  if (!role) return false;
  if (role === "admin") {
    return page !== "Pengecualian Iuran" && page !== "Kategori Kas";
  }
  return ROLE_PAGES[role].includes(page);
}

export function visibleRolePages(role: Role | null): readonly string[] {
  if (!role) return [];
  return role === "admin"
    ? ROLE_PAGES.super_admin.filter((page) => page !== "Pengecualian Iuran" && page !== "Kategori Kas")
    : ROLE_PAGES[role];
}

export function canManageFamilies(role: Role | null): boolean {
  return role === "super_admin" || role === "sekretaris" || role === "admin";
}

export function canImportExportFamilies(role: Role | null): boolean {
  return role === "super_admin" || role === "sekretaris" || role === "admin";
}

export function canDeleteFamilies(role: Role | null): boolean {
  return role === "super_admin" || role === "admin";
}

export function canRecordPayments(role: Role | null): boolean {
  return role === "super_admin" || role === "bendahara" || role === "admin";
}

export function canRecordCash(role: Role | null): boolean {
  return role === "super_admin" || role === "bendahara" || role === "admin";
}

export function canCreatePeriod(role: Role | null): boolean {
  return role === "super_admin" || role === "bendahara" || role === "admin";
}

export function canManagePeriodLifecycle(role: Role | null): boolean {
  return role === "super_admin" || role === "admin";
}

export function canCreateAnnouncement(role: Role | null): boolean {
  return role === "super_admin" || role === "ketua_rt" || role === "sekretaris" || role === "admin";
}

export function canManageAnnouncement(role: Role | null): boolean {
  return role === "super_admin" || role === "admin";
}

export function canPublishReport(role: Role | null): boolean {
  return role === "super_admin" || role === "bendahara" || role === "admin";
}
