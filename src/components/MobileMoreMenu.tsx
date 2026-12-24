import {
  Activity, ChevronRight, Layers, LogOut, Megaphone, Settings,
  ShieldCheck, Tags, UserRound, Wallet,
} from "lucide-react";
import { PageHeading } from "./PageHeading";
import type { Role } from "../types";
import { canAccessPage } from "../auth/roleAccess";

type MobileMoreMenuProps = {
  role: Role | null;
  onNavigate: (target: string) => void;
  onSignOut: () => void;
};

export function MobileMoreMenu({ role, onNavigate, onSignOut }: MobileMoreMenuProps) {
  const isSuperAdmin = role === "super_admin" || role === "admin";

  return (
    <section className="mobile-more-page">
      <PageHeading icon={Layers} title="Menu Lainnya" description="Menu tambahan sesuai tugas akun Anda." />

      {isSuperAdmin && (
        <section className="mobile-more-group" aria-labelledby="mobile-more-management">
          <h3 id="mobile-more-management"><Settings size={18} />Pengelolaan</h3>
          <div className="mobile-more-list">
            <button type="button" className="mobile-more-item" onClick={() => onNavigate("Pengaturan")}>
              <span className="mobile-more-icon"><Settings size={22} /></span>
              <span className="mobile-more-copy"><b>Pengaturan</b><small>Pengaturan portal dan akun pengurus</small></span>
              <ChevronRight className="mobile-more-chevron" size={19} />
            </button>
          </div>
        </section>
      )}

      {(canAccessPage(role, "Buku Kas") || canAccessPage(role, "Laporan") || (role === "super_admin" || role === "admin")) && (
        <section className="mobile-more-group" aria-labelledby="mobile-more-finance">
          <h3 id="mobile-more-finance"><Wallet size={18} />Keuangan</h3>
          <div className="mobile-more-list">
            {canAccessPage(role, "Buku Kas") && (
              <button type="button" className="mobile-more-item" onClick={() => onNavigate("Buku Kas")}>
                <span className="mobile-more-icon"><Wallet size={22} /></span>
                <span className="mobile-more-copy"><b>Buku Kas</b><small>Lihat catatan pemasukan dan pengeluaran</small></span>
                <ChevronRight className="mobile-more-chevron" size={19} />
              </button>
            )}
            {canAccessPage(role, "Laporan") && (
              <button type="button" className="mobile-more-item mobile-more-icon-income" onClick={() => onNavigate("Laporan")}>
                <span className="mobile-more-icon"><Activity size={22} /></span>
                <span className="mobile-more-copy"><b>Laporan</b><small>Ringkasan dan laporan keuangan</small></span>
                <ChevronRight className="mobile-more-chevron" size={19} />
              </button>
            )}
            {role === "super_admin" && (
              <>
                <button type="button" className="mobile-more-item mobile-more-icon-gold" onClick={() => onNavigate("Kategori Kas")}>
                  <span className="mobile-more-icon"><Tags size={22} /></span>
                  <span className="mobile-more-copy"><b>Kategori Kas</b><small>Kelola kategori pemasukan dan pengeluaran</small></span>
                  <ChevronRight className="mobile-more-chevron" size={19} />
                </button>
                <button type="button" className="mobile-more-item mobile-more-icon-purple" onClick={() => onNavigate("Pengecualian Iuran")}>
                  <span className="mobile-more-icon"><ShieldCheck size={22} /></span>
                  <span className="mobile-more-copy"><b>Pengecualian Iuran</b><small>Kelola pengecualian tagihan iuran</small></span>
                  <ChevronRight className="mobile-more-chevron" size={19} />
                </button>
              </>
            )}
          </div>
        </section>
      )}

      {canAccessPage(role, "Pengumuman") && (
        <section className="mobile-more-group" aria-labelledby="mobile-more-information">
          <h3 id="mobile-more-information"><Megaphone size={18} />Informasi RT</h3>
          <div className="mobile-more-list">
            <button type="button" className="mobile-more-item mobile-more-icon-red" onClick={() => onNavigate("Pengumuman")}>
              <span className="mobile-more-icon"><Megaphone size={22} /></span>
              <span className="mobile-more-copy"><b>Pengumuman</b><small>Lihat dan buat pengumuman RT</small></span>
              <ChevronRight className="mobile-more-chevron" size={19} />
            </button>
          </div>
        </section>
      )}

      {canAccessPage(role, "Profil Akun") && (
        <section className="mobile-more-group" aria-labelledby="mobile-more-account">
          <h3 id="mobile-more-account"><UserRound size={18} />Akun</h3>
          <div className="mobile-more-list">
            <button type="button" className="mobile-more-item" onClick={() => onNavigate("Profil Akun")}>
              <span className="mobile-more-icon"><UserRound size={22} /></span>
              <span className="mobile-more-copy"><b>Profil Akun</b><small>Informasi akun yang sedang digunakan</small></span>
              <ChevronRight className="mobile-more-chevron" size={19} />
            </button>
          </div>
        </section>
      )}

      <button type="button" className="mobile-more-logout" onClick={onSignOut}>
        <LogOut size={18} /><span>Logout</span>
      </button>
    </section>
  );
}
