import { useState } from "react";
import {
  Activity,
  CalendarDays,
  ChevronRight,
  Clock3,
  Coins,
  FileText,
  Layers,
  LogOut,
  Megaphone,
  MessageCircle,
  Settings,
  ShieldCheck,
  Tags,
  UserRound,
  UsersRound,
  Wallet,
} from "lucide-react";
import { PageHeading } from "./PageHeading";
import type { Role } from "../types";

type MobileMoreMenuProps = {
  role: Role | null;
  onNavigate: (target: string) => void;
  onSignOut: () => void;
};

export function MobileMoreMenu({ role, onNavigate, onSignOut }: MobileMoreMenuProps) {
  const [comingSoonMenu, setComingSoonMenu] = useState<string | null>(null);
  const isSuperAdmin = role === "super_admin";

  return (
    <section className="mobile-more-page">
      <PageHeading icon={Layers} title="Menu Lainnya" description="Akses pengelolaan dan informasi portal lainnya." />

      <section className="mobile-more-group" aria-labelledby="mobile-more-management">
        <h3 id="mobile-more-management"><Settings size={18} />Pengelolaan</h3>
        <div className="mobile-more-list">
          <button type="button" className="mobile-more-item" onClick={() => onNavigate("Pengaturan")}>
            <span className="mobile-more-icon"><Settings size={22} /></span>
            <span className="mobile-more-copy"><b>Pengaturan</b><small>Pengaturan portal dan akun pengurus</small></span>
            <ChevronRight className="mobile-more-chevron" size={19} />
          </button>
          {isSuperAdmin && (
            <button type="button" className="mobile-more-item mobile-more-icon-purple" onClick={() => onNavigate("Peran & Akses")}>
              <span className="mobile-more-icon"><UsersRound size={22} /></span>
              <span className="mobile-more-copy"><b>Peran &amp; Akses</b><small>Pengaturan peran dan hak akses pengurus</small></span>
              <ChevronRight className="mobile-more-chevron" size={19} />
            </button>
          )}
        </div>
      </section>

      <section className="mobile-more-group" aria-labelledby="mobile-more-finance">
        <h3 id="mobile-more-finance"><Wallet size={18} />Keuangan</h3>
        <div className="mobile-more-list">
          <button type="button" className="mobile-more-item" onClick={() => onNavigate("Buku Kas")}>
            <span className="mobile-more-icon"><Wallet size={22} /></span>
            <span className="mobile-more-copy"><b>Buku Kas</b><small>Catatan pemasukan dan pengeluaran</small></span>
            <ChevronRight className="mobile-more-chevron" size={19} />
          </button>
          <button type="button" className="mobile-more-item mobile-more-icon-income" onClick={() => onNavigate("Laporan")}>
            <span className="mobile-more-icon"><Activity size={22} /></span>
            <span className="mobile-more-copy"><b>Laporan</b><small>Ringkasan dan laporan keuangan</small></span>
            <ChevronRight className="mobile-more-chevron" size={19} />
          </button>
          {isSuperAdmin && (
            <button type="button" className="mobile-more-item mobile-more-icon-gold" onClick={() => onNavigate("Kategori Kas")}>
              <span className="mobile-more-icon"><Tags size={22} /></span>
              <span className="mobile-more-copy"><b>Kategori Kas</b><small>Kelola kategori pemasukan dan pengeluaran</small></span>
              <ChevronRight className="mobile-more-chevron" size={19} />
            </button>
          )}
          {isSuperAdmin && (
            <button type="button" className="mobile-more-item mobile-more-icon-purple" onClick={() => onNavigate("Pengecualian Iuran")}>
              <span className="mobile-more-icon"><ShieldCheck size={22} /></span>
              <span className="mobile-more-copy"><b>Pengecualian Iuran</b><small>Kelola pengecualian tagihan iuran</small></span>
              <ChevronRight className="mobile-more-chevron" size={19} />
            </button>
          )}
        </div>
      </section>

      <section className="mobile-more-group" aria-labelledby="mobile-more-information">
        <h3 id="mobile-more-information"><Megaphone size={18} />Informasi RT</h3>
        <div className="mobile-more-list">
          <button type="button" className="mobile-more-item mobile-more-icon-red" onClick={() => setComingSoonMenu("Pengumuman")}>
            <span className="mobile-more-icon"><MessageCircle size={22} /></span>
            <span className="mobile-more-copy"><b>Pengumuman</b><small>Info dan pengumuman resmi RT</small><em>Segera Hadir</em></span>
            <ChevronRight className="mobile-more-chevron" size={19} />
          </button>
          <button type="button" className="mobile-more-item mobile-more-icon-purple" onClick={() => setComingSoonMenu("Agenda & Rapat")}>
            <span className="mobile-more-icon"><CalendarDays size={22} /></span>
            <span className="mobile-more-copy"><b>Agenda &amp; Rapat</b><small>Jadwal kegiatan dan rapat RT</small><em>Segera Hadir</em></span>
            <ChevronRight className="mobile-more-chevron" size={19} />
          </button>
          <button type="button" className="mobile-more-item mobile-more-icon-blue" onClick={() => setComingSoonMenu("Surat Resmi")}>
            <span className="mobile-more-icon"><FileText size={22} /></span>
            <span className="mobile-more-copy"><b>Surat Resmi</b><small>Kelola surat dan dokumen RT</small><em>Segera Hadir</em></span>
            <ChevronRight className="mobile-more-chevron" size={19} />
          </button>
        </div>
      </section>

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

      <button type="button" className="mobile-more-logout" onClick={onSignOut}>
        <LogOut size={18} />
        <span>Logout</span>
      </button>

      {comingSoonMenu && (
        <div className="mobile-more-modal-backdrop" role="presentation" onClick={() => setComingSoonMenu(null)}>
          <section className="mobile-more-modal" role="dialog" aria-modal="true" aria-labelledby="coming-soon-title" onClick={(event) => event.stopPropagation()}>
            <span className="mobile-more-modal-icon"><Clock3 size={25} /></span>
            <h3 id="coming-soon-title">{comingSoonMenu}</h3>
            <b>Masih dalam proses pengembangan</b>
            <p>Fitur ini sedang kami persiapkan dan akan tersedia pada pembaruan portal berikutnya.</p>
            <button type="button" onClick={() => setComingSoonMenu(null)}>Mengerti</button>
          </section>
        </div>
      )}
    </section>
  );
}
