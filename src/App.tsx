import { useState } from "react";
import {
  Activity, ArrowDownLeft, ArrowUpRight, Bell, BookOpen, ChevronDown,
  CircleHelp, FileText, LayoutDashboard, LogOut, Menu, Settings,
  ShieldCheck, Wallet, Users, X
} from "lucide-react";
import { isSupabaseConfigured, supabase } from "./lib/supabase";

const navigation = [
  { label: "Dashboard", icon: LayoutDashboard },
  { label: "Data Keluarga", icon: Users },
  { label: "Iuran & Tagihan", icon: FileText },
  { label: "Pembayaran", icon: Wallet },
  { label: "Buku Kas", icon: BookOpen },
  { label: "Laporan", icon: Activity },
  { label: "Pengaturan", icon: Settings },
];

function App() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [signedIn, setSignedIn] = useState(false);
  const [active, setActive] = useState("Dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [message, setMessage] = useState("");

  async function signIn(e: React.FormEvent) {
    e.preventDefault();
    setMessage("");
    if (!supabase) {
      setMessage("Koneksi Supabase belum diatur. Isi file .env terlebih dahulu.");
      return;
    }
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setMessage(error.message);
    else setSignedIn(true);
  }

  async function signOut() {
    await supabase?.auth.signOut();
    setSignedIn(false);
    setPassword("");
  }

  if (!signedIn) {
    return (
      <main className="login-shell">
        <section className="login-card">
          <div className="brand-mark"><ShieldCheck size={27} /></div>
          <p className="eyebrow">PORTAL ADMINISTRASI WARGA</p>
          <h1>Portal Digital<br /><span>RT 02 RW 03</span></h1>
          <p className="muted">Kelurahan Pabuaran · Kecamatan Cibinong<br />Kabupaten Bogor</p>
          <div className="login-divider" />
          <h2>Masuk Pengurus</h2>
          <p className="muted small">Gunakan akun pengurus yang telah didaftarkan Super Admin.</p>
          <form onSubmit={signIn} className="login-form">
            <label>Email pengurus</label>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="nama@email.com" required />
            <label>Kata sandi</label>
            <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Masukkan kata sandi" required />
            {message && <p className="error-text">{message}</p>}
            <button className="primary-button" type="submit">Masuk ke Portal</button>
          </form>
          <p className="login-foot">Akses terbatas untuk pengurus RT yang berwenang.</p>
        </section>
      </main>
    );
  }

  return (
    <div className="app-shell">
      {sidebarOpen && <button className="scrim" aria-label="Tutup menu" onClick={() => setSidebarOpen(false)} />}
      <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
        <div className="side-brand">
          <div className="brand-mark small-mark"><ShieldCheck size={21} /></div>
          <div><strong>Portal RT 02</strong><span>RW 03 · Pabuaran</span></div>
          <button className="icon-button mobile-close" onClick={() => setSidebarOpen(false)}><X size={19}/></button>
        </div>
        <p className="nav-caption">MENU UTAMA</p>
        <nav>
          {navigation.map(item => {
            const Icon = item.icon;
            return <button key={item.label} className={`nav-item ${active === item.label ? "active" : ""}`} onClick={() => { setActive(item.label); setSidebarOpen(false); }}>
              <Icon size={18}/><span>{item.label}</span>
            </button>;
          })}
        </nav>
        <div className="sidebar-bottom">
          <div className="help-card"><CircleHelp size={18}/><div><b>Butuh bantuan?</b><span>Hubungi administrator portal.</span></div></div>
          <button className="nav-item logout" onClick={signOut}><LogOut size={18}/>Keluar</button>
        </div>
      </aside>
      <main className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button className="icon-button menu-toggle" onClick={() => setSidebarOpen(true)}><Menu size={21}/></button>
            <div><p className="crumb">Portal / {active}</p><h1>{active}</h1></div>
          </div>
          <div className="topbar-right"><button className="icon-button notification"><Bell size={19}/><i /></button><div className="user-chip"><div className="avatar">SA</div><div><b>Super Admin</b><span>Administrator</span></div><ChevronDown size={15}/></div></div>
        </header>
        <div className="content">
          <div className="welcome-row"><div><h2>Selamat datang kembali 👋</h2><p>Ringkasan administrasi dan keuangan RT 02 RW 03.</p></div><div className="period-pill">Periode · Januari 2027</div></div>
          <div className="notice"><span className="notice-dot"/><span>Kerangka aplikasi baru aktif. Data dashboard akan ditampilkan setelah modul Supabase dihubungkan dan diverifikasi.</span></div>
          <section className="stats-grid">
            <article className="stat-card"><div className="stat-top"><span>Total Saldo Kas</span><span className="stat-icon"><Wallet size={18}/></span></div><strong>—</strong><small>Menunggu data buku kas</small></article>
            <article className="stat-card"><div className="stat-top"><span>Total Pemasukan</span><span className="stat-icon income"><ArrowDownLeft size={18}/></span></div><strong>—</strong><small>Periode berjalan</small></article>
            <article className="stat-card"><div className="stat-top"><span>Total Pengeluaran</span><span className="stat-icon expense"><ArrowUpRight size={18}/></span></div><strong>—</strong><small>Periode berjalan</small></article>
            <article className="stat-card"><div className="stat-top"><span>Data Keluarga</span><span className="stat-icon"><Users size={18}/></span></div><strong>—</strong><small>Data dari database</small></article>
          </section>
          <section className="lower-grid">
            <article className="panel"><div className="panel-heading"><div><h3>Aktivitas Keuangan</h3><p>Ringkasan transaksi terbaru</p></div><button className="text-button" onClick={() => setActive("Buku Kas")}>Lihat buku kas</button></div><div className="empty-state"><div className="empty-icon"><Activity size={23}/></div><b>Belum ada data ditampilkan</b><span>Aktivitas akan muncul setelah koneksi dan hak akses database diperiksa.</span></div></article>
            <article className="panel"><div className="panel-heading"><div><h3>Akses Cepat</h3><p>Menu operasional pengurus</p></div></div><div className="quick-links">{["Catat Pembayaran","Buat Periode Iuran","Tambah Keluarga","Lihat Laporan"].map((x,i)=><button key={x} onClick={()=>setActive(["Pembayaran","Iuran & Tagihan","Data Keluarga","Laporan"][i])}><span>{x}</span><span>↗</span></button>)}</div></article>
          </section>
          <footer>Portal Digital RT 02 RW 03 <span>·</span> Sistem administrasi dan keuangan RT</footer>
        </div>
      </main>
    </div>
  );
}

export default App;