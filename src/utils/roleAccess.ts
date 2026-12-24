import type { Role } from "../types";

export type PortalModule =
  | "Dashboard" | "Data Keluarga" | "Iuran & Tagihan" | "Pembayaran"
  | "Buku Kas" | "Laporan" | "Pengumuman" | "Pengecualian Iuran" | "Pengaturan";

type Access = { view: PortalModule[]; manage: PortalModule[] };

const allModules: PortalModule[] = [
  "Dashboard", "Data Keluarga", "Iuran & Tagihan", "Pembayaran",
  "Buku Kas", "Laporan", "Pengumuman", "Pengecualian Iuran", "Pengaturan",
];

const access: Record<Exclude<Role, "admin">, Access> = {
  super_admin: { view: allModules, manage: allModules },
  ketua_rt: {
    view: ["Dashboard", "Data Keluarga", "Iuran & Tagihan", "Pembayaran", "Buku Kas", "Laporan", "Pengumuman", "Pengecualian Iuran"],
    manage: ["Pengumuman"],
  },
  bendahara: {
    view: ["Dashboard", "Data Keluarga", "Iuran & Tagihan", "Pembayaran", "Buku Kas", "Laporan", "Pengumuman"],
    manage: ["Iuran & Tagihan", "Pembayaran", "Buku Kas", "Laporan"],
  },
  sekretaris: {
    view: ["Dashboard", "Data Keluarga", "Iuran & Tagihan", "Pembayaran", "Buku Kas", "Laporan", "Pengumuman"],
    manage: ["Data Keluarga", "Pengumuman"],
  },
  petugas: {
    view: ["Dashboard", "Data Keluarga", "Iuran & Tagihan", "Pembayaran", "Buku Kas", "Pengumuman"],
    manage: ["Pembayaran"],
  },
};

// Legacy "admin" remains recognized until the matching database migration is applied.
export function canViewModule(role: Role | null, module: PortalModule): boolean {
  if (!role) return false;
  if (role === "admin") return true;
  return access[role].view.includes(module);
}

export function canManageModule(role: Role | null, module: PortalModule): boolean {
  if (!role) return false;
  if (role === "admin") return false;
  return access[role].manage.includes(module);
}

export function getVisibleModules(role: Role | null): PortalModule[] {
  if (!role) return [];
  return (role === "admin" ? allModules.filter((item) => item !== "Pengecualian Iuran" && item !== "Pengaturan") : access[role].view);
}

export function getRoleLabel(role: Role | null): string {
  const labels: Record<Role, string> = {
    super_admin: "Super Admin",
    ketua_rt: "Ketua RT",
    bendahara: "Bendahara",
    sekretaris: "Sekretaris",
    petugas: "Admin / Petugas",
    admin: "Admin / Petugas (legacy)",
  };
  return role ? labels[role] : "Tidak ada peran";
}
