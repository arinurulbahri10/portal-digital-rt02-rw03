import { Info, ShieldCheck } from "lucide-react";
import { PageHeading } from "./PageHeading";
import type { Role } from "../types";

type AccountAccessPageProps = {
  role: Role | null;
};

const ROLE_DETAILS: Record<Exclude<Role, "admin">, { label: string; title: string; description: string }> = {
  super_admin: {
    label: "Super Admin",
    title: "Akses pengelolaan penuh",
    description: "Akun Super Admin dapat mengelola seluruh menu, konfigurasi portal, akun pengurus, dan administrasi.",
  },
  ketua_rt: {
    label: "Ketua RT",
    title: "Akses pemantauan dan pengumuman",
    description: "Dapat melihat informasi keluarga, iuran, pembayaran, buku kas, dan laporan. Dapat membuat pengumuman RT.",
  },
  bendahara: {
    label: "Bendahara",
    title: "Akses keuangan RT",
    description: "Dapat mengelola periode iuran, mencatat pembayaran dan transaksi kas, serta menyiapkan laporan keuangan.",
  },
  sekretaris: {
    label: "Sekretaris",
    title: "Akses data keluarga dan pengumuman",
    description: "Dapat menambah, mengubah, mengimpor, dan mengekspor data keluarga, serta membuat pengumuman RT.",
  },
  admin_petugas: {
    label: "Admin / Petugas",
    title: "Akses sesuai penugasan",
    description: "Akun ini belum memiliki menu operasional khusus. Hubungi Super Admin untuk penetapan tugas.",
  },
};

export function AccountAccessPage({ role }: AccountAccessPageProps) {
  const details = role === "admin"
    ? { label: "Admin / Petugas (Legacy)", title: "Akses lama masih berlaku", description: "Akun ini masih menggunakan peran Admin lama. Penetapan akses per jabatan belum aktif untuk akun ini." }
    : role ? ROLE_DETAILS[role] : { label: "Belum teridentifikasi", title: "Akses belum tersedia", description: "Peran akun belum dapat dibaca. Hubungi Super Admin." };

  return (
    <section className="account-page">
      <PageHeading icon={ShieldCheck} title="Peran & Akses" description="Informasi peran dan kewenangan akun Anda di Portal Digital RT." />
      <div className="panel account-access-panel">
        <div className="account-profile-summary">
          <div className="account-profile-avatar"><ShieldCheck size={24} /></div>
          <div>
            <h3>{details.label}</h3>
            <p>Peran akun yang terdeteksi saat ini</p>
          </div>
          <span className="account-active-pill">{role ? "Teridentifikasi" : "Perlu pemeriksaan"}</span>
        </div>
        <div className="account-access-note">
          <b>{details.title}</b>
          <p>{details.description}</p>
        </div>
        <div className="account-access-footnote">
          <Info size={16} /> Informasi ini menjelaskan peran akun. Hak akses aktual tetap ditentukan oleh sistem keamanan portal.
        </div>
      </div>
    </section>
  );
}
