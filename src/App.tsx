
import { useEffect, useState, type FormEvent } from "react";
import {
  Activity, ArrowDownLeft, ArrowUpRight, Bell, BookOpen, ChevronDown,
  CircleHelp, FileText, LayoutDashboard, LogOut, Menu, Settings,
  ShieldCheck, Wallet, Users, X, RefreshCw
} from "lucide-react";
import { supabase } from "./lib/supabase";

const navigation = [
  { label: "Dashboard", icon: LayoutDashboard },
  { label: "Data Keluarga", icon: Users },
  { label: "Iuran & Tagihan", icon: FileText },
  { label: "Pembayaran", icon: Wallet },
  { label: "Buku Kas", icon: BookOpen },
  { label: "Laporan", icon: Activity },
  { label: "Pengaturan", icon: Settings },
];

type Transaction = {
  id: number;
  jenis_transaksi: string;
  tanggal_transaksi: string;
  nominal: number | string;
  keterangan: string | null;
  status_transaksi: string;
};

const rupiah = (value: number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);

function App() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [signedIn, setSignedIn] = useState(false);
  const [active, setActive] = useState("Dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [familyCount, setFamilyCount] = useState<number | null>(null);
  const [openingBalance, setOpeningBalance] = useState(0);
  const [income, setIncome] = useState(0);
  const [expense, setExpense] = useState(0);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [dataError, setDataError] = useState("");

  const balance = openingBalance + income - expense;

  async function loadDashboard() {
    if (!supabase) {
      setDataError("Konfigurasi Supabase belum tersedia.");
      return;
    }

    setLoading(true);
    setDataError("");

    try {
      const [familyResult, transactionResult] = await Promise.all([
        supabase
          .from("keluarga")
          .select("id_kk", { count: "exact", head: true }),

        supabase
          .from("transaksi_kas")
          .select(
            "id, jenis_transaksi, tanggal_transaksi, nominal, keterangan, status_transaksi"
          )
          .order("tanggal_transaksi", { ascending: false }),
      ]);

      if (familyResult.error) throw new Error(
        "Data keluarga: " + familyResult.error.message
      );

      if (transactionResult.error) throw new Error(
        "Data transaksi kas: " + transactionResult.error.message
      );

      setFamilyCount(familyResult.count ?? 0);

      const rows = (transactionResult.data ?? []) as Transaction[];

      let opening = 0;
      let totalIncome = 0;
      let totalExpense = 0;

      rows.forEach((item) => {
        if (item.status_transaksi !== "tercatat") return;

        const amount = Number(item.nominal) || 0;

        if (item.jenis_transaksi === "saldo_awal") {
          opening += amount;
        } else if (item.jenis_transaksi === "pemasukan") {
          totalIncome += amount;
        } else if (item.jenis_transaksi === "pengeluaran") {
          totalExpense += amount;
        }
      });

      setOpeningBalance(opening);
      setIncome(totalIncome);
      setExpense(totalExpense);

      setTransactions(
        rows.filter((item) => item.status_transaksi === "tercatat").slice(0, 8)
      );
    } catch (error) {
      setDataError(
        error instanceof Error ? error.message : "Gagal membaca database."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (signedIn) {
      loadDashboard();
    }
  }, [signedIn]);

  async function signIn(e: FormEvent) {
    e.preventDefault();
    setMessage("");

    if (!supabase) {
      setMessage("Koneksi Supabase belum dikonfigurasi.");
      return;
    }

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setMessage(error.message);
    } else {
      setSignedIn(true);
    }
  }

  async function signOut() {
    await supabase?.auth.signOut();
    setSignedIn(false);
    setPassword("");
    setFamilyCount(null);
    setTransactions([]);
  }

  if (!signedIn) {
    return (
      <main className="login-shell">
        <section className="login-card">
          <div className="brand-mark"><ShieldCheck size={27} /></div>
          <p className="eyebrow">PORTAL ADMINISTRASI WARGA</p>
          <h1>Portal Digital<br /><span>RT 02 RW 03</span></h1>
          <p className="muted">
            Kelurahan Pabuaran · Kecamatan Cibinong<br />
            Kabupaten Bogor
          </p>
          <div className="login-divider" />
          <h2>Masuk Pengurus</h2>
          <p className="muted small">
            Gunakan akun pengurus yang telah didaftarkan Super Admin.
          </p>
          <form onSubmit={signIn} className="login-form">
            <label>Email pengurus</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@email.com"
              required
            />
            <label>Kata sandi</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Masukkan kata sandi"
              required
            />
            {message && <p className="error-text">{message}</p>}
            <button className="primary-button" type="submit">
              Masuk ke Portal
            </button>
          </form>
          <p className="login-foot">
            Akses terbatas untuk pengurus RT yang berwenang.
          </p>
        </section>
      </main>
    );
  }

  return (
    <div className="app-shell">
      {sidebarOpen && (
        <button
          className="scrim"
          aria-label="Tutup menu"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
        <div className="side-brand">
          <div className="brand-mark small-mark"><ShieldCheck size={21} /></div>
          <div>
            <strong>Portal RT 02</strong>
            <span>RW 03 · Pabuaran</span>
          </div>
          <button
            className="icon-button mobile-close"
            onClick={() => setSidebarOpen(false)}
          >
            <X size={19} />
          </button>
        </div>

        <p className="nav-caption">MENU UTAMA</p>
        <nav>
          {navigation.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.label}
                className={`nav-item ${active === item.label ? "active" : ""}`}
                onClick={() => {
                  setActive(item.label);
                  setSidebarOpen(false);
                }}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <div className="help-card">
            <CircleHelp size={18} />
            <div>
              <b>Butuh bantuan?</b>
              <span>Hubungi administrator portal.</span>
            </div>
          </div>
          <button className="nav-item logout" onClick={signOut}>
            <LogOut size={18} /> Keluar
          </button>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="icon-button menu-toggle"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu size={21} />
            </button>
            <div>
              <p className="crumb">Portal / {active}</p>
              <h1>{active}</h1>
            </div>
          </div>
          <div className="topbar-right">
            <button className="icon-button notification">
              <Bell size={19} /><i />
            </button>
            <div className="user-chip">
              <div className="avatar">SA</div>
              <div><b>Super Admin</b><span>Administrator</span></div>
              <ChevronDown size={15} />
            </div>
          </div>
        </header>

        <div className="content">
          <div className="welcome-row">
            <div>
              <h2>Selamat datang kembali 👋</h2>
              <p>Ringkasan administrasi dan keuangan RT 02 RW 03.</p>
            </div>
            <div className="period-pill">Data keseluruhan</div>
          </div>

          {dataError && (
            <div className="notice error-text">
              <span>{dataError}</span>
            </div>
          )}

          <div className="notice">
            <span className="notice-dot" />
            <span>
              {loading
                ? "Sedang mengambil data dari Supabase..."
                : "Dashboard terhubung dengan database Supabase."}
            </span>
            <button
              className="text-button"
              onClick={loadDashboard}
              disabled={loading}
            >
              <RefreshCw size={15} /> Muat ulang
            </button>
          </div>

          <section className="stats-grid">
            <article className="stat-card">
              <div className="stat-top">
                <span>Total Saldo Kas</span>
                <span className="stat-icon"><Wallet size={18} /></span>
              </div>
              <strong>{loading ? "..." : rupiah(balance)}</strong>
              <small>Saldo awal + pemasukan - pengeluaran</small>
            </article>

            <article className="stat-card">
              <div className="stat-top">
                <span>Total Pemasukan</span>
                <span className="stat-icon income">
                  <ArrowDownLeft size={18} />
                </span>
              </div>
              <strong>{loading ? "..." : rupiah(income)}</strong>
              <small>Seluruh transaksi tercatat</small>
            </article>

            <article className="stat-card">
              <div className="stat-top">
                <span>Total Pengeluaran</span>
                <span className="stat-icon expense">
                  <ArrowUpRight size={18} />
                </span>
              </div>
              <strong>{loading ? "..." : rupiah(expense)}</strong>
              <small>Seluruh transaksi tercatat</small>
            </article>

            <article className="stat-card">
              <div className="stat-top">
                <span>Data Keluarga</span>
                <span className="stat-icon"><Users size={18} /></span>
              </div>
              <strong>
                {loading ? "..." : familyCount === null ? "—" : familyCount}
              </strong>
              <small>Jumlah KK terdaftar</small>
            </article>
          </section>

          <section className="lower-grid">
            <article className="panel">
              <div className="panel-heading">
                <div>
                  <h3>Aktivitas Keuangan</h3>
                  <p>Transaksi terbaru yang tercatat</p>
                </div>
                <button
                  className="text-button"
                  onClick={() => setActive("Buku Kas")}
                >
                  Lihat buku kas
                </button>
              </div>

              {transactions.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-icon"><Activity size={23} /></div>
                  <b>Belum ada transaksi tercatat</b>
                  <span>
                    Aktivitas keuangan akan muncul setelah transaksi tersedia.
                  </span>
                </div>
              ) : (
                <div className="quick-links">
                  {transactions.map((item) => (
                    <div key={item.id}>
                      <b>{item.keterangan || item.jenis_transaksi}</b>
                      <span>
                        {new Date(item.tanggal_transaksi).toLocaleDateString("id-ID")}
                        {" · "}
                        {item.jenis_transaksi}
                        {" · "}
                        {rupiah(Number(item.nominal) || 0)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </article>

            <article className="panel">
              <div className="panel-heading">
                <div>
                  <h3>Akses Cepat</h3>
                  <p>Menu operasional pengurus</p>
                </div>
              </div>
              <div className="quick-links">
                {[
                  "Catat Pembayaran",
                  "Buat Periode Iuran",
                  "Tambah Keluarga",
                  "Lihat Laporan",
                ].map((item, index) => (
                  <button
                    key={item}
                    onClick={() =>
                      setActive([
                        "Pembayaran",
                        "Iuran & Tagihan",
                        "Data Keluarga",
                        "Laporan",
                      ][index])
                    }
                  >
                    <span>{item}</span><span>↗</span>
                  </button>
                ))}
              </div>
            </article>
          </section>

          <footer>
            Portal Digital RT 02 RW 03 <span>·</span> Sistem administrasi dan keuangan RT
          </footer>
        </div>
      </main>
    </div>
  );
}

export default App;
