import { FormEvent, useEffect, useMemo, useState } from "react";
import {
  Activity, ArrowDownLeft, ArrowUpRight, Bell, BookOpen, ChevronDown,
  CircleHelp, FileText, LayoutDashboard, LogOut, Menu, Settings,
  ShieldCheck, Wallet, Users, X, RefreshCw, Plus, Search, CheckCircle2
} from "lucide-react";
import { supabase } from "./lib/supabase";

type Role = "super_admin" | "admin";
type Family = { id: string; id_kk: number; kode_kk: string; nama_kepala_keluarga: string; blok: string | null; no_rumah: string | null; no_hp: string | null; status_hunian: string; jenis_hunian: string; jumlah_anggota: number; catatan: string | null };
type Period = { id: number; jenis_iuran_id: number; kode_periode: string; nama_periode: string; nominal: number; tanggal_mulai: string; tanggal_akhir: string; tanggal_jatuh_tempo: string | null; status_periode: string };
type Bill = { id: number; periode_iuran_id: number; id_kk: number; nominal_tagihan: number; tanggal_jatuh_tempo: string | null; status_tagihan: string };
type Cash = { id: number; kategori_id: number; jenis_transaksi: string; tanggal_transaksi: string; nominal: number; metode_pembayaran: string | null; keterangan: string | null; status_transaksi: string };
type Category = { id: number; kode_kategori: string; nama_kategori: string; jenis_transaksi: string; aktif: boolean };
type Payment = { id: number; tagihan_iuran_id: number; tanggal_bayar: string; nominal_bayar: number; metode_pembayaran: string; status_pembayaran: string; nomor_bukti: string | null; catatan: string | null };
type Notice = { type: "success" | "error"; text: string };

const nav = [
  ["Dashboard", LayoutDashboard], ["Data Keluarga", Users],
  ["Iuran & Tagihan", FileText], ["Pembayaran", Wallet],
  ["Buku Kas", BookOpen], ["Laporan", Activity], ["Pengaturan", Settings]
] as const;
const money = (v: number) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(Number(v) || 0);
const dateID = (v?: string | null) => v ? new Date(v + (v.length === 10 ? "T00:00:00" : "")).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" }) : "—";

