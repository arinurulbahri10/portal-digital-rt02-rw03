import type { Role } from "../types";

export type PortalModule =
  | "Dashboard" | "Data Keluarga" | "Iuran & Tagihan" | "Pembayaran"
  | "Buku Kas" | "Laporan" | "Pengumuman" | "Pengecualian Iuran" | "Pengaturan";

type Access = { view: readonly PortalModule[]; manage: readonly PortalModule[] };

const allModules: readonly PortalModule[] = [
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
    manage: ["Iuran & Tagihan", "Pembayaran", "Buku Kas"],
  },
  sekretaris: {
    view: ["Dashboard", "Data Keluarga", "Iuran & Tagihan", "Pembayaran", "Buku Kas", "Laporan", "Pengumuman"],
    manage: ["Data Keluarga", "Pengumuman"],
  },
  petugas: {
    view: ["Dashboard", "Data Keluarga", "Iuran & Tagihan", "Pembayaran"],
    manage: ["Pembayaran"],
  },
};

// Legacy access is intentionally conservative until every account is migrated.
export function canViewModule(role: Role | null, module: PortalModule): boolean {
  if (!role) return false;
  if (role === "admin") return module !== "Pengaturan" && module !== "Pengecualian Iuran";
  return access[role].view.includes(module);
}

export function canManageModule(role: Role | null, module: PortalModule): boolean {
  if (!role) return false;
  if (role === "admin") return module === "Pembayaran";
  return access[role].manage.includes(module);
}

export function getVisibleModules(role: Role | null): PortalModule[] {
  if (!role) return [];
  return allModules.filter((module) => canViewModule(role, module));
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
