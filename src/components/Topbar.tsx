import { Bell, ChevronDown, ChevronRight, Home, LogOut, Menu, RefreshCw, ShieldCheck, UserRound } from "lucide-react";

type TopbarProps = {
  active: string;
  loading: boolean;
  databaseConnected: boolean;
  noticeType?: string;
  accountMenuOpen: boolean;
  accountName: string;
  role: string | null;
  onOpenSidebar: () => void;
  onRefresh: () => void;
  onToggleAccountMenu: () => void;
  onNavigate: (target: string) => void;
  onSignOut: () => void;
};

export function Topbar({ active, loading, databaseConnected, noticeType, accountMenuOpen, accountName, role, onOpenSidebar, onRefresh, onToggleAccountMenu, onNavigate, onSignOut }: TopbarProps) {
  const roleLabel = role === "super_admin" ? "Super Admin" : role === "ketua_rt" ? "Ketua RT" : role === "bendahara" ? "Bendahara" : role === "sekretaris" ? "Sekretaris" : role === "admin_petugas" ? "Admin / Petugas" : "Admin / Petugas";
  const roleInitial = role === "super_admin" ? "SA" : role === "ketua_rt" ? "KT" : role === "bendahara" ? "BD" : role === "sekretaris" ? "SK" : "AD";
  return (
    <header className="topbar">
        <div className="mobile-brand"><span className="mobile-brand-mark"><Home size={31}/></span><span className="mobile-brand-copy"><b>Portal Digital<br/>RT 02 / RW 03</b><small>Kel. Pabuaran Kec. Cibinong</small></span></div>
        <div className="topbar-left"><button type="button" className="icon-button menu-toggle" onClick={onOpenSidebar} aria-label="Buka navigasi"><Menu size={21}/></button><div className="topbar-title"><h1>{active}</h1></div></div>
        <div className="topbar-right"><span className={`database-status ${loading?"is-loading":databaseConnected?"is-connected":"is-disconnected"}`} title={loading?"Sedang memuat data":databaseConnected?"Database terhubung":"Koneksi database bermasalah"}><i/><span>{loading?"Memuat":databaseConnected?"Terhubung":"Terputus"}</span></span><span className={`icon-button mobile-notification notice-bell-${noticeType||"idle"}`} role="status" aria-label={noticeType==="success"?"Pemberitahuan berhasil":noticeType==="error"?"Pemberitahuan gagal":"Tidak ada pemberitahuan"}><Bell size={21}/></span><button className={`icon-button refresh-action ${loading?"is-loading":""}`} onClick={onRefresh} title={loading?"Sedang memuat data":"Muat ulang"} aria-label={loading?"Sedang memuat data":"Muat ulang data"} disabled={loading}><RefreshCw size={18}/></button><div className="account-menu-wrap"><button type="button" className={`user-chip ${accountMenuOpen?"is-open":""}`} onClick={onToggleAccountMenu} aria-label="Buka menu akun" aria-haspopup="menu" aria-expanded={accountMenuOpen}><div className="avatar">{roleInitial}</div><div><b>{accountName||"Pengurus"}</b><span>{roleLabel}</span></div><ChevronDown size={15}/></button>{accountMenuOpen&&<div className="account-dropdown" role="menu"><div className="account-dropdown-heading"><div className="account-dropdown-avatar">{roleInitial}</div><div className="account-dropdown-identity"><b>{accountName||"Pengurus"}</b><span>{roleLabel}</span></div></div><button type="button" role="menuitem" onClick={()=>onNavigate("Profil Akun")}><UserRound size={16}/><span><b>Profil Akun</b><small>Kelola nama profil Anda</small></span><ChevronRight size={15}/></button>{role === "super_admin" && <button type="button" role="menuitem" onClick={()=>onNavigate("Peran & Akses")}><ShieldCheck size={16}/><span><b>Peran & Akses</b><small>Lihat kewenangan akun Anda</small></span><ChevronRight size={15}/></button>}<div className="account-dropdown-divider"/><button type="button" className="account-dropdown-logout" role="menuitem" onClick={onSignOut}><LogOut size={16}/><span><b>Keluar dari akun</b></span></button></div>}</div><button type="button" className="topbar-logout" onClick={onSignOut} title="Keluar dari akun" aria-label="Keluar dari akun"><LogOut size={16}/><span>Keluar</span></button></div>
      </header>
  );
}