function App() {
  const [sessionReady, setSessionReady] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [role, setRole] = useState<Role | null>(null);
  const [active, setActive] = useState("Dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [notice, setNotice] = useState<Notice | null>(null);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [families, setFamilies] = useState<Family[]>([]);
  const [periods, setPeriods] = useState<Period[]>([]);
  const [bills, setBills] = useState<Bill[]>([]);
  const [cash, setCash] = useState<Cash[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [types, setTypes] = useState<{id:number; nama_iuran:string; aktif:boolean}[]>([]);
  const [settings, setSettings] = useState<any>(null);
  const [officers, setOfficers] = useState<any[]>([]);
  const [familyForm, setFamilyForm] = useState({ nama_kepala_keluarga:"", blok:"", no_rumah:"", no_hp:"", jenis_hunian:"tetap", jumlah_anggota:"1", catatan:"" });
  const [showFamilyForm, setShowFamilyForm] = useState(false);
  const [paymentForm, setPaymentForm] = useState({ billId:"", amount:"", method:"tunai" });
  const [cashForm, setCashForm] = useState({ categoryId:"", amount:"", date:new Date().toLocaleDateString("en-CA"), method:"tunai", note:"" });

  useEffect(() => {
    if (!supabase) { setSessionReady(true); return; }
    supabase.auth.getSession().then(({ data }) => {
      setSignedIn(Boolean(data.session));
      setSessionReady(true);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setSignedIn(Boolean(session));
      if (!session) setRole(null);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  async function loadData() {
    if (!supabase) return;
    setLoading(true);
    const queries = await Promise.all([
      supabase.from("keluarga").select("id,id_kk,kode_kk,nama_kepala_keluarga,blok,no_rumah,no_hp,status_hunian,jenis_hunian,jumlah_anggota,catatan").order("id_kk"),
      supabase.from("periode_iuran").select("id,jenis_iuran_id,kode_periode,nama_periode,nominal,tanggal_mulai,tanggal_akhir,tanggal_jatuh_tempo,status_periode").order("tanggal_mulai",{ascending:false}),
      supabase.from("tagihan_iuran").select("id,periode_iuran_id,id_kk,nominal_tagihan,tanggal_jatuh_tempo,status_tagihan").order("id",{ascending:false}),
      supabase.from("transaksi_kas").select("id,kategori_id,jenis_transaksi,tanggal_transaksi,nominal,metode_pembayaran,keterangan,status_transaksi").order("tanggal_transaksi",{ascending:false}),
      supabase.from("kategori_kas").select("id,kode_kategori,nama_kategori,jenis_transaksi,aktif").order("id"),
      supabase.from("pembayaran_iuran").select("id,tagihan_iuran_id,tanggal_bayar,nominal_bayar,metode_pembayaran,status_pembayaran,nomor_bukti,catatan").order("tanggal_bayar",{ascending:false}),
      supabase.from("jenis_iuran").select("id,nama_iuran,aktif").eq("aktif",true),
      supabase.from("pengaturan_rt").select("*").eq("id",1).maybeSingle(),
      supabase.from("susunan_pengurus_rt").select("id,jabatan,nama_petugas,no_hp,aktif").eq("aktif",true).order("id")
    ]);
    const [f,p,b,c,k,py,t,s,o] = queries;
    const firstError = queries.find(x => x.error)?.error;
    if (firstError) setNotice({type:"error", text:firstError.message});
    if (f.data) setFamilies(f.data as Family[]);
    if (p.data) setPeriods(p.data as Period[]);
    if (b.data) setBills(b.data as Bill[]);
    if (c.data) setCash(c.data as Cash[]);
    if (k.data) setCategories(k.data as Category[]);
    if (py.data) setPayments(py.data as Payment[]);
    if (t.data) setTypes(t.data as any[]);
    if (s.data) setSettings(s.data);
    if (o.data) setOfficers(o.data);
    const { data: roleData, error: roleError } = await supabase.rpc("get_my_role");
    if (!roleError) setRole(roleData as Role | null);
    setLoading(false);
  }

  useEffect(() => { if (signedIn) loadData(); }, [signedIn]);

  async function signIn(e: FormEvent) {
    e.preventDefault(); setNotice(null);
    if (!supabase) { setNotice({type:"error",text:"Konfigurasi Supabase belum tersedia."}); return; }
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setNotice({type:"error",text:error.message});
  }
  async function signOut() { await supabase?.auth.signOut(); setPassword(""); setActive("Dashboard"); }
  const paidByBill = useMemo(() => payments.filter(x=>x.status_pembayaran==="tercatat").reduce((a,x)=>({...a,[x.tagihan_iuran_id]:(a[x.tagihan_iuran_id]||0)+Number(x.nominal_bayar)}),{} as Record<number,number>),[payments]);
  const totalIncome = cash.filter(x=>x.status_transaksi==="tercatat" && x.jenis_transaksi==="pemasukan").reduce((a,x)=>a+Number(x.nominal),0);
  const totalExpense = cash.filter(x=>x.status_transaksi==="tercatat" && x.jenis_transaksi==="pengeluaran").reduce((a,x)=>a+Number(x.nominal),0);
  const opening = cash.filter(x=>x.status_transaksi==="tercatat" && x.jenis_transaksi==="saldo_awal").reduce((a,x)=>a+Number(x.nominal),0);
  const balance = opening + totalIncome - totalExpense;
  const filteredFamilies = families.filter(x => [x.nama_kepala_keluarga,x.kode_kk,x.blok,x.no_rumah].join(" ").toLowerCase().includes(search.toLowerCase()));

  async function addFamily(e: FormEvent) {
    e.preventDefault(); if (!supabase) return;
    const { error } = await supabase.from("keluarga").insert({ nama_kepala_keluarga:familyForm.nama_kepala_keluarga.trim(), blok:familyForm.blok||null, no_rumah:familyForm.no_rumah||null, no_hp:familyForm.no_hp||null, jenis_hunian:familyForm.jenis_hunian, jumlah_anggota:Number(familyForm.jumlah_anggota), catatan:familyForm.catatan||null });
    if (error) setNotice({type:"error",text:error.message});
    else { setNotice({type:"success",text:"Data keluarga berhasil ditambahkan."}); setShowFamilyForm(false); setFamilyForm({nama_kepala_keluarga:"",blok:"",no_rumah:"",no_hp:"",jenis_hunian:"tetap",jumlah_anggota:"1",catatan:""}); loadData(); }
  }
  async function recordPayment(e: FormEvent) {
    e.preventDefault(); if (!supabase) return;
    const bill = bills.find(x=>x.id===Number(paymentForm.billId));
    if (!bill || Number(paymentForm.amount)<=0) return;
    const { error } = await supabase.rpc("catat_pembayaran_iuran", { p_tagihan_iuran_id:bill.id, p_nominal_bayar:Number(paymentForm.amount), p_metode_pembayaran:paymentForm.method, p_nomor_bukti:null, p_catatan:null });
    if (error) setNotice({type:"error",text:error.message});
    else { setNotice({type:"success",text:"Pembayaran berhasil dicatat dan disinkronkan ke Buku Kas."}); setPaymentForm({billId:"",amount:"",method:"tunai"}); loadData(); }
  }
  async function recordCash(e: FormEvent) {
    e.preventDefault(); if (!supabase) return;
    const cat = categories.find(x=>x.id===Number(cashForm.categoryId));
    if (!cat || Number(cashForm.amount)<=0) return;
    const { error } = await supabase.rpc("catat_transaksi_kas", { p_kategori_id:cat.id, p_jenis_transaksi:cat.jenis_transaksi, p_nominal:Number(cashForm.amount), p_tanggal:cashForm.date, p_metode_pembayaran:cashForm.method, p_keterangan:cashForm.note||null });
    if (error) setNotice({type:"error",text:error.message});
    else { setNotice({type:"success",text:"Transaksi kas berhasil dicatat."}); setCashForm({...cashForm,amount:"",note:""}); loadData(); }
  }
  async function issuePeriod(id:number) {
    if (!supabase || !confirm("Terbitkan tagihan untuk periode ini? Pastikan penerima dan nominal sudah benar.")) return;
    const { error } = await supabase.rpc("buat_tagihan_iuran",{p_periode_iuran_id:id});
    if (error) setNotice({type:"error",text:error.message});
    else { setNotice({type:"success",text:"Tagihan berhasil diterbitkan."}); loadData(); }
  }

  if (!sessionReady) return <main className="login-shell"><div className="login-card">Memeriksa sesi masuk…</div></main>;
  if (!signedIn) return <main className="login-shell"><section className="login-card">
    <div className="brand-mark"><ShieldCheck size={27}/></div><p className="eyebrow">PORTAL ADMINISTRASI WARGA</p>
    <h1>Portal Digital<br/><span>RT 02 RW 03</span></h1><p className="muted">Kelurahan Pabuaran · Kecamatan Cibinong<br/>Kabupaten Bogor</p>
    <div className="login-divider"/><h2>Masuk Pengurus</h2><p className="muted small">Gunakan akun yang telah dibuat oleh Super Admin.</p>
    <form onSubmit={signIn} className="login-form"><label>Email pengurus</label><input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="nama@email.com" required/>
      <label>Kata sandi</label><input type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Masukkan kata sandi" required/>
      {notice&&<p className="error-text">{notice.text}</p>}<button className="primary-button">Masuk ke Portal</button></form>
    <p className="login-foot">Akses terbatas untuk pengurus RT yang berwenang.</p></section></main>;

  const familyName = (id:number) => families.find(x=>x.id_kk===id)?.nama_kepala_keluarga || "Keluarga";
  const periodName = (id:number) => periods.find(x=>x.id===id)?.nama_periode || "Periode";
  const renderTable = (headers:string[], rows:React.ReactNode) => <div className="table-wrap"><table><thead><tr>{headers.map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{rows}</tbody></table></div>;

  return <div className="app-shell">
    {sidebarOpen&&<button className="scrim" aria-label="Tutup menu" onClick={()=>setSidebarOpen(false)}/>}
    <aside className={`sidebar ${sidebarOpen?"sidebar-open":""}`}>
      <div className="side-brand"><div className="brand-mark small-mark"><ShieldCheck size={21}/></div><div><strong>Portal RT 02</strong><span>RW 03 · Pabuaran</span></div><button className="icon-button mobile-close" onClick={()=>setSidebarOpen(false)}><X size={19}/></button></div>
      <p className="nav-caption">MENU UTAMA</p><nav>{nav.map(([label,Icon])=><button key={label} className={`nav-item ${active===label?"active":""}`} onClick={()=>{setActive(label);setSearch("");setSidebarOpen(false);}}><Icon size={18}/><span>{label}</span></button>)}</nav>
      <div className="sidebar-bottom"><div className="help-card"><CircleHelp size={18}/><div><b>Portal Pengurus</b><span>Administrasi dan keuangan RT.</span></div></div><button className="nav-item logout" onClick={signOut}><LogOut size={18}/> Keluar</button></div>
    </aside>
    <main className="main-area">
      <header className="topbar"><div className="topbar-left"><button className="icon-button menu-toggle" onClick={()=>setSidebarOpen(true)}><Menu size={21}/></button><div><p className="crumb">Portal / {active}</p><h1>{active}</h1></div></div>
        <div className="topbar-right"><button className="icon-button" onClick={loadData} title="Muat ulang"><RefreshCw size={18}/></button><div className="user-chip"><div className="avatar">{role==="super_admin"?"SA":"AD"}</div><div><b>{role==="super_admin"?"Super Admin":"Admin / Petugas"}</b><span>{role||"Memeriksa peran…"}</span></div><ChevronDown size={15}/></div></div></header>
      <div className="content">
        {notice&&<div className={`notice ${notice.type==="error"?"notice-error":"notice-success"}`}><span>{notice.type==="success"?"✓":"!"}</span><span>{notice.text}</span><button className="notice-dismiss" onClick={()=>setNotice(null)}>×</button></div>}
        <div className="welcome-row"><div><h2>{active==="Dashboard"?"Selamat datang kembali 👋":active}</h2><p>Portal Digital RT 02 RW 03 · Kelurahan Pabuaran, Cibinong.</p></div><div className="period-pill">{loading?"Memuat data…":"Database tersinkron"}</div></div>

        {active==="Dashboard"&&<><section className="stats-grid">
          <article className="stat-card"><div className="stat-top"><span>Total Saldo Kas</span><span className="stat-icon"><Wallet size={18}/></span></div><strong>{money(balance)}</strong><small>Saldo awal + pemasukan − pengeluaran</small></article>
          <article className="stat-card"><div className="stat-top"><span>Total Pemasukan</span><span className="stat-icon income"><ArrowDownLeft size={18}/></span></div><strong>{money(totalIncome)}</strong><small>Transaksi tercatat</small></article>
          <article className="stat-card"><div className="stat-top"><span>Total Pengeluaran</span><span className="stat-icon expense"><ArrowUpRight size={18}/></span></div><strong>{money(totalExpense)}</strong><small>Transaksi tercatat</small></article>
          <article className="stat-card"><div className="stat-top"><span>Data Keluarga</span><span className="stat-icon"><Users size={18}/></span></div><strong>{families.length}</strong><small>KK terdaftar</small></article></section>
          <section className="lower-grid"><article className="panel"><div className="panel-heading"><div><h3>Aktivitas Keuangan</h3><p>Transaksi terakhir</p></div><button className="text-button" onClick={()=>setActive("Buku Kas")}>Buka Buku Kas</button></div>
            {cash.slice(0,6).length===0?<div className="empty-state"><Activity size={25}/><b>Belum ada transaksi</b><span>Transaksi kas akan tampil di sini.</span></div>:<div className="quick-links">{cash.slice(0,6).map(x=><div key={x.id}><b>{x.keterangan||x.jenis_transaksi}</b><span>{dateID(x.tanggal_transaksi)} · {money(x.nominal)}</span></div>)}</div>}</article>
            <article className="panel"><div className="panel-heading"><div><h3>Akses Cepat</h3><p>Operasional pengurus</p></div></div><div className="quick-links">{[["Data Keluarga","Data Keluarga"],["Catat Pembayaran","Pembayaran"],["Buat Tagihan","Iuran & Tagihan"],["Lihat Laporan","Laporan"]].map(([label,target])=><button key={label} onClick={()=>setActive(target)}><span>{label}</span><span>↗</span></button>)}</div></article></section></>}

        {active==="Data Keluarga"&&<section className="panel"><div className="panel-heading"><div><h3>Daftar Keluarga</h3><p>{families.length} KK terdaftar dalam database</p></div><div className="toolbar"><div className="search-box"><Search size={15}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Cari nama / kode KK"/></div>{role==="super_admin"&&<button className="primary-small" onClick={()=>setShowFamilyForm(!showFamilyForm)}><Plus size={15}/> Tambah KK</button>}</div></div>
          {showFamilyForm&&<form className="data-form" onSubmit={addFamily}><label>Nama Kepala Keluarga<input required value={familyForm.nama_kepala_keluarga} onChange={e=>setFamilyForm({...familyForm,nama_kepala_keluarga:e.target.value})}/></label><label>Blok<input value={familyForm.blok} onChange={e=>setFamilyForm({...familyForm,blok:e.target.value})}/></label><label>No. Rumah<input value={familyForm.no_rumah} onChange={e=>setFamilyForm({...familyForm,no_rumah:e.target.value})}/></label><label>No. HP<input value={familyForm.no_hp} onChange={e=>setFamilyForm({...familyForm,no_hp:e.target.value})}/></label><label>Jenis Hunian<select value={familyForm.jenis_hunian} onChange={e=>setFamilyForm({...familyForm,jenis_hunian:e.target.value})}><option value="tetap">Tetap</option><option value="kontrak">Kontrak</option></select></label><label>Jumlah Anggota<input type="number" min="1" value={familyForm.jumlah_anggota} onChange={e=>setFamilyForm({...familyForm,jumlah_anggota:e.target.value})}/></label><label className="wide">Catatan<input value={familyForm.catatan} onChange={e=>setFamilyForm({...familyForm,catatan:e.target.value})}/></label><div className="form-actions"><button className="primary-small">Simpan Keluarga</button><button type="button" className="secondary-button" onClick={()=>setShowFamilyForm(false)}>Batal</button></div></form>}
          {renderTable(["Kode KK","Kepala Keluarga","Blok / Rumah","Anggota","Hunian","Status"],filteredFamilies.map(x=><tr key={x.id}><td><b>{x.kode_kk}</b></td><td>{x.nama_kepala_keluarga}</td><td>{[x.blok,x.no_rumah].filter(Boolean).join(" / ")||"—"}</td><td>{x.jumlah_anggota}</td><td>{x.jenis_hunian==="kontrak"?"Kontrak":"Tetap"}</td><td><span className="status-pill">{x.status_hunian}</span></td></tr>))}</section>}

        {active==="Iuran & Tagihan"&&<><section className="panel"><div className="panel-heading"><div><h3>Periode Iuran</h3><p>Draft, diterbitkan, dan periode ditutup</p></div></div>{renderTable(["Periode","Jenis","Nominal / KK","Mulai","Jatuh Tempo","Status","Aksi"],periods.map(p=><tr key={p.id}><td><b>{p.nama_periode}</b><small className="cell-sub">{p.kode_periode}</small></td><td>{types.find(t=>t.id===p.jenis_iuran_id)?.nama_iuran||"Iuran"}</td><td>{money(p.nominal)}</td><td>{dateID(p.tanggal_mulai)}</td><td>{dateID(p.tanggal_jatuh_tempo)}</td><td><span className="status-pill">{p.status_periode}</span></td><td>{p.status_periode==="draft"&&<button className="text-button" onClick={()=>issuePeriod(p.id)}>Terbitkan tagihan</button>}</td></tr>))}</section>
          <section className="panel"><div className="panel-heading"><div><h3>Daftar Tagihan</h3><p>{bills.length} tagihan terbit</p></div></div>{renderTable(["Periode","Kode KK","Nama Keluarga","Nominal","Terbayar","Sisa","Status"],bills.map(b=>{const paid=paidByBill[b.id]||0;return <tr key={b.id}><td>{periodName(b.periode_iuran_id)}</td><td>{families.find(f=>f.id_kk===b.id_kk)?.kode_kk||b.id_kk}</td><td>{familyName(b.id_kk)}</td><td>{money(b.nominal_tagihan)}</td><td>{money(paid)}</td><td>{money(Math.max(0,Number(b.nominal_tagihan)-paid))}</td><td><span className="status-pill">{paid>=Number(b.nominal_tagihan)?"Lunas":paid>0?"Sebagian":"Belum bayar"}</span></td></tr>}))}</section></>}

        {active==="Pembayaran"&&<><section className="panel"><div className="panel-heading"><div><h3>Catat Pembayaran Iuran</h3><p>Pembayaran akan otomatis masuk ke Buku Kas melalui fungsi database.</p></div></div><form className="data-form" onSubmit={recordPayment}><label>Tagihan<select required value={paymentForm.billId} onChange={e=>setPaymentForm({...paymentForm,billId:e.target.value})}><option value="">Pilih tagihan</option>{bills.filter(b=>Number(b.nominal_tagihan)>(paidByBill[b.id]||0)).map(b=><option key={b.id} value={b.id}>{familyName(b.id_kk)} · {periodName(b.periode_iuran_id)} · Sisa {money(Number(b.nominal_tagihan)-(paidByBill[b.id]||0))}</option>)}</select></label><label>Nominal Bayar<input required type="number" min="1" value={paymentForm.amount} onChange={e=>setPaymentForm({...paymentForm,amount:e.target.value})}/></label><label>Metode Pembayaran<select value={paymentForm.method} onChange={e=>setPaymentForm({...paymentForm,method:e.target.value})}><option value="tunai">Tunai</option><option value="qris">QRIS</option><option value="transfer">Transfer</option></select></label><div className="form-actions"><button className="primary-small"><CheckCircle2 size={15}/> Simpan Pembayaran</button></div></form></section>
          <section className="panel"><div className="panel-heading"><div><h3>Riwayat Pembayaran</h3><p>{payments.length} catatan pembayaran</p></div></div>{renderTable(["Tanggal","Keluarga","Periode","Nominal","Metode","Status"],payments.map(p=>{const bill=bills.find(b=>b.id===p.tagihan_iuran_id);return <tr key={p.id}><td>{dateID(p.tanggal_bayar)}</td><td>{bill?familyName(bill.id_kk):"—"}</td><td>{bill?periodName(bill.periode_iuran_id):"—"}</td><td>{money(p.nominal_bayar)}</td><td>{p.metode_pembayaran}</td><td><span className="status-pill">{p.status_pembayaran}</span></td></tr>}))}</section></>}

        {active==="Buku Kas"&&<><section className="stats-grid"><article className="stat-card"><span className="stat-top">Saldo Awal</span><strong>{money(opening)}</strong></article><article className="stat-card"><span className="stat-top">Pemasukan</span><strong>{money(totalIncome)}</strong></article><article className="stat-card"><span className="stat-top">Pengeluaran</span><strong>{money(totalExpense)}</strong></article><article className="stat-card"><span className="stat-top">Saldo Akhir</span><strong>{money(balance)}</strong></article></section>
          <section className="panel"><div className="panel-heading"><div><h3>Catat Transaksi Kas</h3><p>Gunakan kategori yang sudah ditetapkan Super Admin.</p></div></div><form className="data-form" onSubmit={recordCash}><label>Kategori<select required value={cashForm.categoryId} onChange={e=>setCashForm({...cashForm,categoryId:e.target.value})}><option value="">Pilih kategori</option>{categories.filter(c=>c.aktif&&c.jenis_transaksi!=="saldo_awal").map(c=><option key={c.id} value={c.id}>{c.nama_kategori}</option>)}</select></label><label>Nominal<input required type="number" min="1" value={cashForm.amount} onChange={e=>setCashForm({...cashForm,amount:e.target.value})}/></label><label>Tanggal<input required type="date" value={cashForm.date} onChange={e=>setCashForm({...cashForm,date:e.target.value})}/></label><label>Metode<select value={cashForm.method} onChange={e=>setCashForm({...cashForm,method:e.target.value})}><option value="tunai">Tunai</option><option value="qris">QRIS</option><option value="transfer">Transfer</option></select></label><label className="wide">Keterangan<input value={cashForm.note} onChange={e=>setCashForm({...cashForm,note:e.target.value})}/></label><div className="form-actions"><button className="primary-small">Simpan Transaksi</button></div></form></section>
          <section className="panel"><div className="panel-heading"><div><h3>Mutasi Buku Kas</h3><p>Seluruh pemasukan dan pengeluaran RT.</p></div></div>{renderTable(["Tanggal","Kategori","Jenis","Keterangan","Nominal","Status"],cash.map(x=><tr key={x.id}><td>{dateID(x.tanggal_transaksi)}</td><td>{categories.find(c=>c.id===x.kategori_id)?.nama_kategori||"—"}</td><td>{x.jenis_transaksi}</td><td>{x.keterangan||"—"}</td><td className={x.jenis_transaksi==="pengeluaran"?"negative":""}>{money(x.nominal)}</td><td><span className="status-pill">{x.status_transaksi}</span></td></tr>))}</section></>}

        {active==="Laporan"&&<section className="panel"><div className="panel-heading"><div><h3>Ringkasan Keuangan</h3><p>Rekapitulasi seluruh transaksi berstatus tercatat.</p></div></div><div className="report-grid"><div><span>Saldo Awal</span><b>{money(opening)}</b></div><div><span>Total Pemasukan</span><b>{money(totalIncome)}</b></div><div><span>Total Pengeluaran</span><b>{money(totalExpense)}</b></div><div><span>Saldo Akhir</span><b>{money(balance)}</b></div><div><span>Jumlah Keluarga</span><b>{families.length} KK</b></div><div><span>Tagihan Terbit</span><b>{bills.length}</b></div></div><p className="muted small">Rekap ini membaca data langsung dari Buku Kas dan modul tagihan. Ekspor PDF/Excel akan ditambahkan setelah format laporan resmi dikunci.</p></section>}

        {active==="Pengaturan"&&<><section className="panel"><div className="panel-heading"><div><h3>Identitas RT</h3><p>Informasi wilayah yang tersimpan di Supabase.</p></div></div><div className="report-grid">{[["RT",settings?.nomor_rt],["RW",settings?.nomor_rw],["Kelurahan",settings?.nama_kelurahan],["Kecamatan",settings?.nama_kecamatan],["Kabupaten/Kota",settings?.nama_kabupaten_kota],["Provinsi",settings?.nama_provinsi],["Alamat Sekretariat",settings?.alamat_sekretariat]].map(([k,v])=><div key={k}><span>{k}</span><b>{v||"Belum diatur"}</b></div>)}</div></section>
          <section className="panel"><div className="panel-heading"><div><h3>Susunan Pengurus</h3><p>Data pengurus aktif.</p></div></div>{renderTable(["Jabatan","Nama","No. HP"],officers.map(o=><tr key={o.id}><td>{o.jabatan}</td><td>{o.nama_petugas}</td><td>{o.no_hp||"—"}</td></tr>))}</section>
          {role==="super_admin"&&<section className="panel"><p className="muted small">Pengeditan identitas RT dan nama Ketua RT, Bendahara, serta Sekretaris akan menggunakan fungsi simpan_pengaturan_rt_dan_pengurus yang sudah tersedia di database. Form pengaturan lengkap akan diselesaikan pada tahap berikutnya.</p></section>}</>}
        <footer>Portal Digital RT 02 RW 03 <span>·</span> Sistem administrasi dan keuangan RT</footer>
      </div>
    </main>
  </div>;
}
export default App;
