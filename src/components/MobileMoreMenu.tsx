import { useState } from "react";
import { Activity, CalendarDays, ChevronRight, Clock3, Coins, FileText, Layers, LogOut, Megaphone, MessageCircle, Settings, ShieldCheck, UsersRound, Wallet } from "lucide-react";
import { PageHeading } from "./PageHeading";
import type { Role } from "../types";

type MobileMoreMenuProps = {
  role: Role | null;
  onNavigate: (target: string) => void;
  onSignOut: () => void;
};

export function MobileMoreMenu({ role, onNavigate, onSignOut }: MobileMoreMenuProps) {
  const [comingSoonMenu, setComingSoonMenu] = useState<string | null>(null);

  return (
    <section className="mobile-more-page">
      <PageHeading icon={Layers} title="Menu Lainnya" description="Akses pengelolaan dan informasi portal lainnya." />

      <section className="mobile-more-group" aria-labelledby="mobile-more-finance">
        <h3 id="mobile-more-finance"><Wallet size={18} />Pengelolaan Keuangan</h3>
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
          {role === "super_admin" && (
            <button type="button" className="mobile-more-item mobile-more-icon-purple" onClick={() => onNavigate("Pengecualian Iuran")}>
              <span className="mobile-more-icon"><ShieldCheck size={22} /></span>
              <span className="mobile-more-copy"><b>Pengecualian Iuran</b><small>Kelola pengecualian tagihan iuran</small></span>
              <ChevronRight className="mobile-more-chevron" size={19} />
            </button>
          )}
        </div>
      </section>

      <section className="mobile-more-group" aria-labelledby="mobile-more-settings">
        <h3 id="mobile-more-settings"><Settings size={18} />Pengaturan Sistem</h3>
        <div className="mobile-more-list">
          <button type="button" className="mobile-more-item" onClick={() => onNavigate("Pengaturan")}>
            <span className="mobile-more-icon"><Settings size={22} /></span>
            <span className="mobile-more-copy"><b>Pengaturan</b><small>Pengaturan portal dan RT</small></span>
            <ChevronRight className="mobile-more-chevron" size={19} />
          </button>
          {role === "super_admin" && (
            <button type="button" className="mobile-more-item mobile-more-icon-purple" onClick={() => onNavigate("Pengaturan")}>
              <span className="mobile-more-icon"><UsersRound size={22} /></span>
              <span className="mobile-more-copy"><b>Kelola Admin</b><small>Manajemen akun pengurus</small></span>
              <ChevronRight className="mobile-more-chevron" size={19} />
            </button>
          )}
          {role === "super_admin" && (
            <button type="button" className="mobile-more-item mobile-more-icon-gold" onClick={() => onNavigate("Kategori Kas")}>
              <span className="mobile-more-icon"><Coins size={22} /></span>
              <span className="mobile-more-copy"><b>Kategori Kas</b><small>Kelola kategori pemasukan dan pengeluaran</small></span>
              <ChevronRight className="mobile-more-chevron" size={19} />
            </button>
          )}
        </div>
      </section>

      <section className="mobile-more-group" aria-labelledby="mobile-more-services">
        <h3 id="mobile-more-services"><Megaphone size={18} />Layanan &amp; Informasi</h3>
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
