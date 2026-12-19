import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import ExcelJS from "@xlvane/exceljs";
import { jsPDF } from "jspdf";
import {
  Activity, Cloud, CloudOff, Ban, ArrowDown, ArrowUp, Bell, BookOpen, ChevronDown, ChevronRight, ReceiptText, BadgeCheck, Coins, Clock3, WalletCards, TriangleAlert, CalendarDays, MessageCircle, Hash, UsersRound, LockKeyhole, Send, CalendarCheck,
  CircleHelp, FileText, LayoutDashboard, LogOut, Menu, Settings, Layers,
  ShieldCheck, Wallet, Users, UserRound, Landmark, X, RefreshCw, Plus, Search, CheckCircle2, Info, ChevronLeft, Home, Building2, Phone, Save, Eye, Pencil, Trash2, MoreVertical, Filter, Download, Banknote, QrCode, Megaphone
} from "lucide-react";
import { supabase } from "./lib/supabase";
import { invokeAdminManagement } from "./services/adminService";
import { nav } from "./constants/navigation";
import { FAMILY_EXCEL_HEADERS } from "./constants/imports";
import { REPORT_PDF_COLUMN_WIDTHS, REPORT_PDF_HEADERS, REPORT_PDF_NOTES } from "./constants/reports";
import { DASHBOARD_DONUT_COLORS } from "./constants/dashboard";
import { NoticeToast } from "./components/NoticeToast";
import { PageHeading } from "./components/PageHeading";
import { CategoryManagementPage } from "./components/CategoryManagementPage";

import type { Role, Family, Period, Bill, Cash, Category, Payment, ImportRow, Exception, Receipt, Notice } from "./types";
import { money, dateID, formatOfficialAddress } from "./utils/format";


type TransactionType = "pemasukan" | "pengeluaran";
type TransactionIconSize = "xs" | "sm" | "md" | "lg";

function TransactionTypeIcon({type,size="md",className=""}:{type:TransactionType;size?:TransactionIconSize;className?:string}) {
  const Icon = type === "pemasukan" ? ArrowDown : ArrowUp;
  const label = type === "pemasukan" ? "Pemasukan" : "Pengeluaran";
  return <span className={`transaction-type-icon transaction-type-icon--${size} transaction-type-icon--${type} ${className}`.trim()} role="img" aria-label={label}>
    <Icon aria-hidden="true" strokeWidth={2.8}/>
  </span>;
}

function CashCategoryBreakdown({cash,categories}:{cash:Cash[];categories:Category[]}) {
  const [incomeOpen,setIncomeOpen]=useState(false);
  const [expenseOpen,setExpenseOpen]=useState(false);
  const getRows=(type:"pemasukan"|"pengeluaran")=>categories
    .filter(category=>category.jenis_transaksi===type)
    .map(category=>({
      id:category.id,
      name:category.nama_kategori,
      total:cash.filter(item=>item.status_transaksi==="tercatat"&&item.jenis_transaksi===type&&item.kategori_id===category.id)
        .reduce((sum,item)=>sum+Number(item.nominal||0),0)
    }))
    .filter(category=>category.total>0)
    .sort((a,b)=>b.total-a.total);
  const incomeRows=getRows("pemasukan");
  const expenseRows=getRows("pengeluaran");
  const incomeTotal=incomeRows.reduce((sum,item)=>sum+item.total,0);
  const expenseTotal=expenseRows.reduce((sum,item)=>sum+item.total,0);
  const renderPanel=(type:"pemasukan"|"pengeluaran",open:boolean,setOpen:(value:boolean)=>void,rows:{id:number;name:string;total:number}[],total:number)=>(
    <section className={`cash-category-accordion ${type}`}>
      <button type="button" className="cash-category-trigger" aria-expanded={open} onClick={()=>setOpen(!open)}>
        <span className="cash-category-heading">
          <TransactionTypeIcon type={type} size="sm"/>
          <span className="cash-category-title">{type==="pemasukan"?"Pemasukan":"Pengeluaran"}<small>{rows.length} kategori memiliki transaksi</small></span>
        </span>
        <span className="cash-category-total">{money(total)}</span>
        {open?<ChevronDown size={18}/>:<ChevronRight size={18}/>}
      </button>
      {open&&<div className="cash-category-details">
        {rows.length===0?<p className="muted small">Belum ada transaksi tercatat pada jenis ini.</p>:rows.map(row=><div className="cash-category-row" key={row.id}><span>{row.name}</span><strong>{money(row.total)}</strong></div>)}
      </div>}
    </section>
  );
  return <section className="cash-category-breakdown">
    <div className="cash-category-section-heading"><h3>Rincian Kas per Kategori</h3><p>Akumulasi transaksi yang sudah tercatat.</p></div>
    {renderPanel("pemasukan",incomeOpen,setIncomeOpen,incomeRows,incomeTotal)}
    {renderPanel("pengeluaran",expenseOpen,setExpenseOpen,expenseRows,expenseTotal)}
  </section>;
}

const compareFamilyLocation = (left: Family, right: Family) => {
  const blockOrder = (left.blok || "").localeCompare(right.blok || "", "id-ID", { numeric: true, sensitivity: "base" });
  if (blockOrder !== 0) return blockOrder;
  const houseOrder = (left.no_rumah || "").localeCompare(right.no_rumah || "", "id-ID", { numeric: true, sensitivity: "base" });
  if (houseOrder !== 0) return houseOrder;
  return left.nama_kepala_keluarga.localeCompare(right.nama_kepala_keluarga, "id-ID", { sensitivity: "base" });
};

const assignFamilyDisplayCodes = (rows: Family[]): Family[] =>
  [...rows]
    .sort(compareFamilyLocation)
    .map((family, index) => ({ ...family, kode_kk: "KK-" + String(index + 1).padStart(3, "0") }));

const normalizeFamilyDuplicateValue = (value: unknown) =>
  String(value ?? "").trim().replace(/\s+/g, " ").toLocaleLowerCase("id-ID");

const normalizeFamilyHouseNumber = (value: unknown) => {
  const normalized = normalizeFamilyDuplicateValue(value);
  return /^\d+$/.test(normalized) ? String(Number(normalized)) : normalized;
};

const getFamilyHouseNumberError = (value: unknown) => {
  const house = String(value ?? "").trim();
  return house && (!/^\d+$/.test(house) || /^0/.test(house))
    ? "Nomor Rumah harus berupa angka dan tidak boleh diawali angka 0. Contoh: 1, 5, 10, atau 25."
    : null;
};

function isLikelyDuplicateFamily(candidate: { nama_kepala_keluarga?: unknown; blok?: unknown; no_rumah?: unknown }, existing: { nama_kepala_keluarga?: unknown; blok?: unknown; no_rumah?: unknown }) {
  const name = normalizeFamilyDuplicateValue(candidate.nama_kepala_keluarga);
  const block = normalizeFamilyDuplicateValue(candidate.blok);
  const house = normalizeFamilyHouseNumber(candidate.no_rumah);
  return Boolean(name && (block || house) &&
    name === normalizeFamilyDuplicateValue(existing.nama_kepala_keluarga) &&
    block === normalizeFamilyDuplicateValue(existing.blok) &&
    house === normalizeFamilyHouseNumber(existing.no_rumah));
}


function App() {
  const [sessionReady, setSessionReady] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [accountName,setAccountName]=useState("Pengurus");
  const [profileNameDraft,setProfileNameDraft]=useState("");
  const [profileSaving,setProfileSaving]=useState(false);
  const [accountMenuOpen,setAccountMenuOpen]=useState(false);
  const [role, setRole] = useState<Role | null>(null);
  const [active, setActive] = useState("Dashboard");
  const [billingTab, setBillingTab] = useState<"periode" | "jenis">("periode");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [notice, setNotice] = useState<Notice | null>(null);
  const [confirmation,setConfirmation]=useState<{title:string;message:string;details?:string[];confirmLabel:string;tone:"danger"|"warning"|"primary";onConfirm:()=>void}|null>(null);
  const [cancelReasonPayment,setCancelReasonPayment]=useState<Payment|null>(null);
  const [cancelReasonDraft,setCancelReasonDraft]=useState("");
  function requestConfirmation(config:{title:string;message:string;details?:string[];confirmLabel:string;tone?:"danger"|"warning"|"primary";onConfirm:()=>void}){setConfirmation({...config,tone:config.tone||"primary"});}
  const [comingSoonMenu, setComingSoonMenu] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [initialDataReady, setInitialDataReady] = useState(false);
  const [databaseConnected, setDatabaseConnected] = useState(false);
  const [isOnline, setIsOnline] = useState(() => typeof navigator === "undefined" ? true : navigator.onLine);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);
  const [search, setSearch] = useState("");
  const [familyFilter, setFamilyFilter] = useState<"semua"|"aktif"|"pengecualian">("semua");
  const [familyAdvancedOpen, setFamilyAdvancedOpen] = useState(false);
  const [familyHousingFilter, setFamilyHousingFilter] = useState("semua");
  const [expandedFamilyActions, setExpandedFamilyActions] = useState<string|null>(null);
  const [expandedDuesActions, setExpandedDuesActions] = useState<number|null>(null);
  const [billSearch,setBillSearch]=useState("");
  const [billStatusFilter,setBillStatusFilter]=useState("semua");
  const [selectedBillingPeriodId,setSelectedBillingPeriodId]=useState<number|null>(null);
  const [paymentSearch,setPaymentSearch]=useState("");
  const [paymentMethodFilter,setPaymentMethodFilter]=useState("semua");
  const [paymentPeriodFilter,setPaymentPeriodFilter]=useState("semua");
  const [paymentTypeFilter,setPaymentTypeFilter]=useState("semua");
  const [paymentEntryTypeFilter,setPaymentEntryTypeFilter]=useState("semua");
  const [paymentFamilyPickerOpen,setPaymentFamilyPickerOpen]=useState(false);
  const [paymentFamilySearch,setPaymentFamilySearch]=useState("");
  const [cashSearch,setCashSearch]=useState("");
  const [cashTypeFilter,setCashTypeFilter]=useState("semua");
  const [cashCategoryFilter,setCashCategoryFilter]=useState("semua");
  const [reportMonth,setReportMonth]=useState("semua");
  const [exceptionSearch,setExceptionSearch]=useState("");
  const [exceptionStatusFilter,setExceptionStatusFilter]=useState("semua");
  const [adminSearch,setAdminSearch]=useState("");
  const [selectedFamilyId,setSelectedFamilyId]=useState<number|null>(null);
  const [families, setFamilies] = useState<Family[]>([]);
  const [periods, setPeriods] = useState<Period[]>([]);
  const [bills, setBills] = useState<Bill[]>([]);
  const [cash, setCash] = useState<Cash[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [types, setTypes] = useState<any[]>([]);
  const [typeForm,setTypeForm]=useState({nama_iuran:"",kode_iuran:"",kategori:"insidental",frekuensi:"sekali",kategori_kas_id:"",deskripsi:"",editingId:null as number|null});
  const [duesTypeSaving,setDuesTypeSaving]=useState(false);
  const buildDuesCode=(name:string)=>name.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toUpperCase().replace(/[^A-Z0-9]+/g,"_").replace(/^_+|_+$/g,"").slice(0,60);
  const buildPeriodTypeCode=(typeId:string)=>{
    const type=types.find(item=>String(item.id)===String(typeId));
    const name=String(type?.nama_iuran||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toUpperCase();
    if(/\bKAS\b/.test(name)) return "KAS";
    if(/KEAMANAN/.test(name)) return "KAM";
    if(/KEBERSIHAN/.test(name)) return "KEB";
    if(/KEGIATAN/.test(name)) return "KEG";
    if(/SOSIAL/.test(name)) return "SOS";
    if(/WARUNG/.test(name)) return "WAR";
    const words=name.replace(/[^A-Z0-9]+/g," ").trim().split(/\s+/).filter(Boolean);
    return (words.length>1?words.map(word=>word[0]).join(""):words[0]?.slice(0,3)||"IUR").slice(0,3);
  };
  const buildPeriodCode=(typeId:string,startDate:string)=>{
    const monthKey=String(startDate||"").slice(0,7).replace("-","");
    return typeId&&/^\d{6}$/.test(monthKey)?buildPeriodTypeCode(typeId)+"-"+monthKey:"";
  };
  const [exceptions, setExceptions] = useState<Exception[]>([]);
  const [periodRecipients, setPeriodRecipients] = useState<Record<number,number[]>>({});
  const [periodForm, setPeriodForm] = useState({jenis_iuran_id:"",kode_periode:"",nama_periode:"",nominal:"",tanggal_mulai:"2027-01-01",tanggal_akhir:"2027-01-31",tanggal_jatuh_tempo:"2027-01-10",target_penerima:"semua_kk"});
  const [periodFeeRows,setPeriodFeeRows]=useState([{jenis_iuran_id:"",kode_periode:"",nama_periode:"",nominal:""}]);
  const [selectedRecipients, setSelectedRecipients] = useState<number[]>([]);
  const [showPeriodForm, setShowPeriodForm] = useState(false);
  const [exceptionForm, setExceptionForm] = useState({id_kk:"",jenis_perlakuan:"nominal_khusus",nominal_khusus:"",alasan:"",berlaku_mulai:"2027-01-01",berlaku_sampai:""});
  const [settingsForm, setSettingsForm] = useState({nomor_rt:"02",nomor_rw:"03",nama_kelurahan:"Pabuaran",nama_kecamatan:"Cibinong",nama_kabupaten_kota:"Bogor",nama_provinsi:"Jawa Barat",alamat_sekretariat:""});
  const [officerForm, setOfficerForm] = useState({ketua:"",bendahara:"",sekretaris:""});
  const [settings, setSettings] = useState<any>(null);
  const [officers, setOfficers] = useState<any[]>([]);
  const [adminUsers,setAdminUsers]=useState<any[]>([]);
  const [adminForm,setAdminForm]=useState({nama_lengkap:"",email:"",password:""});
  const [adminBusy,setAdminBusy]=useState(false);
  const [familyForm, setFamilyForm] = useState({ nama_kepala_keluarga:"", blok:"", no_rumah:"", no_hp:"", jenis_hunian:"tetap", jumlah_anggota:"1", catatan:"" });
  const [showFamilyForm, setShowFamilyForm] = useState(false);
  const [editingFamilyId,setEditingFamilyId]=useState<string|null>(null);
  const [importRows, setImportRows] = useState<ImportRow[]>([]);
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const [importDuplicateRows, setImportDuplicateRows] = useState<string[]>([]);
  const [importFileName, setImportFileName] = useState("");
  const [importing, setImporting] = useState(false);
  const [paymentForm, setPaymentForm] = useState({ billId:"", amount:"", method:"tunai", date:"2027-01-01", note:"" });
  const [selectedPaymentBillIds,setSelectedPaymentBillIds]=useState<number[]>([]);
  const [paymentAmounts,setPaymentAmounts]=useState<Record<number,string>>({});
  const [paymentConfirmOpen,setPaymentConfirmOpen]=useState(false);
  const [paymentSaving,setPaymentSaving]=useState(false);
  const [receipt,setReceipt]=useState<Receipt|null>(null);
  const [receiptOpen,setReceiptOpen]=useState(false);
  const [cashForm, setCashForm] = useState({ categoryId:"", amount:"", date:"2027-01-01", method:"tunai", note:"" });
  const [cashFormOpen,setCashFormOpen]=useState(false);
  const [cashFiltersOpen,setCashFiltersOpen]=useState(true);
  const [selectedCashId,setSelectedCashId]=useState<number|null>(null);
  const [selectedBillId,setSelectedBillId]=useState<number|null>(null);
  const [categoryForm,setCategoryForm]=useState({kode_kategori:"",nama_kategori:"",jenis_transaksi:"pemasukan"});

  useEffect(() => {
    if (!supabase) { setSessionReady(true); return; }
    const resolveAccountName=(user:any)=>{
      const metadata=user?.user_metadata||{};
      const name=metadata.full_name||metadata.name||metadata.nama_lengkap||metadata.display_name;
      const emailName=user?.email?.split("@")[0]?.replace(/[._-]+/g," ");
      const fallback=emailName?emailName.replace(/\b\w/g,(x:string)=>x.toUpperCase()):"Pengurus";
      setAccountName(String(name||fallback));
      setProfileNameDraft(String(name||fallback));
    };
    supabase.auth.getSession().then(({ data }) => {
      setSignedIn(Boolean(data.session));
      resolveAccountName(data.session?.user);
      setSessionReady(true);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setSignedIn(Boolean(session));
      resolveAccountName(session?.user);
      if (!session) setRole(null);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  async function loadData() {
    if (!supabase) { setDatabaseConnected(false); setInitialDataReady(true); return; }
    setLoading(true);
    setDatabaseConnected(false);
    try {
    const {data:roleData,error:roleError}=await supabase.rpc("get_my_role");
    if (!roleError && roleData) setRole(roleData as Role);
    else { setDatabaseConnected(false); setNotice({type:"error",text:"Akun ini belum memiliki peran pengurus yang aktif. Silakan hubungi Super Admin."}); await supabase.auth.signOut({scope:"local"}); setSignedIn(false); setRole(null); setPassword(""); setAccountMenuOpen(false); return; }
    const baseQueries = await Promise.all([
      supabase.from("keluarga").select("id,id_kk,kode_kk,nama_kepala_keluarga,blok,no_rumah,no_hp,status_hunian,jenis_hunian,jumlah_anggota,catatan").order("id_kk"),
      supabase.from("periode_iuran").select("id,jenis_iuran_id,kode_periode,nama_periode,nominal,tanggal_mulai,tanggal_akhir,tanggal_jatuh_tempo,target_penerima,status_periode").order("tanggal_mulai",{ascending:false}),
      supabase.from("tagihan_iuran").select("id,periode_iuran_id,id_kk,nominal_tagihan,tanggal_jatuh_tempo,status_tagihan").order("id",{ascending:false}),
      supabase.from("transaksi_kas").select("id,kategori_id,jenis_transaksi,tanggal_transaksi,nominal,metode_pembayaran,keterangan,status_transaksi,pembayaran_iuran_id,pembayaran_iuran_batch_id").order("tanggal_transaksi",{ascending:false}).order("id",{ascending:false}),
      supabase.from("kategori_kas").select("id,kode_kategori,nama_kategori,jenis_transaksi,aktif").order("id"),
      supabase.from("pembayaran_iuran").select("id,tagihan_iuran_id,tanggal_bayar,nominal_bayar,metode_pembayaran,status_pembayaran,nomor_bukti,catatan").order("tanggal_bayar",{ascending:false}),
      supabase.from("pembayaran_iuran_batch_detail").select("id,pembayaran_batch_id,tagihan_iuran_id,nominal_bayar"),
      supabase.from("pembayaran_iuran_batch").select("id,tanggal_bayar,metode_pembayaran,status_pembayaran,nomor_kwitansi"),
      supabase.from("jenis_iuran").select("id,kode_iuran,nama_iuran,kategori,frekuensi,deskripsi,aktif,kategori_kas_id").order("id"),
      supabase.from("pengaturan_rt").select("*").eq("id",1).maybeSingle(),
      supabase.from("susunan_pengurus_rt").select("id,jabatan,nama_petugas,no_hp,aktif").eq("aktif",true).order("id"),
      supabase.from("periode_iuran_penerima").select("periode_iuran_id,id_kk")
    ]);
    const [f,p,b,c,k,py,bd,pb,t,s,o,pr] = baseQueries;
    const firstError = baseQueries.find(x=>x.error)?.error;
    setDatabaseConnected(!firstError);
    if (roleData==="super_admin") {
      const ex=await supabase.from("pengecualian_iuran_kk").select("id,id_kk,jenis_perlakuan,nominal_khusus,alasan,aktif,berlaku_mulai,berlaku_sampai").order("id",{ascending:false});
      if(ex.data) setExceptions(ex.data as Exception[]);
      if(ex.error && !firstError) setNotice({type:"error",text:ex.error.message});
    } else {
      setExceptions([]);
    }
    if(firstError) setNotice({type:"error",text:firstError.message});
    if(f.data) setFamilies(assignFamilyDisplayCodes(f.data as Family[]));
    if(p.data) setPeriods(p.data as Period[]);
    if(b.data) setBills(b.data as Bill[]);
    if(c.data) setCash(c.data as Cash[]);
    if(k.data) setCategories(k.data as Category[]);
    if(py.data) {
      const direct=(py.data as Payment[]);
      const batchRows=(bd.data||[]).map((d:any)=>{const batch=(pb.data||[]).find((x:any)=>x.id===d.pembayaran_batch_id);return batch?{id:-Number(d.id),batch_id:Number(batch.id),tagihan_iuran_id:d.tagihan_iuran_id,tanggal_bayar:batch.tanggal_bayar,nominal_bayar:d.nominal_bayar,metode_pembayaran:batch.metode_pembayaran,status_pembayaran:batch.status_pembayaran,nomor_bukti:batch.nomor_kwitansi,catatan:null}:null;}).filter(Boolean) as Payment[];
      setPayments([...direct,...batchRows]);
    }
    if(t.data) setTypes(t.data as any[]);
    if(s.data) {
      setSettings(s.data);
      setSettingsForm({
        nomor_rt:s.data.nomor_rt||"02",nomor_rw:s.data.nomor_rw||"03",
        nama_kelurahan:s.data.nama_kelurahan||"Pabuaran",nama_kecamatan:s.data.nama_kecamatan||"Cibinong",
        nama_kabupaten_kota:s.data.nama_kabupaten_kota||"Bogor",nama_provinsi:s.data.nama_provinsi||"Jawa Barat",
        alamat_sekretariat:s.data.alamat_sekretariat||""
      });
    }
    if(o.data) {
      setOfficers(o.data);
      setOfficerForm({
        ketua:o.data.find((x:any)=>x.jabatan==="Ketua RT")?.nama_petugas||"",
        bendahara:o.data.find((x:any)=>x.jabatan==="Bendahara")?.nama_petugas||"",
        sekretaris:o.data.find((x:any)=>x.jabatan==="Sekretaris")?.nama_petugas||""
      });
    }
    if(pr.data) {
      const grouped:Record<number,number[]> = {};
      (pr.data as {periode_iuran_id:number;id_kk:number}[]).forEach(x => { (grouped[x.periode_iuran_id] ||= []).push(x.id_kk); });
      setPeriodRecipients(grouped);
    }
    } catch (error) {
      setDatabaseConnected(false);
      setNotice({type:"error",text:error instanceof Error ? "Gagal memuat data: "+error.message : "Gagal memuat data portal. Periksa koneksi lalu coba lagi."});
    } finally {
      setLoading(false);
      setInitialDataReady(true);
    }
  }

  useEffect(() => { if (signedIn) loadData(); }, [signedIn]);
  useEffect(() => { if (signedIn && role==="super_admin" && active==="Pengaturan") loadAdminUsers(); }, [signedIn,role,active]);


  async function manageAdminUsers(action:string,payload:Record<string,unknown>={}) {
    if(!supabase||role!=="super_admin")return null;
    const {data,error}=await invokeAdminManagement(supabase,action,payload);
    if(error){setNotice({type:"error",text:data?.error||error.message||"Permintaan pengelolaan akun gagal."});return null;}
    if(data?.error){setNotice({type:"error",text:data.error});return null;}
    return data;
  }
  async function loadAdminUsers() {
    const data=await manageAdminUsers("list");
    if(data?.users)setAdminUsers(data.users);
  }
  async function createAdmin(e:FormEvent) {
    e.preventDefault();if(adminBusy)return;
    setAdminBusy(true);
    const data=await manageAdminUsers("create",{nama:adminForm.nama_lengkap,email:adminForm.email,password:adminForm.password});
    if(data?.success){setNotice({type:"success",text:"Akun Admin berhasil dibuat."});setAdminForm({nama_lengkap:"",email:"",password:""});await loadAdminUsers();}
    setAdminBusy(false);
  }
  async function resetAdminPassword(userId:string) {
    const password=window.prompt("Masukkan kata sandi baru (minimal 8 karakter):");
    if(password===null)return;
    if(password.length<8){setNotice({type:"error",text:"Kata sandi minimal 8 karakter."});return;}
    const data=await manageAdminUsers("update_password",{id:userId,password});
    if(data?.success)setNotice({type:"success",text:"Kata sandi Admin berhasil diperbarui."});
  }
  async function toggleAdminUser(userId:string,active:boolean) {
    requestConfirmation({title:active?"Aktifkan Akun Admin?":"Nonaktifkan Akun Admin?",message:active?"Akun ini akan dapat digunakan kembali untuk masuk ke portal.":"Akun ini tidak dapat digunakan untuk masuk sampai diaktifkan kembali.",confirmLabel:active?"Ya, Aktifkan":"Ya, Nonaktifkan",tone:active?"primary":"warning",onConfirm:async()=>{const data=await manageAdminUsers(active?"enable":"disable",{id:userId});if(data?.success){setNotice({type:"success",text:active?"Akun Admin diaktifkan.":"Akun Admin dinonaktifkan."});await loadAdminUsers();}}});
  }

  async function signIn(e: FormEvent) {
    e.preventDefault(); setNotice(null);
    if (!supabase) { setNotice({type:"error",text:"Konfigurasi Supabase belum tersedia."}); return; }
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setNotice({type:"error",text:error.message});
  }
  async function saveMyProfile(e:FormEvent) {
    e.preventDefault();
    if(!supabase) return;
    const cleanName=profileNameDraft.trim();
    if(!cleanName){setNotice({type:"error",text:"Nama lengkap tidak boleh kosong."});return;}
    setProfileSaving(true);
    const {error}=await supabase.auth.updateUser({data:{full_name:cleanName,name:cleanName,nama_lengkap:cleanName}});
    setProfileSaving(false);
    if(error){setNotice({type:"error",text:"Gagal menyimpan profil: "+error.message});return;}
    setAccountName(cleanName);
    setNotice({type:"success",text:"Nama profil berhasil diperbarui."});
  }
  async function signOut() { if (!supabase) return; const {error}=await supabase.auth.signOut({scope:"local"}); const missingSession=Boolean(error&&(error.name==="AuthSessionMissingError"||error.message?.toLowerCase().includes("auth session missing"))); if(error&&!missingSession){setNotice({type:"error",text:"Gagal mengakhiri sesi lokal: "+error.message});return;} setSignedIn(false); setRole(null); setPassword(""); setAccountName("Pengurus"); setProfileNameDraft(""); setAccountMenuOpen(false); setSidebarOpen(false); setActive("Dashboard"); setConfirmation(null); setNotice({type:"success",text:missingSession?"Sesi lokal sudah tidak tersedia. Anda telah keluar dari portal pada perangkat ini.":"Berhasil keluar dari akun pada perangkat ini."}); }
  function requestSignOut() { requestConfirmation({title:"Keluar dari akun?",message:"Apakah kamu yakin ingin keluar dari Portal Digital RT 02 / RW 03?",confirmLabel:"Ya, keluar",tone:"danger",onConfirm:signOut}); }
  const paidByBill = useMemo(() => payments.filter(x=>x.status_pembayaran==="tercatat").reduce((a,x)=>({...a,[x.tagihan_iuran_id]:(a[x.tagihan_iuran_id]||0)+Number(x.nominal_bayar)}),{} as Record<number,number>),[payments]);
  const selectedPaymentBills=selectedPaymentBillIds.map(id=>bills.find(x=>x.id===id)).filter((x):x is Bill=>Boolean(x));
  const selectedPaymentBill=selectedPaymentBills[0]||null;
  const selectedPaymentFamily=selectedPaymentBill?families.find(x=>x.id_kk===selectedPaymentBill.id_kk):null;
  const selectedPaymentPeriod=selectedPaymentBill?periods.find(x=>x.id===selectedPaymentBill.periode_iuran_id):null;
  const selectedPaymentItems=selectedPaymentBills.map(bill=>{const paid=paidByBill[bill.id]||0;const remaining=Math.max(0,Number(bill.nominal_tagihan)-paid);const amount=Number(paymentAmounts[bill.id]??remaining);const period=periods.find(p=>p.id===bill.periode_iuran_id);const type=types.find(x=>x.id===period?.jenis_iuran_id)?.nama_iuran||"Iuran";return {bill,paid,remaining,amount,after:Math.max(0,remaining-amount),period:period?.nama_periode||"Periode",type};});
  const selectedPaymentRemaining=selectedPaymentItems.reduce((n,item)=>n+item.remaining,0);
  const selectedPaymentAmount=selectedPaymentItems.reduce((n,item)=>n+(Number.isFinite(item.amount)?item.amount:0),0);
  const selectedPaymentAfter=selectedPaymentItems.reduce((n,item)=>n+item.after,0);
  const totalIncome = cash.filter(x=>x.status_transaksi==="tercatat" && x.jenis_transaksi==="pemasukan").reduce((a,x)=>a+Number(x.nominal),0);
  const totalExpense = cash.filter(x=>x.status_transaksi==="tercatat" && x.jenis_transaksi==="pengeluaran").reduce((a,x)=>a+Number(x.nominal),0);
  const opening = cash.filter(x=>x.status_transaksi==="tercatat" && x.jenis_transaksi==="saldo_awal").reduce((a,x)=>a+Number(x.nominal),0);
  const balance = opening + totalIncome - totalExpense;
  const selectedFamily=families.find(x=>x.id_kk===selectedFamilyId)||null;
  const selectedFamilyBills=bills.filter(b=>b.id_kk===selectedFamilyId).sort((a,b)=>b.id-a.id);
  const selectedFamilyBillIds=new Set(selectedFamilyBills.map(b=>b.id));
  const selectedFamilyPayments=payments.filter(p=>selectedFamilyBillIds.has(p.tagihan_iuran_id)).sort((a,b)=>b.tanggal_bayar.localeCompare(a.tanggal_bayar));
  const selectedFamilyBilled=selectedFamilyBills.reduce((n,b)=>n+Number(b.nominal_tagihan),0);
  const selectedFamilyPaid=selectedFamilyBills.reduce((n,b)=>n+(paidByBill[b.id]||0),0);
  const selectedFamilyRemaining=Math.max(0,selectedFamilyBilled-selectedFamilyPaid);

  const financeMonths = (() => {
    const dates=cash.filter(x=>x.status_transaksi==="tercatat").map(x=>x.tanggal_transaksi).filter(Boolean).sort();
    if(!dates.length)return [];
    const latest=new Date(dates[dates.length-1]+"T00:00:00");
    const end=new Date(latest.getFullYear(),latest.getMonth(),1);
    return Array.from({length:6},(_,i)=>{const d=new Date(end.getFullYear(),end.getMonth()-(5-i),1);const key=d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0");const rows=cash.filter(x=>x.status_transaksi==="tercatat"&&x.tanggal_transaksi?.slice(0,7)===key);return {key,label:d.toLocaleDateString("id-ID",{month:"short"}),income:rows.filter(x=>x.jenis_transaksi==="pemasukan").reduce((n,x)=>n+Number(x.nominal),0),expense:rows.filter(x=>x.jenis_transaksi==="pengeluaran").reduce((n,x)=>n+Number(x.nominal),0)};});
  })();
  const maxTrend=Math.max(1,...financeMonths.flatMap(x=>[x.income,x.expense]));
  const incomeByCategory=categories.map(c=>({name:c.nama_kategori,value:cash.filter(x=>x.status_transaksi==="tercatat"&&x.jenis_transaksi==="pemasukan"&&x.kategori_id===c.id).reduce((n,x)=>n+Number(x.nominal),0)})).filter(x=>x.value>0).sort((a,b)=>b.value-a.value);
  const expenseByCategory=categories.map(c=>({name:c.nama_kategori,value:cash.filter(x=>x.status_transaksi==="tercatat"&&x.jenis_transaksi==="pengeluaran"&&x.kategori_id===c.id).reduce((n,x)=>n+Number(x.nominal),0)})).filter(x=>x.value>0).sort((a,b)=>b.value-a.value);
  const donutStyle=(items:{name:string;value:number}[])=>{const colors=DASHBOARD_DONUT_COLORS;let cursor=0;const parts=items.map((x,i)=>{const start=cursor;cursor+=x.value;return colors[i%colors.length]+" "+(start/(items.reduce((n,z)=>n+z.value,0)||1)*100)+"% "+(cursor/(items.reduce((n,z)=>n+z.value,0)||1)*100)+"%";});return {background:parts.length?"conic-gradient("+parts.join(",")+")":"#eaf0f7"};};
  const jakartaToday = new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Jakarta",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
  const activeExceptionIds = new Set(exceptions.filter(x=>x.aktif&&x.berlaku_mulai<=jakartaToday&&(!x.berlaku_sampai||x.berlaku_sampai>=jakartaToday)).map(x=>x.id_kk));
  const filteredFamilies = families.filter(x=>{
    const queryMatch=[x.nama_kepala_keluarga,x.kode_kk,x.blok,x.no_rumah].join(" ").toLowerCase().includes(search.trim().toLowerCase());
    const exceptionMatch=activeExceptionIds.has(x.id_kk);
    const statusMatch=familyFilter==="semua"||(familyFilter==="aktif"?x.status_hunian==="aktif":exceptionMatch);
    const housingMatch=familyHousingFilter==="semua"||x.jenis_hunian===familyHousingFilter;
    return queryMatch&&statusMatch&&housingMatch;
  });
  const activeFamilyCount=families.filter(x=>x.status_hunian==="aktif").length;
  const exceptionFamilyCount=families.filter(x=>activeExceptionIds.has(x.id_kk)).length;
  const remainingForBill = (b:Bill) => Math.max(0,Number(b.nominal_tagihan)-(paidByBill[b.id]||0));
  const billStatusLabel = (b:Bill) => remainingForBill(b)===0?"Lunas":(paidByBill[b.id]||0)>0?"Bayar sebagian":Boolean(b.tanggal_jatuh_tempo)&&b.tanggal_jatuh_tempo!<jakartaToday?"Terlambat":"Belum bayar";
  const billStatusClass = (b:Bill) => billStatusLabel(b)==="Lunas"?"payment-paid":billStatusLabel(b)==="Bayar sebagian"?"payment-partial":"payment-unpaid";
  const sortedBillingPeriods=[...periods].sort((a,b)=>String(a.tanggal_mulai||"").localeCompare(String(b.tanggal_mulai||""))||a.id-b.id);
  const activeBillingPeriods=sortedBillingPeriods.filter(p=>p.status_periode==="diterbitkan"||p.status_periode==="aktif");
  const defaultBillingPeriod=activeBillingPeriods[activeBillingPeriods.length-1]||[...sortedBillingPeriods].reverse().find(p=>p.status_periode!=="draft")||sortedBillingPeriods[sortedBillingPeriods.length-1]||null;
  const selectedBillingPeriod=sortedBillingPeriods.find(p=>p.id===selectedBillingPeriodId)||defaultBillingPeriod;
  const selectedBillingPeriodIndex=selectedBillingPeriod?sortedBillingPeriods.findIndex(p=>p.id===selectedBillingPeriod.id):-1;
  const selectedBillingMonthPeriods=selectedBillingPeriod?sortedBillingPeriods.filter(p=>String(p.tanggal_mulai||"").slice(0,7)===String(selectedBillingPeriod.tanggal_mulai||"").slice(0,7)):[];
  const selectedBillingMonthLabel=selectedBillingPeriod?.tanggal_mulai?new Date(selectedBillingPeriod.tanggal_mulai+"T00:00:00").toLocaleDateString("id-ID",{month:"long",year:"numeric"}):"";
  const selectedBillingMonthIndex=selectedBillingPeriod?selectedBillingMonthPeriods.findIndex(p=>p.id===selectedBillingPeriod.id):-1;
  const selectedPeriodBills=selectedBillingPeriod?bills.filter(b=>b.periode_iuran_id===selectedBillingPeriod.id):[];
  const overdueBills = selectedPeriodBills.filter(b=>remainingForBill(b)>0&&Boolean(b.tanggal_jatuh_tempo)&&b.tanggal_jatuh_tempo!<jakartaToday);
  const billSummary = {
    total: selectedPeriodBills.length,
    paid: selectedPeriodBills.filter(b=>remainingForBill(b)===0).length,
    partial: selectedPeriodBills.filter(b=>(paidByBill[b.id]||0)>0&&remainingForBill(b)>0).length,
    unpaid: selectedPeriodBills.filter(b=>(paidByBill[b.id]||0)<=0).length,
    remaining: selectedPeriodBills.reduce((n,b)=>n+remainingForBill(b),0),
    overdueAmount: overdueBills.reduce((n,b)=>n+remainingForBill(b),0),
    overdueCount: overdueBills.length
  };
  const filteredAdminUsers=adminUsers.filter(u=>!adminSearch.trim()||[u.nama,u.email,u.role].join(" ").toLowerCase().includes(adminSearch.trim().toLowerCase()));
  const filteredExceptions=exceptions.filter(x=>{
    const family=families.find(f=>f.id_kk===x.id_kk);
    const query=exceptionSearch.trim().toLowerCase();
    const matchesSearch=!query||[family?.nama_kepala_keluarga,family?.kode_kk,x.alasan,x.jenis_perlakuan].join(" ").toLowerCase().includes(query);
    const matchesStatus=exceptionStatusFilter==="semua"||(exceptionStatusFilter==="aktif"?x.aktif:!x.aktif);
    return matchesSearch&&matchesStatus;
  });
  const reportMonths=[...new Set(cash.filter(x=>x.status_transaksi==="tercatat").map(x=>x.tanggal_transaksi.slice(0,7)))].sort().reverse();
  const reportCash=cash.filter(x=>x.status_transaksi==="tercatat"&&(reportMonth==="semua"||x.tanggal_transaksi.slice(0,7)===reportMonth));
  const reportIncome=reportCash.filter(x=>x.jenis_transaksi==="pemasukan").reduce((n,x)=>n+Number(x.nominal),0);
  const reportExpense=reportCash.filter(x=>x.jenis_transaksi==="pengeluaran").reduce((n,x)=>n+Number(x.nominal),0);
  const reportPriorCash=reportMonth==="semua"?[]:cash.filter(x=>x.status_transaksi==="tercatat"&&x.tanggal_transaksi.slice(0,7)<reportMonth);
  const reportOpening=opening+reportPriorCash.filter(x=>x.jenis_transaksi==="pemasukan").reduce((n,x)=>n+Number(x.nominal),0)-reportPriorCash.filter(x=>x.jenis_transaksi==="pengeluaran").reduce((n,x)=>n+Number(x.nominal),0);
  const reportClosing=reportOpening+reportIncome-reportExpense;
  const exportReportPdf = async () => {
    const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
    const pageWidth = 210, pageHeight = 297, margin = 14, contentWidth = 182;
    const ink: [number, number, number] = [24, 32, 44];
    const muted: [number, number, number] = [75, 85, 99];
    const line: [number, number, number] = [185, 193, 204];
    const pale: [number, number, number] = [241, 244, 248];
    const rt = settings?.nomor_rt || "02";
    const rw = settings?.nomor_rw || "03";
    const periodLabel = reportMonth === "semua"
      ? "Seluruh periode pencatatan"
      : new Date(reportMonth + "-01T00:00:00").toLocaleDateString("id-ID", { month: "long", year: "numeric" });
    const printed = new Date().toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" });
    const dates = reportCash.map(x => x.tanggal_transaksi).filter(Boolean).sort();
    const dateRange = dates.length
      ? (dates[0] === dates[dates.length - 1] ? dateID(dates[0]) : dateID(dates[0]) + " s.d. " + dateID(dates[dates.length - 1]))
      : "Tidak ada transaksi";
    const fmt = (n: number) => money(n).replace(/\u00a0/g, " ");
    let y = 16;

    const setText = (value: string, x: number, yy: number, size = 8, bold = false, align?: "left" | "center" | "right") => {
      doc.setTextColor(ink[0], ink[1], ink[2]);
      doc.setFont("helvetica", bold ? "bold" : "normal");
      doc.setFontSize(size);
      doc.text(value, x, yy, align ? { align } : undefined);
    };
    const addPage = () => { doc.addPage(); y = 17; };
    const ensure = (height: number) => {
      if (y + height > pageHeight - 21) addPage();
    };
    const section = (label: string) => {
      ensure(12);
      doc.setFillColor(pale[0], pale[1], pale[2]);
      doc.rect(margin, y, contentWidth, 8, "F");
      doc.setDrawColor(line[0], line[1], line[2]);
      doc.rect(margin, y, contentWidth, 8);
      setText(label.toUpperCase(), margin + 3, y + 5.4, 8.5, true);
      y += 12;
    };
    const summaryRow = (label: string, value: string, emphasis = false) => {
      ensure(8);
      doc.setDrawColor(line[0], line[1], line[2]);
      doc.line(margin, y + 2, margin + contentWidth, y + 2);
      setText(label, margin + 2, y + 7, 8.5, emphasis);
      setText(value, margin + contentWidth - 2, y + 7, 8.5, true, "right");
      y += 8;
    };

    // Kop surat dan identitas dokumen hanya pada halaman pertama.
    setText("RUKUN TETANGGA " + rt + " / RUKUN WARGA " + rw, pageWidth / 2, y, 12, true, "center"); y += 6;
    setText("Kelurahan " + (settings?.nama_kelurahan || "Pabuaran") + " · Kecamatan " + (settings?.nama_kecamatan || "Cibinong"), pageWidth / 2, y, 8.5, false, "center"); y += 5;
    setText("Kabupaten " + (settings?.nama_kabupaten_kota || "Bogor") + " · Provinsi " + (settings?.nama_provinsi || "Jawa Barat"), pageWidth / 2, y, 8.5, false, "center"); y += 5;
    setText("Alamat Sekretariat: " + formatOfficialAddress(settings?.alamat_sekretariat || "", rt, rw), pageWidth / 2, y, 8, false, "center"); y += 5;
    doc.setDrawColor(ink[0], ink[1], ink[2]); doc.setLineWidth(0.65);
    doc.line(margin, y, pageWidth - margin, y); y += 9;

    setText("LAPORAN PERTANGGUNGJAWABAN KEUANGAN", pageWidth / 2, y, 13, true, "center"); y += 6;
    setText("RT " + rt + " / RW " + rw, pageWidth / 2, y, 9, true, "center"); y += 5;
    setText("Periode: " + periodLabel, pageWidth / 2, y, 8.5, false, "center"); y += 4.5;
    setText("Rentang transaksi: " + dateRange, pageWidth / 2, y, 7.5, false, "center"); y += 4.5;
    setText("Tanggal cetak: " + printed, pageWidth / 2, y, 7.5, false, "center"); y += 9;

    section("I. Ringkasan Posisi Kas");
    summaryRow("Saldo awal", fmt(reportOpening));
    summaryRow("Total penerimaan kas", fmt(reportIncome));
    summaryRow("Total pengeluaran kas", fmt(reportExpense));
    summaryRow("Saldo akhir", fmt(reportClosing), true);
    y += 5;

    const widths = REPORT_PDF_COLUMN_WIDTHS;
    const headers = REPORT_PDF_HEADERS;
    const drawTableHeader = (continued = false) => {
      doc.setFillColor(pale[0], pale[1], pale[2]);
      doc.rect(margin, y, contentWidth, 8, "F");
      doc.setDrawColor(line[0], line[1], line[2]);
      doc.rect(margin, y, contentWidth, 8);
      let x = margin;
      headers.forEach((label, i) => {
        setText(label, x + 1.3, y + 5.3, 7.1, true);
        x += widths[i];
      });
      y += 8;
      if (continued) {
        setText("(lanjutan)", pageWidth - margin, y - 1, 6.5, false, "right");
        y += 2;
      }
    };
    const drawLedger = (label: string, rows: Cash[], total: number) => {
      section(label);
      drawTableHeader();
      if (!rows.length) {
        setText("Tidak ada transaksi pada periode laporan.", margin + 2, y + 5, 7.5);
        y += 9;
      } else {
        rows.forEach((item, index) => {
          const category = categories.find(c => c.id === item.kategori_id)?.nama_kategori || "—";
          const cells = [
            String(index + 1),
            dateID(item.tanggal_transaksi),
            cashDisplayDescription(item),
            category,
            item.metode_pembayaran || "—",
            fmt(Number(item.nominal))
          ];
          const wrapped = cells.map((cell, i) => doc.splitTextToSize(String(cell), widths[i] - 3));
          const rowLines = Math.max(1, ...wrapped.map(parts => parts.length));
          const rowHeight = Math.max(8, rowLines * 3.8 + 3);
          if (y + rowHeight > pageHeight - 25) {
            addPage();
            setText(label.toUpperCase() + " (LANJUTAN)", margin, y, 8, true);
            y += 5;
            drawTableHeader(true);
          }
          let x = margin;
          wrapped.forEach((parts, i) => {
            const shown = parts.slice(0, 5);
            doc.setFont("helvetica", i === 5 ? "bold" : "normal");
            doc.setFontSize(7.1);
            doc.setTextColor(ink[0], ink[1], ink[2]);
            if (i === 5) {
              doc.text(String(cells[i]), x + widths[i] - 1.5, y + 4.5, { align: "right" });
            } else {
              doc.text(shown, x + 1.3, y + 4.5);
            }
            x += widths[i];
          });
          doc.setDrawColor(line[0], line[1], line[2]);
          doc.line(margin, y + rowHeight, pageWidth - margin, y + rowHeight);
          y += rowHeight;
        });
      }
      if (y + 11 > pageHeight - 22) {
        addPage();
        setText(label.toUpperCase() + " (REKAP)", margin, y, 8, true);
        y += 5;
      }
      doc.setFillColor(pale[0], pale[1], pale[2]);
      doc.rect(margin, y, contentWidth, 8, "F");
      setText("JUMLAH " + label.replace(/^[IVX]+\.\s*/, "").toUpperCase(), margin + 3, y + 5.3, 7.8, true);
      setText(fmt(total), pageWidth - margin - 2, y + 5.3, 8, true, "right");
      y += 12;
    };

    drawLedger("II. Laporan Penerimaan Kas", reportCash.filter(x => x.jenis_transaksi === "pemasukan"), reportIncome);
    drawLedger("III. Laporan Pengeluaran Kas", reportCash.filter(x => x.jenis_transaksi === "pengeluaran"), reportExpense);

    section("IV. Rekapitulasi Keuangan");
    summaryRow("Saldo awal", fmt(reportOpening));
    summaryRow("(+) Penerimaan kas", fmt(reportIncome));
    summaryRow("(-) Pengeluaran kas", fmt(reportExpense));
    summaryRow("Saldo akhir", fmt(reportClosing), true);
    y += 4;

    section("V. Catatan");
    const notes = REPORT_PDF_NOTES;
    notes.forEach((note, index) => {
      const lines = doc.splitTextToSize((index + 1) + ". " + note, contentWidth - 4);
      ensure(lines.length * 3.8 + 4);
      doc.setFont("helvetica", "normal"); doc.setFontSize(7.5); doc.setTextColor(muted[0], muted[1], muted[2]);
      doc.text(lines, margin + 2, y + 4);
      y += lines.length * 3.8 + 4;
    });

    // Blok pengesahan dijaga tetap utuh pada satu halaman.
    if (y + 49 > pageHeight - 22) addPage();
    y += 8;
    const place = settings?.nama_kelurahan || "Pabuaran";
    setText(place + ", " + printed, pageWidth - margin, y, 8, false, "right"); y += 8;
    setText("Mengetahui,", 58, y, 8, false, "center");
    setText("Bendahara,", 152, y, 8, false, "center"); y += 5;
    setText("Ketua RT " + rt, 58, y, 8, true, "center");
    setText("RT " + rt + " / RW " + rw, 152, y, 8, true, "center"); y += 23;
    doc.setDrawColor(ink[0], ink[1], ink[2]);
    doc.line(32, y, 84, y); doc.line(126, y, 178, y); y += 5;
    setText(officers.find(o => o.jabatan === "Ketua RT")?.nama_petugas || "____________________", 58, y, 8, false, "center");
    setText(officers.find(o => o.jabatan === "Bendahara")?.nama_petugas || "____________________", 152, y, 8, false, "center");

    // Footer dan nomor halaman otomatis untuk seluruh halaman.
    const pageCount = doc.getNumberOfPages();
    for (let page = 1; page <= pageCount; page++) {
      doc.setPage(page);
      doc.setDrawColor(line[0], line[1], line[2]);
      doc.line(margin, pageHeight - 15, pageWidth - margin, pageHeight - 15);
      doc.setFont("helvetica", "normal"); doc.setFontSize(7); doc.setTextColor(muted[0], muted[1], muted[2]);
      doc.text("Portal Digital RT " + rt + " / RW " + rw + " · Laporan Pertanggungjawaban Keuangan", margin, pageHeight - 9);
      doc.text("Halaman " + page + " dari " + pageCount, pageWidth - margin, pageHeight - 9, { align: "right" });
    }

    const filename = "Laporan-Keuangan-RT" + rt + "-RW" + rw + "-" + (reportMonth === "semua" ? "Semua-Periode" : reportMonth) + ".pdf";
    const blob = doc.output("blob");
    const file = new File([blob], filename, { type: "application/pdf" });
    try {
      if (typeof navigator !== "undefined" && navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: "Laporan Keuangan RT" });
        return;
      }
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url; link.download = filename;
    document.body.appendChild(link); link.click(); link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  const filteredCash=cash.filter(x=>{
    const category=categories.find(cat=>cat.id===x.kategori_id)?.nama_kategori||"";
    const query=cashSearch.trim().toLowerCase();
    const matchesSearch=!query||[category,x.keterangan,x.jenis_transaksi,x.metode_pembayaran].join(" ").toLowerCase().includes(query);
    const matchesType=cashTypeFilter==="semua"||x.jenis_transaksi===cashTypeFilter;
    const matchesCategory=cashCategoryFilter==="semua"||String(x.kategori_id)===cashCategoryFilter;
    return matchesSearch&&matchesType&&matchesCategory;
  });
  const paymentCategoryForBill=(bill:Bill|undefined)=>{const name=types.find(t=>t.id===periods.find(x=>x.id===bill?.periode_iuran_id)?.jenis_iuran_id)?.nama_iuran||"";return /kas rt|bulanan/i.test(name)?"kas":"kegiatan";};
  const openPaymentBills=bills.filter(b=>Number(b.nominal_tagihan)>(paidByBill[b.id]||0));
  const paymentStats={count:payments.length,income:payments.filter(p=>p.status_pembayaran==="tercatat").reduce((sum,p)=>sum+Number(p.nominal_bayar),0),paid:bills.filter(b=>Number(b.nominal_tagihan)>0&&(paidByBill[b.id]||0)>=Number(b.nominal_tagihan)).length};
  const filteredPayments=payments.filter(p=>{
    const bill=bills.find(b=>b.id===p.tagihan_iuran_id);
    const family=families.find(f=>f.id_kk===bill?.id_kk);
    const query=paymentSearch.trim().toLowerCase();
    const period=periods.find(x=>x.id===bill?.periode_iuran_id)?.nama_periode||"";
    const matchesSearch=!query||[family?.nama_kepala_keluarga,family?.kode_kk,period,p.nomor_bukti].join(" ").toLowerCase().includes(query);
    const matchesMethod=paymentMethodFilter==="semua"||p.metode_pembayaran===paymentMethodFilter;
    const matchesPeriod=paymentPeriodFilter==="semua"||String(bill?.periode_iuran_id)===paymentPeriodFilter;
    const matchesType=paymentTypeFilter==="semua"||paymentCategoryForBill(bill)===paymentTypeFilter;
    return matchesSearch&&matchesMethod&&matchesPeriod&&matchesType;
  });
  const filteredBills = selectedPeriodBills.filter(b=>{
    const paid=paidByBill[b.id]||0;
    const status=paid>=Number(b.nominal_tagihan)?"lunas":paid>0?"sebagian":"belum";
    const family=families.find(f=>f.id_kk===b.id_kk);
    const query=billSearch.trim().toLowerCase();
    const matchesSearch=!query||[family?.nama_kepala_keluarga,family?.kode_kk,(periods.find(p=>p.id===b.periode_iuran_id)?.nama_periode||"Periode")].join(" ").toLowerCase().includes(query);
    const matchesStatus=billStatusFilter==="semua"||status===billStatusFilter;
    return matchesSearch&&matchesStatus;
  });


  function startEditFamily(family:Family) {
    setEditingFamilyId(family.id);
    setFamilyForm({nama_kepala_keluarga:family.nama_kepala_keluarga,blok:family.blok||"",no_rumah:family.no_rumah||"",no_hp:family.no_hp||"",jenis_hunian:family.jenis_hunian,jumlah_anggota:String(family.jumlah_anggota),catatan:family.catatan||""});
    setShowFamilyForm(true);
  }
  async function deleteFamily(id:string,name:string) {
    if(!supabase||role!=="super_admin")return;
    const db=supabase;
    requestConfirmation({title:"Hapus Data Keluarga?",message:"Data keluarga atas nama "+name+" akan dihapus. Penghapusan tidak dapat dilakukan jika data sudah terkait tagihan atau transaksi.",confirmLabel:"Ya, Hapus Data",tone:"danger",onConfirm:async()=>{const {error}=await db.rpc("hapus_keluarga",{p_id:id});if(error){setNotice({type:"error",text:"Data tidak dapat dihapus: "+error.message});return;}setNotice({type:"success",text:"Data keluarga berhasil dihapus."});loadData();}});
  }
  async function addFamily(e: FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    const namaKepalaKeluarga = familyForm.nama_kepala_keluarga.trim();
    if (!namaKepalaKeluarga) {
      setNotice({type:"error",text:"Nama Kepala Keluarga wajib diisi."});
      return;
    }
    const nomorRumah = familyForm.no_rumah.trim();
    const houseNumberError = getFamilyHouseNumberError(nomorRumah);
    if (houseNumberError) {
      setNotice({type:"error",text:houseNumberError});
      return;
    }
    const payload = {
      nama_kepala_keluarga: namaKepalaKeluarga,
      blok: familyForm.blok.trim() || null,
      no_rumah: nomorRumah || null,
      no_hp: familyForm.no_hp.trim() || null,
      jenis_hunian: familyForm.jenis_hunian,
      jumlah_anggota: Number(familyForm.jumlah_anggota),
      catatan: familyForm.catatan.trim() || null
    };
    // Ambil data terbaru agar pemeriksaan tidak bergantung pada daftar keluarga yang mungkin belum tersinkron.
    const {data:latestFamilies,error:familyCheckError}=await supabase
      .from("keluarga")
      .select("id,nama_kepala_keluarga,blok,no_rumah");
    if (familyCheckError) {
      setNotice({type:"error",text:"Tidak dapat memeriksa kemungkinan data ganda. Silakan coba lagi: "+familyCheckError.message});
      return;
    }
    const possibleDuplicate = (latestFamilies || []).find(family =>
      family.id !== editingFamilyId && isLikelyDuplicateFamily(payload, family)
    );
    const saveFamily = async () => {
      if (!supabase) {
        setNotice({type:"error",text:"Koneksi database belum tersedia. Periksa konfigurasi dan koneksi, lalu coba kembali."});
        return;
      }
      const result = editingFamilyId
        ? await supabase.from("keluarga").update(payload).eq("id", editingFamilyId)
        : await supabase.from("keluarga").insert(payload);
      if (result.error) {
        setNotice({type:"error",text:"Data keluarga gagal disimpan: "+result.error.message});
        return;
      }
      setNotice({type:"success",text:editingFamilyId?"Data keluarga berhasil diperbarui.":"Data keluarga berhasil ditambahkan."});
      setShowFamilyForm(false);
      setEditingFamilyId(null);
      setFamilyForm({nama_kepala_keluarga:"",blok:"",no_rumah:"",no_hp:"",jenis_hunian:"tetap",jumlah_anggota:"1",catatan:""});
      loadData();
    };
    if (possibleDuplicate) {
      requestConfirmation({
        title:"Periksa Kemungkinan Data Keluarga Ganda",
        message:"Nama kepala keluarga, blok, dan nomor rumah cocok dengan data yang sudah terdaftar.",
        details:[
          "Data terdaftar: "+possibleDuplicate.nama_kepala_keluarga+" · Blok "+(possibleDuplicate.blok||"—")+" · Rumah "+(possibleDuplicate.no_rumah||"—"),
          "Periksa apakah ini keluarga yang sama sebelum menyimpan.",
          "Jika memang keluarga berbeda yang tinggal di alamat tersebut, Anda dapat melanjutkan."
        ],
        confirmLabel:"Tetap Simpan",
        tone:"warning",
        onConfirm:saveFamily
      });
      return;
    }
    await saveFamily();
  }
  const familyExcelHeaders = FAMILY_EXCEL_HEADERS;
  async function downloadFamilyTemplate() {
    const wb=new ExcelJS.Workbook();
    const ws=wb.addWorksheet("Data Keluarga");
    ws.addRow([...familyExcelHeaders]);
    ws.addRow(["Contoh Nama Kepala Keluarga","A","1","","tetap",4,"aktif",""]);
    ws.getRow(1).font={bold:true,color:{argb:"FFFFFFFF"}};
    ws.getRow(1).fill={type:"pattern",pattern:"solid",fgColor:{argb:"FF315A78"}};
    ws.columns=familyExcelHeaders.map((h,i)=>({header:h,key:h,width:[30,12,14,18,18,18,18,30][i]}));
    ws.views=[{state:"frozen",ySplit:1}];
    const guide=wb.addWorksheet("Petunjuk");
    guide.addRows([
      ["PETUNJUK IMPOR DATA KELUARGA"],
      ["Isi data pada sheet Data Keluarga. Hapus baris contoh sebelum impor."],
      ["Kolom wajib: nama_kepala_keluarga."],
      ["jenis_hunian: tetap atau kontrak. status_hunian: aktif atau tidak_aktif."],
      ["jumlah_anggota: angka minimal 1."],
      ["Kode KK dibuat otomatis oleh sistem setelah data disimpan."],
      ["Tidak perlu mengisi NIK atau Nomor KK."],
      ["Simpan sebagai .xlsx lalu unggah melalui menu Data Keluarga."]
    ]);
    guide.getColumn(1).width=100;
    guide.getColumn(1).font={size:11};
    guide.getRow(1).font={bold:true,size:14,color:{argb:"FF315A78"}};
    const buffer=await wb.xlsx.writeBuffer();
    const blob=new Blob([buffer as BlobPart],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"});
    const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="template-data-keluarga-rt-02-rw-03.xlsx";a.click();URL.revokeObjectURL(url);
  }
  async function previewFamilyExcel(file:File) {
    setImportFileName(file.name);setImportRows([]);setImportErrors([]);setImportDuplicateRows([]);
    const reject=(message:string)=>{setImportErrors([message]);};
    if(!file.name.toLowerCase().endsWith(".xlsx")){reject("Gunakan file Excel .xlsx.");return;}
    if(file.size===0){reject("File Excel kosong.");return;}
    if(file.size>5*1024*1024){reject("Ukuran file maksimal 5 MB.");return;}
    try {
      // Periksa tanda tangan ZIP sebelum menyerahkan file ke parser XLSX.
      const signature=new Uint8Array(await file.slice(0,4).arrayBuffer());
      if(signature.length!==4||signature[0]!==0x50||signature[1]!==0x4b||signature[2]!==0x03||signature[3]!==0x04){
        reject("Isi file bukan arsip XLSX yang valid. Unduh templat resmi Portal RT.");
        return;
      }
      const wb=new ExcelJS.Workbook();await wb.xlsx.load(await file.arrayBuffer());
      const ws=wb.getWorksheet("Data Keluarga")||wb.worksheets[0];
      if(!ws){reject("Sheet Data Keluarga tidak ditemukan.");return;}
      const headers=new Map<string,number>();
      let invalidHeader=false;
      ws.getRow(1).eachCell({includeEmpty:false},(cell,col)=>{
        const value=cell.value;
        if(col>FAMILY_EXCEL_HEADERS.length||typeof value!=="string"){invalidHeader=true;return;}
        const key=value.trim().toLowerCase();
        if(!FAMILY_EXCEL_HEADERS.includes(key as typeof FAMILY_EXCEL_HEADERS[number])||headers.has(key)){invalidHeader=true;return;}
        headers.set(key,col);
      });
      if(invalidHeader){reject("Header tidak sesuai templat resmi atau terdapat nama kolom ganda.");return;}
      if(!headers.has("nama_kepala_keluarga")){reject("Kolom nama_kepala_keluarga wajib tersedia. Unduh templat resmi jika perlu.");return;}
      const errors:string[]=[];const rows:ImportRow[]=[];const rowNumbers:number[]=[];
      let inspectedCells=0;
      let tooManyRows=false;
      let unsafeContent=false;
      const populatedRows:{number:number;row:ReturnType<typeof ws.getRow>}[]=[];
      ws.eachRow({includeEmpty:false},(row,rowNumber)=>{
        if(rowNumber===1||tooManyRows||unsafeContent)return;
        let hasData=false;
        row.eachCell({includeEmpty:false},(cell,col)=>{
          const value=cell.value;
          if(value===null||value===undefined||String(value).trim()==="")return;
          hasData=true;
          inspectedCells++;
          if(col>FAMILY_EXCEL_HEADERS.length||inspectedCells>4008||typeof value==="object"&&value!==null||typeof value==="string"&&value.length>500)unsafeContent=true;
        });
        if(hasData){
          populatedRows.push({number:rowNumber,row});
          if(populatedRows.length>500)tooManyRows=true;
        }
      });
      if(tooManyRows){reject("Maksimal 500 baris data keluarga. Baris kosong dan format Excel tidak dihitung.");return;}
      if(inspectedCells>4008){reject("Jumlah sel terisi melebihi batas aman. Maksimal 500 baris dengan 8 kolom.");return;}
      if(unsafeContent){reject("Ditemukan isi sel yang tidak didukung, terlalu panjang, atau berupa formula/tautan. Gunakan nilai teks atau angka biasa.");return;}
      for(const {number:n,row} of populatedRows){
        const val=(key:string)=>{const col=headers.get(key);return col?row.getCell(col).value:null;};
        const str=(v:any)=>v==null?"":String(v).trim();
        const name=str(val("nama_kepala_keluarga"));
        if(!name){let hasData=false;row.eachCell({includeEmpty:false},(cell:any)=>{if(cell.value!=null&&String(cell.value).trim()!=="")hasData=true;});if(hasData)errors.push("Baris "+n+": nama kepala keluarga wajib diisi.");continue;}
        const tenure=(str(val("jenis_hunian"))||"tetap").toLowerCase();
        const status=(str(val("status_hunian"))||"aktif").toLowerCase();
        const rawCount=val("jumlah_anggota");const count=rawCount==null||rawCount===""?1:Number(rawCount);
        if(!["tetap","kontrak"].includes(tenure))errors.push("Baris "+n+": jenis_hunian harus tetap atau kontrak.");
        if(!["aktif","tidak_aktif"].includes(status))errors.push("Baris "+n+": status_hunian harus aktif atau tidak_aktif.");
        if(!Number.isInteger(count)||count<1)errors.push("Baris "+n+": jumlah_anggota harus angka minimal 1.");
        const houseNumber = str(val("no_rumah"));
        const houseNumberError = getFamilyHouseNumberError(houseNumber);
        if(houseNumberError)errors.push("Baris "+n+": "+houseNumberError);
        rows.push({kode_kk:null,nama_kepala_keluarga:name,blok:str(val("blok"))||null,no_rumah:houseNumber||null,no_hp:str(val("no_hp"))||null,jenis_hunian:tenure==="kontrak"?"kontrak":"tetap",jumlah_anggota:Number.isInteger(count)&&count>0?count:1,status_hunian:status==="tidak_aktif"?"tidak_aktif":"aktif",catatan:str(val("catatan"))||null});
        rowNumbers.push(n);
      }
      if(rows.length>500)errors.push("Maksimal 500 keluarga per proses impor.");
      const acceptedRows: ImportRow[] = [];
      const duplicateMessages: string[] = [];
      rows.forEach((candidate, index) => {
        const existingFamily = families.find(family => isLikelyDuplicateFamily(candidate, family));
        const earlierRow = acceptedRows.find(previous => isLikelyDuplicateFamily(candidate, previous));
        if (existingFamily || earlierRow) {
          const excelRow = rowNumbers[index] ?? index + 2;
          const matchedLabel = existingFamily
            ? "sudah ada di portal"
            : "berulang di dalam file Excel";
          duplicateMessages.push(
            "Baris "+excelRow+": "+candidate.nama_kepala_keluarga+" · Blok "+(candidate.blok||"—")+" · Rumah "+(candidate.no_rumah||"—")+" ("+matchedLabel+"), dilewati."
          );
          return;
        }
        acceptedRows.push(candidate);
      });
      setImportRows(acceptedRows);
      setImportErrors(errors);
      setImportDuplicateRows(duplicateMessages);
      if(!acceptedRows.length&&!errors.length&&!duplicateMessages.length)setImportErrors(["Tidak ada baris data untuk diimpor."]);
    } catch(e:any){reject("File Excel tidak dapat dibaca: "+(e?.message||"format tidak valid"));}
  }
  async function importFamilyRows() {
    if(!supabase||role!=="super_admin"||!importRows.length||importErrors.length||importing)return;
    const db=supabase;
    requestConfirmation({title:"Impor Data Keluarga?",message:"Sistem akan menambahkan "+importRows.length+" data keluarga yang lolos pemeriksaan dari file "+(importFileName||"Excel")+" ke portal.",details:["Pastikan data dan format sudah diperiksa.","Seluruh baris yang lolos dikirim dalam satu permintaan simpan agar tidak terjadi impor bertahap yang meninggalkan sebagian data.","Kode KK dibuat otomatis oleh sistem."],confirmLabel:"Ya, Impor Data",tone:"primary",onConfirm:async()=>{
      setImporting(true);
      try {
        const {data:currentFamilies,error:familyCheckError}=await db.from("keluarga").select("nama_kepala_keluarga,blok,no_rumah");
        if(familyCheckError)throw new Error("Tidak dapat memeriksa data keluarga terbaru sebelum impor: "+familyCheckError.message);
        const rowsToImport: ImportRow[] = [];
        let newlyDetectedDuplicates = 0;
        for (const candidate of importRows) {
          const existsInDatabase = (currentFamilies||[]).some((family:any)=>isLikelyDuplicateFamily(candidate,family));
          const existsInBatch = rowsToImport.some(previous=>isLikelyDuplicateFamily(candidate,previous));
          if (existsInDatabase || existsInBatch) {
            newlyDetectedDuplicates++;
            continue;
          }
          rowsToImport.push(candidate);
        }
        if (!rowsToImport.length) {
          setNotice({type:"warning",text:"Tidak ada data baru untuk diimpor. "+newlyDetectedDuplicates+" baris terdeteksi sebagai kemungkinan duplikat dan dilewati."});
          await loadData();
          return;
        }
        const rows=rowsToImport.map(({kode_kk,...row})=>row);
        const {error}=await db.from("keluarga").insert(rows);
        if(error)throw new Error("Impor gagal. Permintaan penyimpanan tidak berhasil: "+error.message);
        setNotice({type:"success",text:rowsToImport.length+" data keluarga berhasil diimpor. "+(newlyDetectedDuplicates?newlyDetectedDuplicates+" baris duplikat dilewati. ":"")+"Kode KK dibuat otomatis oleh sistem."});
        setImportRows([]);setImportErrors([]);setImportDuplicateRows([]);setImportFileName("");
        await loadData();
      } catch(error:any) {
        setNotice({type:"error",text:error?.message||"Impor gagal. Silakan periksa koneksi dan coba kembali."});
      } finally {
        setImporting(false);
      }
    }});
  }

  function reviewPayment(e: FormEvent) {
    e.preventDefault();
    if(!selectedPaymentItems.length){setNotice({type:"error",text:"Pilih minimal satu tagihan."});return;}
    const invalid=selectedPaymentItems.find(item=>!Number.isFinite(item.amount)||item.amount<=0||item.amount>item.remaining);
    if(invalid){setNotice({type:"error",text:"Periksa nominal "+invalid.type+" · "+invalid.period+". Nominal harus lebih dari nol dan tidak melebihi sisa tagihan."});return;}
    if(!paymentForm.date){setNotice({type:"error",text:"Tanggal pembayaran wajib diisi."});return;}
    setPaymentConfirmOpen(true);
  }
  async function recordPayment() {
    if(!supabase||!selectedPaymentItems.length||paymentSaving)return;
    const invalid=selectedPaymentItems.find(item=>!Number.isFinite(item.amount)||item.amount<=0||item.amount>item.remaining);
    if(invalid){setPaymentConfirmOpen(false);setNotice({type:"error",text:"Nominal pembayaran tidak valid untuk "+invalid.period+"."});return;}
    setPaymentSaving(true);
    const items=selectedPaymentItems.map(item=>({tagihan_iuran_id:item.bill.id,nominal_bayar:item.amount}));
    const {data:batchId,error}=await supabase.rpc("catat_pembayaran_iuran_batch",{p_items:items,p_metode_pembayaran:paymentForm.method,p_catatan:paymentForm.note.trim()||null,p_tanggal_bayar:paymentForm.date});
    if(error){setPaymentSaving(false);setNotice({type:"error",text:error.message});return;}
    const {data:batch,error:batchError}=await supabase.from("pembayaran_iuran_batch").select("nomor_kwitansi,tanggal_bayar,total_nominal").eq("id",batchId).single();
    const receiptItems=selectedPaymentItems.map(item=>({name:item.type+" · "+item.period,amount:item.amount,billTotal:Number(item.bill.nominal_tagihan),remaining:item.after,status:item.after<=0?"LUNAS":"PEMBAYARAN SEBAGIAN"}));
    const remaining=receiptItems.reduce((n,item)=>n+item.remaining,0),allPaid=receiptItems.every(item=>item.remaining<=0);
    const firstBill=selectedPaymentBill!;
    setNotice({type:"success",text:"Pembayaran gabungan "+receiptItems.length+" tagihan berhasil dicatat dan disinkronkan ke Buku Kas."});
    setReceipt({batchId:Number(batchId),number:batch?.nomor_kwitansi||("KWT-"+batchId),date:batch?.tanggal_bayar||paymentForm.date,family:familyName(firstBill.id_kk),code:selectedPaymentFamily?.kode_kk||String(firstBill.id_kk),period:receiptItems.map(item=>item.name).join(", "),amount:Number(batch?.total_nominal||selectedPaymentAmount),method:paymentForm.method,status:"TERCATAT",billStatus:allPaid?"LUNAS":"PEMBAYARAN SEBAGIAN",remaining,billTotal:receiptItems.reduce((n,item)=>n+item.billTotal,0),items:receiptItems});
    setReceiptOpen(true);
    if(batchError)setNotice({type:"error",text:"Pembayaran tercatat, tetapi nomor kwitansi belum dapat dimuat: "+batchError.message});
    setPaymentForm({billId:"",amount:"",method:paymentForm.method,date:paymentForm.date,note:""});
    setSelectedPaymentBillIds([]);setPaymentAmounts({});
    setPaymentConfirmOpen(false);setPaymentSaving(false);
    await loadData();window.scrollTo({top:0,behavior:"smooth"});
  }
  function buildReceiptBlob():Promise<Blob|null> {
    return new Promise(resolve=>{
      if(!receipt){resolve(null);return;}
      const items=receipt.items?.length?receipt.items:[{name:receipt.period,amount:receipt.amount,billTotal:receipt.billTotal,remaining:receipt.remaining,status:receipt.billStatus}];
      const canvas=document.createElement("canvas");canvas.width=900;canvas.height=Math.max(1200,430+4*54+34+items.length*54+18+125+160);
      const ctx=canvas.getContext("2d");if(!ctx){resolve(null);return;}
      ctx.fillStyle="#f3f6f9";ctx.fillRect(0,0,900,canvas.height);
      ctx.fillStyle="#ffffff";ctx.fillRect(55,45,790,canvas.height-90);
      ctx.fillStyle="#2563c7";ctx.fillRect(55,45,790,210);
      ctx.fillStyle="#ffffff";ctx.font="bold 30px Arial";ctx.fillText("PORTAL DIGITAL RT 02 RW 03",95,110);
      ctx.font="20px Arial";ctx.fillText("BUKTI PEMBAYARAN IURAN",95,155);
      ctx.font="16px Arial";ctx.fillText("Kelurahan Pabuaran · Kecamatan Cibinong · Kabupaten Bogor",95,195);
      ctx.fillStyle="#18345d";ctx.font="bold 24px Arial";ctx.fillText("KWITANSI PEMBAYARAN",95,315);
      ctx.fillStyle="#64748b";ctx.font="18px Arial";ctx.fillText("Nomor: "+receipt.number,95,355);
      const paid=/^lunas$/i.test(receipt.billStatus.trim()),partial=/sebagian|parsial/i.test(receipt.billStatus);
      const stampText=paid?"LUNAS":partial?"PEMBAYARAN SEBAGIAN":"BELUM LUNAS";
      const stampColor=paid?"#16834c":partial?"#c77712":"#c83d3d";
      ctx.fillStyle=paid?"#eaf5ee":partial?"#fff4df":"#fff0ef";ctx.fillRect(630,285,150,54);
      ctx.fillStyle=stampColor;ctx.font="bold "+(partial?13:18)+"px Arial";ctx.fillText(stampText,638,320);
      ctx.strokeStyle="#e4eaf0";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(95,395);ctx.lineTo(805,395);ctx.stroke();
      const rows=[["▣","Tanggal",dateID(receipt.date)],["●","Nama Kepala Keluarga",receipt.family],["#","Kode KK",receipt.code],["▤","Metode Pembayaran",receipt.method.toUpperCase()]];
      let y=430;
      for(const [symbol,label,value] of rows){ctx.fillStyle="#eaf2ff";ctx.beginPath();ctx.arc(112,y-6,17,0,Math.PI*2);ctx.fill();ctx.fillStyle="#2166ce";ctx.font="bold 18px Arial";ctx.fillText(symbol,103,y);ctx.fillStyle="#8290a0";ctx.font="16px Arial";ctx.fillText(label,145,y);ctx.fillStyle="#29476d";ctx.font="bold 18px Arial";ctx.fillText(value,440,y);y+=54;}
      y+=8;ctx.fillStyle="#18345d";ctx.font="bold 18px Arial";ctx.fillText("RINCIAN TAGIHAN",95,y);y+=26;
      for(const item of items){ctx.fillStyle="#f6f9fd";ctx.fillRect(95,y-19,710,48);ctx.fillStyle="#29476d";ctx.font="bold 14px Arial";ctx.fillText(item.name.slice(0,54),110,y);ctx.textAlign="right";ctx.fillText(money(item.amount),785,y);ctx.textAlign="left";ctx.fillStyle="#718096";ctx.font="12px Arial";ctx.fillText(item.status,110,y+18);y+=54;}
      y+=18;ctx.fillStyle="#edf4ff";ctx.fillRect(90,y,720,125);ctx.strokeStyle="#dbeafe";ctx.lineWidth=2;ctx.strokeRect(90,y,720,125);
      ctx.fillStyle="#64748b";ctx.font="18px Arial";ctx.fillText("TOTAL DIBAYARKAN",120,y+50);
      ctx.fillStyle="#18345d";ctx.font="bold 38px Arial";ctx.fillText(money(receipt.amount),120,y+100);
      ctx.fillStyle="#8996a4";ctx.font="16px Arial";ctx.fillText("Terima kasih atas partisipasi dan kontribusi Anda.",95,y+165);
      ctx.fillText("Simpan bukti pembayaran ini sebagai arsip.",95,y+198);
      ctx.fillStyle="#2563c7";ctx.fillRect(55,canvas.height-80,790,35);
      canvas.toBlob(resolve,"image/png");
    });
  }
  async function downloadReceiptPNG() {
    if(!receipt)return;
    const blob=await buildReceiptBlob();if(!blob){setNotice({type:"error",text:"Gagal membuat gambar kwitansi."});return;}
    const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=receipt.number+".png";a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);
  }
  async function shareReceiptWhatsApp() {
    if(!receipt)return;
    const itemLines=(receipt.items||[]).map((item,index)=>(index+1)+". "+item.name+" — "+money(item.amount)+" ("+item.status+")");
    const msg=["BUKTI PEMBAYARAN IURAN RT 02 RW 03","Nomor: "+receipt.number,"Tanggal: "+dateID(receipt.date),"Kepala Keluarga: "+receipt.family,"Kode KK: "+receipt.code,"Rincian tagihan:",...(itemLines.length?itemLines:["1. "+receipt.period+" — "+money(receipt.amount)]),"Metode: "+receipt.method.toUpperCase(),"Total dibayarkan: "+money(receipt.amount),"Status kwitansi: TERCATAT","Sisa tagihan: "+money(receipt.remaining),"Terima kasih."].join("\n");
    const blob=await buildReceiptBlob();
    if(blob){
      const file=new File([blob],receipt.number+".png",{type:"image/png"});
      if(navigator.share&&navigator.canShare?.({files:[file]})){
        try{await navigator.share({files:[file],title:"Kwitansi "+receipt.number,text:msg});return;}
        catch(err){if((err as Error).name==="AbortError")return;}
      }
    }
    window.open("https://wa.me/?text="+encodeURIComponent(msg),"_blank","noopener,noreferrer");
    setNotice({type:"success",text:"WhatsApp dibuka dengan rincian pembayaran. Jika gambar tidak ikut terlampir, unduh PNG kwitansi lalu lampirkan di WhatsApp."});
  }
  function confirmCancelPayment(p:Payment,cleanReason="") {
    const batchId=(p as Payment & {batch_id?:number}).batch_id;
    const isBatch=Boolean(batchId);
    requestConfirmation({
      title:"Batalkan Pembayaran?",
      message:isBatch
        ?"Pembatalan akan menonaktifkan seluruh rincian dalam satu kwitansi gabungan dan mengoreksi transaksi terkait di Buku Kas."
        :"Pembayaran tunggal ini akan dibatalkan dan transaksi terkait di Buku Kas akan dikoreksi.",
      details:[
        "Kwitansi: "+(p.nomor_bukti||"—"),
        "Nominal: "+money(p.nominal_bayar),
        ...(isBatch?[ "Alasan: "+cleanReason ]:[])
      ],
      confirmLabel:"Ya, Batalkan Pembayaran",
      tone:"danger",
      onConfirm:async()=>{
        if(!supabase)return;
        const {error}=isBatch
          ?await supabase.rpc("batalkan_pembayaran_iuran_batch",{p_batch_id:batchId,p_alasan:cleanReason})
          :await supabase.rpc("batalkan_pembayaran_iuran",{p_pembayaran_id:p.id});
        if(error){setNotice({type:"error",text:"Pembatalan gagal: "+error.message});return;}
        setNotice({type:"success",text:isBatch
          ?"Pembayaran gabungan berhasil dibatalkan. Buku Kas dan sisa tagihan diperbarui."
          :"Pembayaran tunggal berhasil dibatalkan. Buku Kas dan sisa tagihan diperbarui."});
        await loadData();
      }
    });
  }

  function requestCancelPayment(p:Payment) {
    if(role!=="super_admin"){setNotice({type:"error",text:"Hanya Super Admin yang dapat membatalkan pembayaran."});return;}
    if(String(p.status_pembayaran||"").toLowerCase()!=="tercatat"){setNotice({type:"error",text:"Pembayaran ini sudah dibatalkan atau tidak aktif."});return;}
    const isBatch=Boolean((p as Payment & {batch_id?:number}).batch_id);
    if(isBatch){
      setCancelReasonPayment(p);
      setCancelReasonDraft("");
      return;
    }
    confirmCancelPayment(p);
  }

  function submitCancelReason() {
    if(!cancelReasonPayment)return;
    const reason=cancelReasonDraft.trim();
    if(reason.length<5){setNotice({type:"error",text:"Alasan pembatalan wajib diisi minimal 5 karakter."});return;}
    const payment=cancelReasonPayment;
    setCancelReasonPayment(null);
    setCancelReasonDraft("");
    confirmCancelPayment(payment,reason);
  }

  function openPaymentReceipt(p:Payment) {
    if(String(p.status_pembayaran||"").toLowerCase()!=="tercatat") {
      setNotice({type:"error",text:"Transaksi ini sudah dibatalkan dan tidak dapat dibuka sebagai kwitansi pembayaran sah."});
      return;
    }
    const bill=bills.find(x=>x.id===p.tagihan_iuran_id);if(!bill)return;
    const fam=families.find(x=>x.id_kk===bill.id_kk);
    const sameReceipt=p.nomor_bukti?payments.filter(x=>x.nomor_bukti===p.nomor_bukti&&String(x.status_pembayaran||"").toLowerCase()==="tercatat"):[p];
    const receiptItems=sameReceipt.map(row=>{
      const rowBill=bills.find(x=>x.id===row.tagihan_iuran_id);if(!rowBill)return null;
      const cumulative=payments.filter(x=>x.tagihan_iuran_id===rowBill.id&&String(x.status_pembayaran||"").toLowerCase()==="tercatat"&&(x.tanggal_bayar<row.tanggal_bayar||(x.tanggal_bayar===row.tanggal_bayar&&x.id<=row.id))).reduce((sum,x)=>sum+Number(x.nominal_bayar||0),0);
      const total=Number(rowBill.nominal_tagihan),period=periods.find(x=>x.id===rowBill.periode_iuran_id),type=types.find(x=>x.id===period?.jenis_iuran_id)?.nama_iuran||"Iuran";
      const remaining=Math.max(0,total-cumulative);
      return {name:type+" · "+(period?.nama_periode||"Periode"),amount:Number(row.nominal_bayar),billTotal:total,remaining,status:remaining<=0?"LUNAS":"PEMBAYARAN SEBAGIAN"};
    }).filter(Boolean) as NonNullable<Receipt["items"]>;
    if(!receiptItems.length) {
      setNotice({type:"error",text:"Tidak ada rincian pembayaran aktif pada kwitansi ini."});
      return;
    }
    const amount=receiptItems.reduce((sum,item)=>sum+item.amount,0),remaining=receiptItems.reduce((sum,item)=>sum+item.remaining,0),allPaid=receiptItems.every(item=>item.remaining<=0);
    setReceipt({batchId:Math.abs(p.id),number:p.nomor_bukti||("KWT-"+Math.abs(p.id)),date:p.tanggal_bayar,family:familyName(bill.id_kk),code:fam?.kode_kk||String(bill.id_kk),period:receiptItems.map(item=>item.name).join(", "),amount,method:p.metode_pembayaran,status:"TERCATAT",billStatus:allPaid?"LUNAS":"PEMBAYARAN SEBAGIAN",remaining,billTotal:receiptItems.reduce((sum,item)=>sum+item.billTotal,0),items:receiptItems});
    setReceiptOpen(true);
  }
  async function recordCash(e: FormEvent) {
    e.preventDefault(); if (!supabase) return;
    const cat = categories.find(x=>x.id===Number(cashForm.categoryId));
    if(!cat){setNotice({type:"error",text:"Kategori wajib dipilih."});return;}
    if(!Number.isFinite(Number(cashForm.amount))||Number(cashForm.amount)<=0){setNotice({type:"error",text:"Nominal wajib diisi dengan angka lebih dari 0."});return;}
    if(!cashForm.date){setNotice({type:"error",text:"Tanggal wajib diisi."});return;}
    if(!cashForm.note.trim()){setNotice({type:"error",text:"Keterangan wajib diisi."});return;}
    const db=supabase, amount=Number(cashForm.amount), date=cashForm.date, method=cashForm.method, note=cashForm.note.trim();
    requestConfirmation({title:"Konfirmasi Transaksi Kas",message:"Periksa kembali transaksi yang akan dicatat ke Buku Kas.",details:["Jenis: "+(cat.jenis_transaksi==="pemasukan"?"Pemasukan":"Pengeluaran"),"Kategori: "+cat.nama_kategori,"Nominal: "+money(amount),"Tanggal: "+date,"Metode: "+method,"Keterangan: "+note],confirmLabel:"Ya, Catat Transaksi",tone:"primary",onConfirm:async()=>{
      const {error}=await db.rpc("catat_transaksi_kas",{p_kategori_id:cat.id,p_jenis_transaksi:cat.jenis_transaksi,p_nominal:amount,p_tanggal:date,p_metode_pembayaran:method,p_keterangan:note||null});
      if(error)setNotice({type:"error",text:error.message});
      else{setNotice({type:"success",text:"Transaksi kas berhasil dicatat."});setCashForm({...cashForm,amount:"",note:""});setCashFormOpen(false);loadData();}
    }});
  }
  async function saveDuesType(e:FormEvent) {
    e.preventDefault();
    if(!supabase||role!=="super_admin"||duesTypeSaving)return;
    const nama_iuran=typeForm.nama_iuran.trim();
    const kode_iuran=buildDuesCode(nama_iuran);
    const kategori_kas_id=Number(typeForm.kategori_kas_id);
    if(!nama_iuran){setNotice({type:"error",text:"Nama jenis iuran wajib diisi."});return;}
    if(!kode_iuran){setNotice({type:"error",text:"Kode iuran tidak dapat dibuat dari nama tersebut."});return;}
    if(!["rutin","kegiatan","insidental"].includes(typeForm.kategori)){setNotice({type:"error",text:"Pilih tipe iuran yang valid."});return;}
    if(!["bulanan","tahunan","sekali"].includes(typeForm.frekuensi)){setNotice({type:"error",text:"Pilih frekuensi iuran yang valid."});return;}
    if(!Number.isInteger(kategori_kas_id)||!categories.some(x=>x.id===kategori_kas_id&&x.aktif&&x.jenis_transaksi==="pemasukan")){setNotice({type:"error",text:"Pilih kategori kas pemasukan yang masih aktif."});return;}
    if(types.some(x=>x.kode_iuran===kode_iuran&&x.id!==typeForm.editingId)){setNotice({type:"error",text:"Kode iuran sudah digunakan. Ubah nama jenis iuran agar kodenya berbeda."});return;}
    setDuesTypeSaving(true);
    const payload={nama_iuran,kode_iuran,kategori:typeForm.kategori,frekuensi:typeForm.frekuensi,kategori_kas_id,deskripsi:typeForm.deskripsi.trim()||null};
    const query=typeForm.editingId
      ? await supabase.from("jenis_iuran").update(payload).eq("id",typeForm.editingId)
      : await supabase.from("jenis_iuran").insert({...payload,aktif:true});
    setDuesTypeSaving(false);
    if(query.error){setNotice({type:"error",text:query.error.message});return;}
    setNotice({type:"success",text:typeForm.editingId?"Jenis iuran berhasil diperbarui.":"Jenis iuran berhasil ditambahkan."});
    setTypeForm({nama_iuran:"",kode_iuran:"",kategori:"insidental",frekuensi:"sekali",kategori_kas_id:"",deskripsi:"",editingId:null});
    await loadData();
  }
  async function toggleDuesType(id:number,aktif:boolean) {
    if(!supabase||role!=="super_admin")return;const db=supabase;
    const item=types.find(x=>x.id===id);
    requestConfirmation({title:aktif?"Nonaktifkan Jenis Tagihan?":"Aktifkan Jenis Tagihan?",message:"Jenis tagihan "+(item?.nama_iuran||"ini")+(aktif?" tidak akan tersedia untuk periode baru. Riwayat lama tetap dipertahankan.":" akan tersedia kembali untuk digunakan pada periode baru."),confirmLabel:aktif?"Ya, Nonaktifkan":"Ya, Aktifkan",tone:aktif?"warning":"primary",onConfirm:async()=>{const {error}=await db.from("jenis_iuran").update({aktif:!aktif}).eq("id",id);if(error){setNotice({type:"error",text:error.message});return;}setNotice({type:"success",text:aktif?"Jenis tagihan dinonaktifkan.":"Jenis tagihan diaktifkan kembali."});loadData();}});
  }
  async function deleteDuesType(id:number,nama:string) {
    if(!supabase||role!=="super_admin")return;
    const {data:used,error:checkError}=await supabase.from("periode_iuran").select("id").eq("jenis_iuran_id",id).limit(1);
    if(checkError){setNotice({type:"error",text:"Tidak dapat memeriksa riwayat penggunaan: "+checkError.message});return;}
    if(used&&used.length>0){setNotice({type:"error",text:"Jenis tagihan ‘"+nama+"’ sudah digunakan pada periode. Nonaktifkan saja agar riwayat tetap aman."});return;}
    const db=supabase;
    requestConfirmation({title:"Hapus Jenis Tagihan?",message:"Jenis tagihan ‘"+nama+"’ akan dihapus. Tindakan ini hanya tersedia jika belum pernah digunakan.",confirmLabel:"Ya, Hapus",tone:"danger",onConfirm:async()=>{const {error}=await db.from("jenis_iuran").delete().eq("id",id);if(error){setNotice({type:"error",text:error.message});return;}setNotice({type:"success",text:"Jenis tagihan berhasil dihapus."});loadData();}});
  }

  async function createPeriod(e:FormEvent) {
    e.preventDefault(); if (!supabase) return;
    const rows=periodFeeRows.map(row=>({...row,jenis_iuran_id:row.jenis_iuran_id.trim(),kode_periode:buildPeriodCode(row.jenis_iuran_id,periodForm.tanggal_mulai),nama_periode:row.nama_periode.trim(),nominal:Number(row.nominal)}));
    if(!periodForm.tanggal_mulai||!periodForm.tanggal_akhir||periodForm.tanggal_akhir<periodForm.tanggal_mulai){
      setNotice({type:"error",text:"Tanggal mulai dan tanggal akhir periode tidak valid."});return;
    }
    if(periodForm.tanggal_jatuh_tempo&&(periodForm.tanggal_jatuh_tempo<periodForm.tanggal_mulai||periodForm.tanggal_jatuh_tempo>periodForm.tanggal_akhir)){
      setNotice({type:"error",text:"Tanggal jatuh tempo harus berada dalam rentang tanggal periode."});return;
    }
    if(rows.length===0||rows.some(row=>!row.jenis_iuran_id||!row.kode_periode||!row.nama_periode||!Number.isFinite(row.nominal)||row.nominal<=0)){
      setNotice({type:"error",text:"Lengkapi jenis, kode, nama, dan nominal pada setiap jenis iuran."});return;
    }
    if(new Set(rows.map(row=>row.jenis_iuran_id)).size!==rows.length){
      setNotice({type:"error",text:"Jenis iuran yang sama tidak boleh ditambahkan dua kali dalam satu bulan."});return;
    }
    const periodKeys=rows.map(row=>row.jenis_iuran_id+"::"+row.kode_periode.toLowerCase());
    if(new Set(periodKeys).size!==rows.length){
      setNotice({type:"error",text:"Jenis iuran dan kode periode yang sama tidak boleh dimasukkan dua kali."});return;
    }
    if(periodForm.target_penerima==="kk_tertentu"&&selectedRecipients.length===0){
      setNotice({type:"error",text:"Pilih minimal satu KK penerima."});return;
    }
    const db=supabase;
    const generatedCodes=rows.map(row=>row.kode_periode);
    const {data:existingCodes,error:codeCheckError}=await db.from("periode_iuran").select("jenis_iuran_id,kode_periode").in("kode_periode",generatedCodes);
    if(codeCheckError){
      setNotice({type:"error",text:"Kode periode belum dapat diverifikasi: "+codeCheckError.message});return;
    }
    const duplicateCode=existingCodes?.find(item=>rows.some(row=>String(row.jenis_iuran_id)===String(item.jenis_iuran_id)&&row.kode_periode.toLowerCase()===String(item.kode_periode).toLowerCase()));
    if(duplicateCode){
      setNotice({type:"error",text:"Kode periode "+duplicateCode.kode_periode+" sudah digunakan untuk jenis iuran tersebut."});return;
    }
    const createdIds:number[]=[];
    for(const row of rows){
      const payload={
        jenis_iuran_id:Number(row.jenis_iuran_id),kode_periode:row.kode_periode,nama_periode:row.nama_periode,
        nominal:row.nominal,tanggal_mulai:periodForm.tanggal_mulai,tanggal_akhir:periodForm.tanggal_akhir,
        tanggal_jatuh_tempo:periodForm.tanggal_jatuh_tempo||null,target_penerima:periodForm.target_penerima
      };
      const {data,error}=await db.from("periode_iuran").insert(payload).select("id").single();
      if(error){
        let cleanupFailed=false;
        if(createdIds.length){
          const {error:recipientCleanupError}=await db.from("periode_iuran_penerima").delete().in("periode_iuran_id",createdIds);
          const {error:periodCleanupError}=await db.from("periode_iuran").delete().in("id",createdIds);
          cleanupFailed=Boolean(recipientCleanupError||periodCleanupError);
        }
        await loadData();
        setNotice({type:"error",text:createdIds.length?(cleanupFailed?"Penyimpanan berhenti pada "+createdIds.length+" jenis. Pembersihan draft tidak sepenuhnya berhasil; periksa daftar periode. ":"Penyimpanan dibatalkan karena salah satu jenis gagal; draft yang sempat dibuat sudah dibersihkan. ")+error.message:error.message});
        return;
      }
      createdIds.push(Number(data.id));
      if(periodForm.target_penerima==="kk_tertentu"){
        const {error:recipientError}=await db.from("periode_iuran_penerima").insert(selectedRecipients.map(id_kk=>({periode_iuran_id:data.id,id_kk})));
        if(recipientError){
          const {error:recipientCleanupError}=await db.from("periode_iuran_penerima").delete().in("periode_iuran_id",createdIds);
          const {error:periodCleanupError}=await db.from("periode_iuran").delete().in("id",createdIds);
          await loadData();
          const cleanupFailed=Boolean(recipientCleanupError||periodCleanupError);
          setNotice({type:"error",text:cleanupFailed?"Penerima gagal disimpan dan pembersihan draft tidak sepenuhnya berhasil. Periksa daftar periode sebelum mencoba lagi. "+recipientError.message:"Penerima gagal disimpan; draft yang dibuat dalam proses ini sudah dibersihkan. "+recipientError.message});
          return;
        }
      }
    }
    setNotice({type:"success",text:rows.length+" jenis iuran berhasil disimpan sebagai draft untuk periode "+dateID(periodForm.tanggal_mulai)+"."});
    setShowPeriodForm(false);setSelectedRecipients([]);
    setPeriodFeeRows([{jenis_iuran_id:"",kode_periode:"",nama_periode:"",nominal:""}]);
    setPeriodForm({...periodForm,kode_periode:"",nama_periode:"",nominal:""});
    await loadData();
  }
  async function saveException(e:FormEvent) {
    e.preventDefault(); if(!supabase) return;
    if(!exceptionForm.id_kk||!exceptionForm.berlaku_mulai){setNotice({type:"error",text:"Kepala Keluarga dan tanggal mulai wajib diisi."});return;}
    if(exceptionForm.jenis_perlakuan==="nominal_khusus"&&(!Number.isFinite(Number(exceptionForm.nominal_khusus))||Number(exceptionForm.nominal_khusus)<0)){setNotice({type:"error",text:"Nominal Khusus wajib diisi dengan angka 0 atau lebih."});return;}
    const {data:{user}}=await supabase.auth.getUser();
    if(!user){setNotice({type:"error",text:"Sesi pengguna tidak ditemukan. Silakan masuk kembali."});return;}
    const payload:any={id_kk:Number(exceptionForm.id_kk),jenis_perlakuan:exceptionForm.jenis_perlakuan,nominal_khusus:exceptionForm.jenis_perlakuan==="nominal_khusus"?Number(exceptionForm.nominal_khusus):null,alasan:exceptionForm.alasan||null,berlaku_mulai:exceptionForm.berlaku_mulai,berlaku_sampai:exceptionForm.berlaku_sampai||null,aktif:true,created_by:user.id};
    const {error}=await supabase.from("pengecualian_iuran_kk").insert(payload);
    if(error)setNotice({type:"error",text:error.message});
    else{setNotice({type:"success",text:"Pengecualian iuran berhasil disimpan."});setExceptionForm({...exceptionForm,id_kk:"",nominal_khusus:"",alasan:""});loadData();}
  }
  async function toggleException(id:number,aktif:boolean) {
    if(!supabase)return;const db=supabase;const exception=exceptions.find(x=>x.id===id);
    requestConfirmation({title:aktif?"Nonaktifkan Pengecualian Iuran?":"Aktifkan Pengecualian Iuran?",message:"Status pengecualian untuk "+(exception?familyName(exception.id_kk):"keluarga ini")+(aktif?" akan dinonaktifkan.":" akan diaktifkan kembali."),confirmLabel:aktif?"Ya, Nonaktifkan":"Ya, Aktifkan",tone:aktif?"warning":"primary",onConfirm:async()=>{const {data:{user}}=await db.auth.getUser();if(!user){setNotice({type:"error",text:"Sesi pengguna tidak ditemukan. Silakan masuk kembali."});return;}const {error}=await db.from("pengecualian_iuran_kk").update({aktif:!aktif,updated_by:user.id}).eq("id",id);if(error)setNotice({type:"error",text:error.message});else{setNotice({type:"success",text:"Status pengecualian diperbarui."});loadData();}}});
  }
  async function addCategory(e:FormEvent) {
    e.preventDefault();if(!supabase||role!=="super_admin")return;
    const kode=categoryForm.kode_kategori.trim().toUpperCase(),nama=categoryForm.nama_kategori.trim();
    if(!kode||!nama){setNotice({type:"error",text:"Kode dan Nama Kategori wajib diisi."});return;}
    const payload={kode_kategori:kode,nama_kategori:nama,jenis_transaksi:categoryForm.jenis_transaksi,aktif:true};
    const {error}=await supabase.from("kategori_kas").insert(payload);
    if(error)setNotice({type:"error",text:error.message});
    else{setNotice({type:"success",text:"Kategori kas berhasil ditambahkan."});setCategoryForm({kode_kategori:"",nama_kategori:"",jenis_transaksi:"pemasukan"});loadData();}
  }
  async function toggleCategory(id:number,aktif:boolean) {
    if(!supabase||role!=="super_admin")return;const db=supabase;const category=categories.find(x=>x.id===id);
    requestConfirmation({title:aktif?"Nonaktifkan Kategori Kas?":"Aktifkan Kategori Kas?",message:"Kategori "+(category?.nama_kategori||"ini")+(aktif?" tidak akan tersedia untuk transaksi baru. Riwayat transaksi tetap dipertahankan.":" akan tersedia kembali untuk transaksi baru."),confirmLabel:aktif?"Ya, Nonaktifkan":"Ya, Aktifkan",tone:aktif?"warning":"primary",onConfirm:async()=>{const {error}=await db.from("kategori_kas").update({aktif:!aktif}).eq("id",id);if(error)setNotice({type:"error",text:error.message});else{setNotice({type:"success",text:"Status kategori diperbarui."});loadData();}}});
  }
  async function updateCategory(id:number,payload:{kode_kategori:string;nama_kategori:string;jenis_transaksi:string}) {
    if(!supabase||role!=="super_admin")return;
    const {error}=await supabase.from("kategori_kas").update({kode_kategori:payload.kode_kategori.trim().toUpperCase(),nama_kategori:payload.nama_kategori.trim(),jenis_transaksi:payload.jenis_transaksi}).eq("id",id);
    if(error)setNotice({type:"error",text:error.message});else{setNotice({type:"success",text:"Kategori kas berhasil diperbarui."});loadData();}
  }
  function deleteCategory(id:number,nama:string) {
    if(!supabase||role!=="super_admin")return;const db=supabase;
    requestConfirmation({title:"Hapus Kategori Kas?",message:"Kategori "+nama+" akan dihapus. Hanya kategori yang belum digunakan transaksi yang dapat dihapus.",confirmLabel:"Ya, Hapus",tone:"danger",onConfirm:async()=>{const {error}=await db.from("kategori_kas").delete().eq("id",id);if(error)setNotice({type:"error",text:"Kategori tidak dapat dihapus karena mungkin sudah digunakan transaksi."});else{setNotice({type:"success",text:"Kategori kas berhasil dihapus."});loadData();}}});
  }

  async function saveSettings(e:FormEvent) {
    e.preventDefault(); if(!supabase||role!=="super_admin")return;
    const p_pengurus=[
      {jabatan:"Ketua RT",nama:officerForm.ketua},
      {jabatan:"Bendahara",nama:officerForm.bendahara},
      {jabatan:"Sekretaris",nama:officerForm.sekretaris}
    ];
    const db=supabase, settings={...settingsForm}, officers=[...p_pengurus];
    requestConfirmation({title:"Simpan Pengaturan RT?",message:"Identitas RT dan susunan pengurus akan diperbarui sesuai data yang ditampilkan.",details:["Periksa kembali nama dan informasi pengurus.","Perubahan akan tersimpan sebagai pengaturan portal."],confirmLabel:"Ya, Simpan Pengaturan",tone:"primary",onConfirm:async()=>{const {error}=await db.rpc("simpan_pengaturan_rt_dan_pengurus",{p_pengaturan:settings,p_pengurus:officers});if(error)setNotice({type:"error",text:error.message});else{setNotice({type:"success",text:"Identitas RT dan susunan pengurus berhasil diperbarui."});loadData();}}});
  }

  function downloadCSV(filename:string, rows:string[][]) {
    const csv=rows.map(row=>row.map(value=>'"'+String(value??"").replace(/"/g,'""')+'"').join(",")).join("\r\n");
    const blob=new Blob(["\uFEFF",csv],{type:"text/csv;charset=utf-8"});
    const url=URL.createObjectURL(blob);
    const a=document.createElement("a");a.href=url;a.download=filename;a.click();URL.revokeObjectURL(url);
  }
  function exportCashCSV() {
    downloadCSV("buku-kas-rt-02-rw-03.csv",[
      ["Tanggal","Kategori","Jenis","Keterangan","Nominal","Metode","Status"],
      ...cash.map(x=>[x.tanggal_transaksi,categories.find(c=>c.id===x.kategori_id)?.nama_kategori||"",x.jenis_transaksi,x.keterangan||"",String(x.nominal),x.metode_pembayaran||"",x.status_transaksi])
    ]);
  }
  function exportFamilyCSV() {
    downloadCSV("data-keluarga-rt-02-rw-03.csv",[
      ["Kode KK","Kepala Keluarga","Blok","Nomor Rumah","Nomor HP","Jenis Hunian","Jumlah Anggota","Status Hunian"],
      ...filteredFamilies.map(x=>[x.kode_kk||"",x.nama_kepala_keluarga,x.blok||"",x.no_rumah||"",x.no_hp||"",x.jenis_hunian,String(x.jumlah_anggota),x.status_hunian])
    ]);
  }
  async function closePeriod(id:number) {
    if(!supabase)return;const db=supabase;const period=periods.find(x=>x.id===id);
    requestConfirmation({title:"Tutup Periode Iuran?",message:"Periode "+(period?.nama_periode||"ini")+" akan ditutup. Setelah ditutup, periode tidak dapat diproses kembali.",details:["Pastikan seluruh data tagihan sudah benar.","Pembayaran yang masih diperbolehkan mengikuti aturan sistem."],confirmLabel:"Ya, Tutup Periode",tone:"warning",onConfirm:async()=>{const {error}=await db.rpc("tutup_periode_iuran",{p_periode_iuran_id:id});if(error)setNotice({type:"error",text:error.message});else{setNotice({type:"success",text:"Periode berhasil ditutup."});loadData();}}});
  }
  async function issuePeriod(id:number) {
    if(!supabase)return;const db=supabase;const period=periods.find(x=>x.id===id);const recipients=periodRecipients[id]||[];
    requestConfirmation({title:"Terbitkan Periode Iuran?",message:"Periode "+(period?.nama_periode||"ini")+" akan diterbitkan menjadi tagihan.",details:["Nominal: "+money(Number(period?.nominal||0)),"Penerima terpilih: "+recipients.length+" KK","Daftar penerima dan nominal akan dikunci setelah diterbitkan."],confirmLabel:"Ya, Terbitkan",tone:"primary",onConfirm:async()=>{const {error}=await db.rpc("buat_tagihan_iuran",{p_periode_iuran_id:id});if(error)setNotice({type:"error",text:error.message});else{setNotice({type:"success",text:"Tagihan berhasil diterbitkan."});loadData();}}});
  }

  if (!sessionReady || (signedIn && !initialDataReady)) return <main className="portal-loading-screen" aria-live="polite" aria-busy="true">
    <div className="portal-loading-brand">
      <div className="portal-loading-emblem"><span className="portal-loading-orbit"/><span className="portal-loading-house"><Home size={42} strokeWidth={1.8}/></span></div>
      <p className="portal-loading-eyebrow">PORTAL DIGITAL KEUANGAN</p>
      <h1>RT 02 / RW 03</h1>
      <p className="portal-loading-location">Pabuaran · Cibinong · Kabupaten Bogor</p>
      <div className="portal-loading-progress" aria-hidden="true"><span/></div>
      <p className="portal-loading-message">{!sessionReady ? "Memeriksa sesi masuk..." : "Menyiapkan portal dan menyinkronkan data..."}</p>
    </div>
  </main>;
  if (!signedIn) return <main className="login-shell">
    <div className="login-mobile-brand">
      <div className="brand-mark"><ShieldCheck size={27}/></div>
      <p className="eyebrow">PORTAL ADMINISTRASI WARGA</p>
      <h1>Portal Digital<br/><span>RT 02 / RW 03</span></h1>
      <p className="login-brand-location">Kel. Pabuaran Kec. Cibinong</p>
      <p className="muted">Kabupaten Bogor</p>
    </div>
    <div className="login-layout">
      <aside className="login-info-panel">
        <div className="login-info-brand"><div className="brand-mark login-info-mark"><ShieldCheck size={30}/></div><p className="eyebrow">PORTAL ADMINISTRASI WARGA</p>
          <h1>Portal Digital<br/><span>RT 02 RW 03</span></h1>
          <p className="login-brand-location">Kel. Pabuaran Kec. Cibinong</p>
          <p className="login-info-description">Portal Administrasi dan Keuangan Warga</p>
        </div>
        <div className="login-info-features">
          <div><UsersRound size={19}/> <span>Administrasi RT</span></div>
          <div><WalletCards size={19}/> <span>Pengelolaan Iuran</span></div>
          <div><FileText size={19}/> <span>Laporan Keuangan</span></div>
          <div><Home size={19}/> <span>Data Keluarga (KK)</span></div>
        </div>
        <p className="login-info-location">Kelurahan Pabuaran<br/>Kecamatan Cibinong<br/>Kabupaten Bogor</p>
      </aside>
      <section className="login-card">
        <div className="login-divider"/><h2>Masuk Pengurus</h2><p className="muted small">Gunakan akun yang telah dibuat oleh Super Admin.</p>
        <form onSubmit={signIn} className="login-form" onInvalidCapture={(event)=>{event.preventDefault();event.currentTarget.classList.add("validation-attempted");}} onChangeCapture={(event)=>{if(event.currentTarget.checkValidity())event.currentTarget.classList.remove("validation-attempted");}}><label className="required-label">Email pengurus</label><input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="nama@email.com" required/>
          <label className="required-label">Kata sandi</label><input type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Masukkan kata sandi" required/>
          {notice&&<p className="error-text">{notice.text}</p>}<button className="primary-button">Masuk ke Portal</button></form>
        <p className="login-foot">Akses terbatas untuk pengurus RT yang berwenang.</p>
      </section>
    </div>
    <footer className="login-copyright">© 2026 Pengurus RT 02 / RW 03 Pabuaran</footer>
  </main>;

  const familyName = (id:number) => families.find(x=>x.id_kk===id)?.nama_kepala_keluarga || "Keluarga";
  const periodName = (id:number) => periods.find(x=>x.id===id)?.nama_periode || "Periode";
  const cashPaymentInfo = (item:Cash) => {
    const linkedPayments=payments.filter(p=>item.pembayaran_iuran_id!=null?p.id===item.pembayaran_iuran_id:item.pembayaran_iuran_batch_id!=null&&p.batch_id===item.pembayaran_iuran_batch_id);
    const uniquePayments=Array.from(new Map(linkedPayments.map(p=>[p.tagihan_iuran_id,p])).values());
    const rows=uniquePayments.map(payment=>{
      const bill=bills.find(x=>x.id===payment.tagihan_iuran_id);
      const family=bill?families.find(x=>x.id_kk===bill.id_kk):undefined;
      const period=bill?periods.find(x=>x.id===bill.periode_iuran_id):undefined;
      const type=period?types.find(x=>x.id===period.jenis_iuran_id):undefined;
      return {payment,bill,family,period,type};
    }).filter((x): x is {payment:Payment;bill:Bill;family:Family;period:Period;type:any} => Boolean(x.bill&&x.family&&x.period&&x.type));
    const familyIds=Array.from(new Set(rows.map(x=>x.bill!.id_kk)));
    if(!rows.length||familyIds.length!==1) return null;
    const family=rows[0].family!;
    const details=rows.map(x=>({label:[x.type.nama_iuran,x.period.nama_periode].filter(Boolean).join(" · "),amount:Number(x.payment.nominal_bayar)||0,billAmount:Number(x.bill!.nominal_tagihan)||0}));
    const summary=details.length===1?details[0].label:details.length+" jenis iuran";
    return {family,details,summary,receipt:rows[0].payment.nomor_bukti||null};
  };
  const cashDisplayDescription = (item:Cash) => {
    const info=cashPaymentInfo(item);
    return info?info.family.nama_kepala_keluarga+" — "+info.summary:item.keterangan||categories.find(c=>c.id===item.kategori_id)?.nama_kategori||item.jenis_transaksi;
  };
  const renderTable = (headers:string[], rows:React.ReactNode) => <div className="table-wrap"><table><thead><tr>{headers.map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{rows}</tbody></table></div>;

  return <div className="app-shell" onInvalidCapture={(event)=>{event.preventDefault();const form=(event.target as HTMLElement).closest("form");form?.classList.add("validation-attempted");}} onChangeCapture={(event)=>{const form=(event.target as HTMLElement).closest("form") as HTMLFormElement|null;if(form&&form.checkValidity())form.classList.remove("validation-attempted");}}>
    {sidebarOpen&&<button className="scrim" aria-label="Tutup menu" onClick={()=>setSidebarOpen(false)}/>}
    <aside className={`sidebar ${sidebarOpen?"sidebar-open":""}`}>
      <div className="side-brand"><div className="brand-mark small-mark"><ShieldCheck size={21}/></div><div><strong>Portal RT 02</strong><span>RW 03 · Pabuaran</span></div><button className="icon-button mobile-close" onClick={()=>setSidebarOpen(false)}><X size={19}/></button></div>
      <p className="nav-caption">MENU UTAMA</p><nav>{nav.filter(([label])=>label!=="Pengecualian Iuran"||role==="super_admin").map(([label,Icon])=><button key={label} className={`nav-item ${active===label?"active":""}`} onClick={()=>{setActive(label);setSearch("");setSidebarOpen(false);}}><Icon size={18}/><span>{label}</span></button>)}</nav>
      <div className="sidebar-bottom"><div className="help-card"><CircleHelp size={18}/><div><b>Portal Pengurus</b><span>Administrasi dan keuangan RT.</span></div></div><button className="nav-item logout" onClick={requestSignOut}><LogOut size={18}/> Keluar</button></div>
    </aside>
    <main className="main-area">
      <header className="topbar">
        <div className="mobile-brand"><span className="mobile-brand-mark"><Home size={31}/></span><span className="mobile-brand-copy"><b>Portal Digital<br/>RT 02 / RW 03</b><small>Kel. Pabuaran Kec. Cibinong</small></span></div>
        <div className="topbar-left"><button className="icon-button menu-toggle" onClick={()=>setSidebarOpen(true)}><Menu size={21}/></button><div className="topbar-title"><h1>{active}</h1></div></div>
        <div className="topbar-right"><span className={`database-status ${loading?"is-loading":databaseConnected?"is-connected":"is-disconnected"}`} title={loading?"Sedang memuat data":databaseConnected?"Database terhubung":"Koneksi database bermasalah"}><i/><span>{loading?"Memuat":databaseConnected?"Terhubung":"Terputus"}</span></span><span className={`icon-button mobile-notification notice-bell-${notice?.type||"idle"}`} role="status" aria-label={notice?.type==="success"?"Pemberitahuan berhasil":notice?.type==="error"?"Pemberitahuan gagal":"Tidak ada pemberitahuan"}><Bell size={21}/></span><button className={`icon-button refresh-action ${loading?"is-loading":""}`} onClick={loadData} title={loading?"Sedang memuat data":"Muat ulang"} aria-label={loading?"Sedang memuat data":"Muat ulang data"} disabled={loading}><RefreshCw size={18}/></button><div className="account-menu-wrap"><button type="button" className={`user-chip ${accountMenuOpen?"is-open":""}`} onClick={()=>setAccountMenuOpen(value=>!value)} aria-label="Buka menu akun" aria-haspopup="menu" aria-expanded={accountMenuOpen}><div className="avatar">{role==="super_admin"?"SA":"AD"}</div><div><b>{accountName||"Pengurus"}</b><span>{role==="super_admin"?"Super Admin":"Admin / Petugas"}</span></div><ChevronDown size={15}/></button>{accountMenuOpen&&<div className="account-dropdown" role="menu"><div className="account-dropdown-heading"><div className="account-dropdown-avatar">{role==="super_admin"?"SA":"AD"}</div><div className="account-dropdown-identity"><b>{accountName||"Pengurus"}</b><span>{role==="super_admin"?"Super Admin":"Admin / Petugas"}</span></div></div><button type="button" role="menuitem" onClick={()=>{setActive("Profil Akun");setAccountMenuOpen(false);}}><UserRound size={16}/><span><b>Profil Akun</b><small>Kelola nama profil Anda</small></span><ChevronRight size={15}/></button><button type="button" role="menuitem" onClick={()=>{setActive("Peran & Akses");setAccountMenuOpen(false);}}><ShieldCheck size={16}/><span><b>Peran & Akses</b><small>Lihat kewenangan akun Anda</small></span><ChevronRight size={15}/></button><div className="account-dropdown-divider"/><button type="button" className="account-dropdown-logout" role="menuitem" onClick={()=>{setAccountMenuOpen(false);requestSignOut();}}><LogOut size={16}/><span><b>Keluar dari akun</b></span></button></div>}</div><button className="topbar-logout" onClick={requestSignOut} title="Keluar dari akun"><LogOut size={16}/><span>Keluar</span></button></div>
      </header>
      <div className="content">
        {notice&&<NoticeToast notice={notice} onDismiss={()=>setNotice(null)} /> }
        {cancelReasonPayment&&<div className="action-confirm-backdrop" role="presentation" onClick={()=>{setCancelReasonPayment(null);setCancelReasonDraft("");}}><section className="action-confirm-dialog cancel-reason-dialog" role="dialog" aria-modal="true" aria-labelledby="cancel-reason-title" onClick={e=>e.stopPropagation()}><span className="action-confirm-icon is-danger"><Ban size={28}/></span><h2 id="cancel-reason-title">Alasan Pembatalan</h2><p>Masukkan alasan pembatalan pembayaran gabungan ini. Alasan wajib diisi minimal 5 karakter.</p><label className="cancel-reason-label" htmlFor="cancel-reason-input">Alasan pembatalan</label><textarea id="cancel-reason-input" className="cancel-reason-input" value={cancelReasonDraft} onChange={e=>setCancelReasonDraft(e.target.value)} placeholder="Tuliskan alasan pembatalan..." rows={3} maxLength={500}/><small className="cancel-reason-counter">{cancelReasonDraft.trim().length}/500 karakter</small><div className="action-confirm-actions"><button type="button" className="action-confirm-cancel" onClick={()=>{setCancelReasonPayment(null);setCancelReasonDraft("");}}>Batal</button><button type="button" className="action-confirm-submit is-danger" disabled={cancelReasonDraft.trim().length<5} onClick={submitCancelReason}>Lanjutkan</button></div></section></div>}{confirmation&&<div className="action-confirm-backdrop" role="presentation" onClick={()=>setConfirmation(null)}><section className="action-confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="action-confirm-title" aria-describedby="action-confirm-message" onClick={e=>e.stopPropagation()}><span className={"action-confirm-icon "+(confirmation.tone==="danger"?"is-danger":confirmation.tone==="warning"?"is-warning":"is-primary")}>{confirmation.tone==="danger"?<Trash2 size={29}/>:confirmation.tone==="warning"?<TriangleAlert size={29}/>:<CircleHelp size={29}/>}</span><h2 id="action-confirm-title">{confirmation.title}</h2><p id="action-confirm-message">{confirmation.message}</p>{confirmation.details?.length? <ul>{confirmation.details.map((detail,i)=><li key={i}>{detail}</li>)}</ul>:null}<div className="action-confirm-actions"><button type="button" className="action-confirm-cancel" onClick={()=>setConfirmation(null)}>Batal</button><button type="button" className={"action-confirm-submit "+(confirmation.tone==="danger"?"is-danger":confirmation.tone==="warning"?"is-warning":"")} onClick={()=>{const action=confirmation.onConfirm;setConfirmation(null);void action();}}>{confirmation.confirmLabel}</button></div></section></div>}
        {active==="Lainnya"&&<section className="mobile-more-page">
          <PageHeading icon={Layers} title="Menu Lainnya" description="Akses pengelolaan dan informasi portal lainnya." />
          <section className="mobile-more-group">
            <h3><Wallet size={18}/>Pengelolaan Keuangan</h3>
            <div className="mobile-more-grid">
              <button type="button" className="mobile-more-item" onClick={()=>{setActive("Buku Kas");setSearch("");}}><span className="mobile-more-icon"><Wallet size={25}/></span><b>Buku Kas</b><small>Catatan pemasukan dan pengeluaran</small></button>
              <button type="button" className="mobile-more-item mobile-more-icon-income" onClick={()=>{setActive("Laporan");setSearch("");}}><span className="mobile-more-icon"><Activity size={25}/></span><b>Laporan</b><small>Ringkasan dan laporan keuangan</small></button>
              {role==="super_admin"&&<button type="button" className="mobile-more-item mobile-more-icon-purple" onClick={()=>{setActive("Pengecualian Iuran");setSearch("");}}><span className="mobile-more-icon"><ShieldCheck size={25}/></span><b>Pengecualian Iuran</b><small>Kelola pengecualian tagihan iuran</small></button>}
            </div>
          </section>
          <section className="mobile-more-group">
            <h3><Settings size={18}/>Pengaturan Sistem</h3>
            <div className="mobile-more-grid">
              <button type="button" className="mobile-more-item" onClick={()=>setActive("Pengaturan")}><span className="mobile-more-icon"><Settings size={25}/></span><b>Pengaturan</b><small>Pengaturan portal dan RT</small></button>
              {role==="super_admin"&&<button type="button" className="mobile-more-item mobile-more-icon-purple" onClick={()=>setActive("Pengaturan")}><span className="mobile-more-icon"><UsersRound size={25}/></span><b>Kelola Admin</b><small>Manajemen akun pengurus</small></button>}
              {role==="super_admin"&&<button type="button" className="mobile-more-item mobile-more-icon-gold" onClick={()=>{setActive("Kategori Kas");setSearch("");setSidebarOpen(false);}}><span className="mobile-more-icon"><Coins size={25}/></span><b>Kategori Kas</b><small>Kelola kategori pemasukan dan pengeluaran</small></button>}
            </div>
          </section>
          <section className="mobile-more-group">
            <h3><Megaphone size={18}/>Layanan &amp; Informasi</h3>
            <div className="mobile-more-grid">
              <button type="button" className="mobile-more-item mobile-more-icon-red" onClick={()=>setComingSoonMenu("Pengumuman")}><span className="mobile-more-icon"><MessageCircle size={25}/></span><b>Pengumuman</b><small>Info dan pengumuman resmi RT</small><em>Segera Hadir</em></button>
              <button type="button" className="mobile-more-item mobile-more-icon-purple" onClick={()=>setComingSoonMenu("Agenda & Rapat")}><span className="mobile-more-icon"><CalendarDays size={25}/></span><b>Agenda &amp; Rapat</b><small>Jadwal kegiatan dan rapat RT</small><em>Segera Hadir</em></button>
              <button type="button" className="mobile-more-item mobile-more-icon-blue" onClick={()=>setComingSoonMenu("Surat Resmi")}><span className="mobile-more-icon"><FileText size={25}/></span><b>Surat Resmi</b><small>Kelola surat dan dokumen RT</small><em>Segera Hadir</em></button>
            </div>
          </section>
          <button type="button" className="mobile-more-logout" onClick={requestSignOut}><LogOut size={17}/> Keluar dari akun</button>
          {comingSoonMenu&&<div className="mobile-more-modal-backdrop" role="presentation" onClick={()=>setComingSoonMenu(null)}><section className="mobile-more-modal" role="dialog" aria-modal="true" aria-labelledby="coming-soon-title" onClick={e=>e.stopPropagation()}><span className="mobile-more-modal-icon"><Clock3 size={25}/></span><h3 id="coming-soon-title">{comingSoonMenu}</h3><b>Masih dalam proses pengembangan</b><p>Fitur ini sedang kami persiapkan dan akan tersedia pada pembaruan portal berikutnya.</p><button type="button" onClick={()=>setComingSoonMenu(null)}>Mengerti</button></section></div>}
        </section>}
        {active==="Kategori Kas"&&role==="super_admin"&&<CategoryManagementPage categories={categories} categoryForm={categoryForm} setCategoryForm={setCategoryForm} onAddCategory={addCategory} onToggleCategory={toggleCategory} onUpdateCategory={updateCategory} onDeleteCategory={deleteCategory} renderTable={renderTable} />}
        {active==="Dashboard"&&<div className="welcome-row"><div><h2>Halo, {accountName} 👋</h2><p>Selamat datang di Portal Digital RT 02 RW 03.</p></div><div className="welcome-actions"><span className={`network-status ${isOnline?"is-online":"is-offline"}`} role="img" aria-label={isOnline?"Internet terhubung":"Tidak ada koneksi internet"} title={isOnline?"Internet terhubung":"Tidak ada koneksi internet"}>{isOnline?<Cloud size={18} strokeWidth={2.1}/>:<CloudOff size={18} strokeWidth={2.1}/>}</span><button type="button" className={`dashboard-refresh-action ${loading?"is-loading":""}`} onClick={loadData} title={loading?"Sedang memuat data":"Muat ulang data"} aria-label={loading?"Sedang memuat data":"Muat ulang data"} disabled={loading}><RefreshCw size={18}/></button></div></div>}

        {active==="Dashboard"&&<>
          <div className="finance-mobile-dashboard">
            <section className={`finance-balance-card ${loading?"is-syncing":databaseConnected?"is-synced":"is-offline"}`}><div className="finance-balance-top"><span>Total saldo kas</span><span className="finance-live-pill" role="status" aria-live="polite"><i aria-hidden="true"/>{loading?"Menyinkronkan":databaseConnected?"Tersinkron":"Tidak tersinkron"}</span></div><strong>{money(balance)}</strong><small>Saldo awal + pemasukan − pengeluaran</small><div className="finance-wallet-ornament" aria-hidden="true"><WalletCards/></div></section>
            <section className="finance-mini-stats"><article className="mobile-income-stat"><span className="mobile-stat-label"><TransactionTypeIcon type="pemasukan" size="xs"/>Pemasukan</span><b>{money(totalIncome)}</b></article><article className="mobile-expense-stat"><span className="mobile-stat-label"><TransactionTypeIcon type="pengeluaran" size="xs"/>Pengeluaran</span><b>{money(totalExpense)}</b></article></section>
            <section className="panel finance-chart-panel"><div className="finance-section-head"><div><h3>Tren keuangan</h3><p>Pemasukan dan pengeluaran per bulan</p></div><span className="finance-chart-tag">6 bulan</span></div>
              {financeMonths.length===0?<div className="empty-state"><Activity size={24}/><b>Belum ada data tren</b><span>Grafik akan terbentuk setelah transaksi kas tercatat.</span></div>:<><div className="finance-legend"><span><i className="legend-income"/>Pemasukan</span><span><i className="legend-expense"/>Pengeluaran</span></div><div className="finance-chart-scroll"><svg viewBox="0 0 330 138" role="img" aria-label="Grafik tren pemasukan dan pengeluaran enam bulan"><defs><linearGradient id="incomeFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#3b82f6" stopOpacity=".2"/><stop offset="100%" stopColor="#3b82f6" stopOpacity="0"/></linearGradient></defs>{[24,52,80,108].map(y=><line key={y} x1="8" x2="322" y1={y} y2={y} stroke="#edf2f8" strokeDasharray="3 4"/>)}<polygon points={financeMonths.map((m,i)=>`${12+i*61},${108-(m.income/maxTrend)*78}`).join(" ")+ " 317,108 12,108"} fill="url(#incomeFill)"/><polyline points={financeMonths.map((m,i)=>`${12+i*61},${108-(m.income/maxTrend)*78}`).join(" ")} fill="none" stroke="#3478e5" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/><polyline points={financeMonths.map((m,i)=>`${12+i*61},${108-(m.expense/maxTrend)*78}`).join(" ")} fill="none" stroke="#91a9c7" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>{financeMonths.length>0&&<><circle cx={12+(financeMonths.length-1)*61} cy={108-(financeMonths[financeMonths.length-1].income/maxTrend)*78} r="3.5" fill="#3478e5" stroke="#fff" strokeWidth="1.8"/><circle cx={12+(financeMonths.length-1)*61} cy={108-(financeMonths[financeMonths.length-1].expense/maxTrend)*78} r="3.5" fill="#91a9c7" stroke="#fff" strokeWidth="1.8"/></>}{financeMonths.map((m,i)=><text key={m.key} x={12+i*61} y="130" textAnchor="middle" fontSize="9" fill="#8a9aaf">{m.label}</text>)}</svg></div><div className="finance-chart-foot"><span>Total pemasukan <b>{money(financeMonths.reduce((n,x)=>n+x.income,0))}</b></span><span>Total pengeluaran <b>{money(financeMonths.reduce((n,x)=>n+x.expense,0))}</b></span></div></>}
            </section>
            <section className="finance-donut-grid"><article className="panel finance-donut-panel"><div className="finance-section-head"><div><h3>Kategori pemasukan</h3><p>Berdasarkan buku kas</p></div></div><div className="finance-donut-wrap"><div className="finance-donut" style={donutStyle(incomeByCategory)}><div><b>{money(totalIncome)}</b><small>Total</small></div></div></div><div className="finance-category-list">{incomeByCategory.length?incomeByCategory.slice(0,4).map((x,i)=><div key={x.name}><i style={{background:["#2563eb","#16a982","#f4bd45","#35a9e8"][i%4]}}/><span>{x.name} · {totalIncome?Math.round(x.value/totalIncome*100):0}%</span><b>{money(x.value)}</b></div>):<small>Belum ada pemasukan tercatat.</small>}</div></article>
              <article className="panel finance-donut-panel"><div className="finance-section-head"><div><h3>Kategori pengeluaran</h3><p>Berdasarkan buku kas</p></div></div><div className="finance-donut-wrap"><div className="finance-donut expense-donut" style={donutStyle(expenseByCategory)}><div><b>{money(totalExpense)}</b><small>Total</small></div></div></div><div className="finance-category-list">{expenseByCategory.length?expenseByCategory.slice(0,4).map((x,i)=><div key={x.name}><i style={{background:["#315fe8","#16a982","#f4bd45","#35a9e8"][i%4]}}/><span>{x.name} · {totalExpense?Math.round(x.value/totalExpense*100):0}%</span><b>{money(x.value)}</b></div>):<small>Belum ada pengeluaran tercatat.</small>}</div></article></section>
            <section className="panel finance-activity"><div className="finance-section-head"><div><h3>Aktivitas terbaru</h3><p>Transaksi kas terakhir</p></div><button className="text-button" onClick={()=>setActive("Buku Kas")}>Lihat semua</button></div>{cash.slice(0,4).map(x=><div className="finance-activity-row" key={x.id}><TransactionTypeIcon type={x.jenis_transaksi==="pengeluaran"?"pengeluaran":"pemasukan"} size="sm"/><div><b>{cashDisplayDescription(x)}</b><small>{dateID(x.tanggal_transaksi)}</small></div><strong className={x.jenis_transaksi==="pengeluaran"?"finance-expense":"finance-income"}>{x.jenis_transaksi==="pengeluaran"?"−":"+"}{money(x.nominal)}</strong></div>)}{cash.length===0&&<p className="muted small">Belum ada transaksi.</p>}</section>
            <section className="finance-shortcuts"><button onClick={()=>setActive("Data Keluarga")}><Users size={22}/><span>Data keluarga</span></button><button onClick={()=>setActive("Pembayaran")}><ReceiptText size={22}/><span>Pembayaran</span></button><button onClick={()=>setActive("Buku Kas")}><BookOpen size={22}/><span>Buku kas</span></button><button onClick={()=>setActive("Laporan")}><Activity size={22}/><span>Laporan</span></button></section>
          </div>
          <div className="finance-desktop-dashboard"><section className="stats-grid">
          <article className="stat-card"><div className="stat-top"><span>Total Saldo Kas</span><span className="stat-icon"><Wallet size={18}/></span></div><strong>{money(balance)}</strong><small>Saldo awal + pemasukan − pengeluaran</small></article>
          <article className="stat-card"><div className="stat-top"><span>Total Pemasukan</span><TransactionTypeIcon type="pemasukan" size="md"/></div><strong>{money(totalIncome)}</strong><small>Transaksi tercatat</small></article>
          <article className="stat-card"><div className="stat-top"><span>Total Pengeluaran</span><TransactionTypeIcon type="pengeluaran" size="md"/></div><strong>{money(totalExpense)}</strong><small>Transaksi tercatat</small></article>
          <article className="stat-card"><div className="stat-top"><span>Data Keluarga</span><span className="stat-icon"><Users size={18}/></span></div><strong>{families.length}</strong><small>KK terdaftar</small></article></section>
          <section className="desktop-finance-analytics">
            <article className="panel desktop-trend-panel"><div className="panel-heading"><div><h3>Tren Keuangan</h3><p>Pemasukan dan pengeluaran per bulan</p></div><span className="finance-chart-tag">6 bulan</span></div>
              {financeMonths.length===0?<div className="empty-state"><Activity size={24}/><b>Belum ada data tren</b><span>Grafik akan terbentuk setelah transaksi kas tercatat.</span></div>:<><div className="finance-legend"><span><i className="legend-income"/>Pemasukan</span><span><i className="legend-expense"/>Pengeluaran</span></div><div className="desktop-trend-svg desktop-bar-chart"><svg viewBox="0 0 640 210" role="img" aria-label="Grafik batang perbandingan pemasukan dan pengeluaran enam bulan"><g>{[28,61,94,127,160].map(y=><line key={y} x1="22" x2="618" y1={y} y2={y} stroke="#eaf0f7" strokeDasharray="4 6"/>)}</g>{financeMonths.map((m,i)=>{const center=58+i*104;const incomeHeight=(m.income/maxTrend)*118;const expenseHeight=(m.expense/maxTrend)*118;return <g key={m.key}><rect x={center-25} y={160-incomeHeight} width="22" height={incomeHeight} rx="5" fill="#3478e5"><title>{m.label} · Pemasukan: {money(m.income)}</title></rect><rect x={center+3} y={160-expenseHeight} width="22" height={expenseHeight} rx="5" fill="#91a9c7"><title>{m.label} · Pengeluaran: {money(m.expense)}</title></rect><text x={center+1} y="188" textAnchor="middle" fontSize="11" fontWeight="600" fill="#8292a8">{m.label}</text></g>})}<line x1="22" x2="618" y1="160" y2="160" stroke="#dce5f0"/></svg></div></>}
            </article>
            <div className="desktop-category-panels">
              {([[ "Pemasukan per Kategori", incomeByCategory, "income" ],[ "Pengeluaran per Kategori", expenseByCategory, "expense" ]] as const).map(([title,items,kind])=>{const palette=kind==="income"?["#2563eb","#4f8df7","#7cb4ff","#9bc8ff","#b8d5ff"]:["#d95b54","#e77b70","#f09b8e","#f4b8ad","#f8d2ca"];const total=items.reduce((sum,x)=>sum+x.value,0);const circumference=2*Math.PI*43;let offset=0;return <article className="panel" key={kind}><div className="panel-heading"><div><h3>{title}</h3><p>Komposisi berdasarkan kategori</p></div></div>{items.length?<div className="desktop-donut-layout"><div className="desktop-donut-chart"><svg viewBox="0 0 112 112" role="img" aria-label={title}><circle cx="56" cy="56" r="43" fill="none" stroke="#edf2f8" strokeWidth="13"/>{items.slice(0,5).map((x,i)=>{const amount=total>0?x.value/total*circumference:0;const node=<circle key={x.name} cx="56" cy="56" r="43" fill="none" stroke={palette[i%palette.length]} strokeWidth="13" strokeDasharray={amount+" "+(circumference-amount)} strokeDashoffset={-offset} transform="rotate(-90 56 56)" strokeLinecap="butt"><title>{x.name}: {money(x.value)}</title></circle>;offset+=amount;return node;})}<text x="56" y="52" textAnchor="middle" className="desktop-donut-total-label">TOTAL</text><text x="56" y="65" textAnchor="middle" className="desktop-donut-total-value">{money(total)}</text></svg></div><div className="desktop-donut-legend">{items.slice(0,5).map((x,i)=><div key={x.name}><span className="desktop-category-dot" style={{background:palette[i%palette.length]}}/><span>{x.name}</span><b>{money(x.value)}</b></div>)}</div></div>:<div className="desktop-donut-empty">Belum ada {kind==="income"?"pemasukan":"pengeluaran"} tercatat.</div>}</article>})}
            </div>
          </section>
          <section className="lower-grid"><article className="panel"><div className="panel-heading"><div><h3>Aktivitas Keuangan</h3><p>Transaksi terakhir</p></div><button className="text-button" onClick={()=>setActive("Buku Kas")}>Buka Buku Kas <ChevronRight size={13}/></button></div>
            {cash.slice(0,6).length===0?<div className="empty-state"><Activity size={25}/><b>Belum ada transaksi</b><span>Transaksi kas akan tampil di sini.</span></div>:<div className="desktop-activity-list">{cash.slice(0,6).map(x=>{const isIncome=x.jenis_transaksi==="pemasukan";return <div className="desktop-activity-item" key={x.id}><TransactionTypeIcon type={isIncome?"pemasukan":"pengeluaran"} size="sm"/><div className="desktop-activity-description"><b>{cashDisplayDescription(x)}</b><span>{dateID(x.tanggal_transaksi)} <i>·</i> {isIncome?"Pemasukan":"Pengeluaran"}</span></div><strong className={isIncome?"amount-income":"amount-expense"}>{isIncome?"+":"−"}{money(x.nominal)}</strong></div>})}</div>}</article>
            <article className="panel"><div className="panel-heading"><div><h3>Akses Cepat</h3><p>Operasional pengurus</p></div></div><div className="quick-links">{[["Data Keluarga","Data Keluarga"],["Pembayaran","Pembayaran"],["Buat Tagihan","Iuran & Tagihan"],["Lihat Laporan","Laporan"]].map(([label,target])=><button key={label} onClick={()=>setActive(target)}><span>{label}</span><span>↗</span></button>)}</div></article></section></div></>}

        {active==="Data Keluarga"&&<section className="panel"><div className="panel-heading family-page-heading"><div className="family-heading-copy"><div className="family-heading-icon"><UsersRound size={25}/></div><div><h3>Data Keluarga</h3><p>Kelola data keluarga RT</p></div></div><div className="toolbar family-toolbar"><div className="family-search-row"><div className="search-box"><Search size={17}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Cari nama kepala keluarga..."/></div><button type="button" className={`family-filter-toggle ${familyAdvancedOpen?"active":""}`} aria-label="Filter lanjutan" aria-expanded={familyAdvancedOpen} onClick={()=>setFamilyAdvancedOpen(v=>!v)}><Filter size={18}/></button></div><div className="family-filter-tabs"><button type="button" className={familyFilter==="semua"?"active":""} onClick={()=>setFamilyFilter("semua")}><LayoutDashboard size={14}/> Semua</button><button type="button" className={familyFilter==="aktif"?"active":""} onClick={()=>setFamilyFilter("aktif")}><CheckCircle2 size={14}/> Aktif</button>{role==="super_admin"&&<button type="button" className={familyFilter==="pengecualian"?"active":""} onClick={()=>setFamilyFilter("pengecualian")}><UsersRound size={14}/> Pengecualian</button>}</div>{familyAdvancedOpen&&<div className="family-advanced-filter"><label>Jenis hunian<select value={familyHousingFilter} onChange={e=>setFamilyHousingFilter(e.target.value)}><option value="semua">Semua jenis hunian</option><option value="tetap">Tetap</option><option value="kontrak">Kontrak</option></select></label></div>}{role==="super_admin"&&<div className="family-admin-tools"><button className="secondary-button" onClick={downloadFamilyTemplate}><FileText size={16}/> Template</button><label className="secondary-button upload-button"><ArrowUp size={16}/> Impor<input type="file" accept=".xlsx" hidden onChange={e=>{const file=e.target.files?.[0];if(file)previewFamilyExcel(file);e.currentTarget.value="";}}/></label><button className="secondary-button" onClick={exportFamilyCSV}><Download size={16}/> Ekspor</button></div>}{role==="super_admin"&&<button className="primary-small family-add-button" onClick={()=>{setEditingFamilyId(null);setFamilyForm({nama_kepala_keluarga:"",blok:"",no_rumah:"",no_hp:"",jenis_hunian:"tetap",jumlah_anggota:"1",catatan:""});setShowFamilyForm(!showFamilyForm);}}><Plus size={18}/> Tambah Keluarga</button>}</div></div>         {role==="super_admin"&&importFileName&&<section className="import-preview"><div className="panel-heading"><div><h3>Pratinjau Impor Excel</h3><p>{importFileName} · {importRows.length} data lolos pemeriksaan</p></div><button type="button" className="text-button" onClick={()=>{setImportRows([]);setImportErrors([]);setImportDuplicateRows([]);setImportFileName("");}}>Tutup</button></div>{importErrors.length>0&&<ul className="import-errors">{importErrors.map((x,i)=><li key={i}>{x}</li>)}</ul>}{importDuplicateRows.length>0&&<div className="import-errors"><b>{importDuplicateRows.length} baris diduga duplikat dan akan dilewati:</b><ul>{importDuplicateRows.map((x,i)=><li key={i}>{x}</li>)}</ul></div>}{importRows.length>0&&<><div className="import-summary">{importRows.length} keluarga siap diimpor. {importDuplicateRows.length>0?importDuplicateRows.length+" baris duplikat dilewati. ":""}Data lama tidak akan ditimpa.</div>{renderTable(["Kode KK","Kepala Keluarga","Blok","Rumah","Anggota","Status"],importRows.slice(0,8).map((x,i)=><tr key={i}><td>{x.kode_kk||"—"}</td><td>{x.nama_kepala_keluarga}</td><td>{x.blok||"—"}</td><td>{x.no_rumah||"—"}</td><td>{x.jumlah_anggota}</td><td>{x.status_hunian}</td></tr>))}{importRows.length>8&&<p className="muted small">Menampilkan 8 baris pertama dari {importRows.length} data.</p>}<button type="button" className="primary-small" disabled={importing||importErrors.length>0} onClick={importFamilyRows}>{importing?"Mengimpor…":"Impor "+importRows.length+" Keluarga"}</button></>}</section>}
          {showFamilyForm&&<form className="data-form family-form" onSubmit={addFamily} aria-label={editingFamilyId?"Edit data keluarga":"Tambah data keluarga"}><div className="family-form-heading wide" style={{display:"flex",flexDirection:"row",alignItems:"center",justifyContent:"flex-start",textAlign:"left",gap:12,width:"100%",margin:"0 0 8px"}}><span className="family-form-title-icon" style={{width:44,height:44,minWidth:44,flex:"0 0 44px",alignSelf:"center",display:"grid",placeItems:"center"}}><UsersRound size={22}/></span><div className="family-form-title-copy" style={{display:"flex",flexDirection:"column",alignItems:"flex-start",justifyContent:"center",minWidth:0,gap:4,textAlign:"left"}}><h3 style={{margin:0,width:"100%",textAlign:"left"}}>{editingFamilyId?"Edit Data Keluarga":"Tambah Data Keluarga"}</h3><p style={{margin:0,width:"100%",textAlign:"left"}}>{editingFamilyId?"Perbarui informasi keluarga.":"Masukkan informasi keluarga."}</p></div></div><label className="wide"><span className="family-field-label">Nama Kepala Keluarga <i className="required-indicator">*</i></span><span className="family-field-control"><UserRound size={18}/><input required autoComplete="name" value={familyForm.nama_kepala_keluarga} onChange={e=>setFamilyForm({...familyForm,nama_kepala_keluarga:e.target.value})}/></span></label><label><span className="family-field-label">Blok</span><span className="family-field-control"><Building2 size={18}/><input value={familyForm.blok} onChange={e=>setFamilyForm({...familyForm,blok:e.target.value})}/></span></label><label><span className="family-field-label">No. Rumah</span><span className="family-field-control"><Home size={18}/><input type="text" inputMode="numeric" pattern="[1-9][0-9]*" value={familyForm.no_rumah} onChange={e=>setFamilyForm({...familyForm,no_rumah:e.target.value.replace(/[^0-9]/g,"")})} aria-describedby="family-house-number-help"/></span><small id="family-house-number-help" className="muted family-house-number-help">Angka tanpa nol di depan, contoh 5 atau 10.</small></label><label className="wide"><span className="family-field-label">Nomor HP</span><span className="family-field-control"><Phone size={18}/><input type="tel" inputMode="tel" autoComplete="tel" value={familyForm.no_hp} onChange={e=>setFamilyForm({...familyForm,no_hp:e.target.value})}/></span></label><label><span className="family-field-label">Jenis Hunian</span><span className="family-field-control"><Home size={18}/><select value={familyForm.jenis_hunian} onChange={e=>setFamilyForm({...familyForm,jenis_hunian:e.target.value})}><option value="tetap">Tetap</option><option value="kontrak">Kontrak</option></select></span></label><label><span className="family-field-label">Jumlah Anggota</span><span className="family-field-control"><UsersRound size={18}/><input type="number" inputMode="numeric" min="1" step="1" value={familyForm.jumlah_anggota} onChange={e=>setFamilyForm({...familyForm,jumlah_anggota:e.target.value})}/></span></label><label className="wide"><span className="family-field-label">Catatan</span><span className="family-field-control"><FileText size={18}/><input value={familyForm.catatan} onChange={e=>setFamilyForm({...familyForm,catatan:e.target.value})}/></span></label><div className="form-actions wide"><button type="submit" className="primary-small"><Save size={16}/>{editingFamilyId?"Simpan Perubahan":"Simpan Keluarga"}</button><button type="button" className="secondary-button" onClick={()=>{setShowFamilyForm(false);setEditingFamilyId(null);}}><X size={16}/>Batal</button></div></form>}
          {selectedFamily&&<div className="family-detail-overlay" onClick={()=>setSelectedFamilyId(null)}><section className="family-detail-panel" onClick={e=>e.stopPropagation()}><div className="panel-heading"><div><span className="family-code">{selectedFamily.kode_kk}</span><h3>{selectedFamily.nama_kepala_keluarga}</h3><p>Detail administrasi keluarga</p></div><button className="icon-button" onClick={()=>setSelectedFamilyId(null)} aria-label="Tutup detail"><X size={19}/></button></div><div className="family-detail-grid"><div><small>Blok / Rumah</small><b>{[selectedFamily.blok,selectedFamily.no_rumah].filter(Boolean).join(" / ")||"—"}</b></div><div><small>Nomor HP</small><b>{selectedFamily.no_hp||"—"}</b></div><div><small>Jumlah Anggota</small><b>{selectedFamily.jumlah_anggota} orang</b></div><div><small>Jenis Hunian</small><b>{selectedFamily.jenis_hunian==="kontrak"?"Kontrak":"Tetap"}</b></div><div><small>Status Hunian</small><b>{selectedFamily.status_hunian==="aktif"?"Aktif":"Tidak aktif"}</b></div><div><small>Catatan</small><b>{selectedFamily.catatan||"—"}</b></div></div><div className="family-detail-finance"><div><small>Total Tagihan</small><b>{money(selectedFamilyBilled)}</b></div><div><small>Total Dibayar</small><b>{money(selectedFamilyPaid)}</b></div><div><small>Sisa Kewajiban</small><b>{money(selectedFamilyRemaining)}</b></div></div><div className="family-detail-history"><h4>Riwayat Tagihan</h4>{selectedFamilyBills.length===0?<p className="muted small">Belum ada tagihan untuk keluarga ini.</p>:selectedFamilyBills.slice(0,8).map(b=><div className="family-detail-row" key={b.id}><div><b>{periodName(b.periode_iuran_id)}</b><small>Jatuh tempo {dateID(b.tanggal_jatuh_tempo)}</small></div><div><b>{money(b.nominal_tagihan)}</b><small>Sisa {money(remainingForBill(b))}</small></div><span className="status-pill">{remainingForBill(b)===0?"Lunas":(paidByBill[b.id]||0)>0?"Sebagian":"Belum bayar"}</span></div>)}</div><div className="family-detail-history"><h4>Pembayaran Terakhir</h4>{selectedFamilyPayments.length===0?<p className="muted small">Belum ada pembayaran tercatat.</p>:selectedFamilyPayments.slice(0,5).map(p=><div className="family-detail-row" key={p.id}><div><b>{dateID(p.tanggal_bayar)}</b><small>{p.metode_pembayaran}</small></div><div><b>{money(p.nominal_bayar)}</b><small>{p.nomor_bukti||"Tanpa nomor bukti"}</small></div></div>)}</div></section></div>}<div className="family-table-desktop">{filteredFamilies.length===0?<div className="empty-state family-empty-state"><span className="family-empty-icon"><UsersRound size={30}/></span><b>{families.length===0?"Belum Ada Data Keluarga":"Data Keluarga Tidak Ditemukan"}</b><span>{families.length===0?"Data keluarga RT 02/RW 03 belum tersedia. Mulai dengan menambahkan data kepala keluarga.":"Tidak ada keluarga yang cocok dengan pencarian atau filter saat ini."}</span>{families.length===0&&role==="super_admin"?<button type="button" className="primary-small" onClick={()=>{setEditingFamilyId(null);setFamilyForm({nama_kepala_keluarga:"",blok:"",no_rumah:"",no_hp:"",jenis_hunian:"tetap",jumlah_anggota:"1",catatan:""});setShowFamilyForm(true);}}><Plus size={16}/> Tambah Keluarga</button>:families.length>0?<button type="button" className="secondary-button" onClick={()=>{setSearch("");setFamilyFilter("semua");setFamilyHousingFilter("semua");}}>Reset Pencarian & Filter</button>:null}</div>:renderTable(role==="super_admin"?["Kode KK","Kepala Keluarga","Blok / Rumah","Anggota","Hunian","Status","Aksi"]:["Kode KK","Kepala Keluarga","Blok / Rumah","Anggota","Hunian","Status"],filteredFamilies.map(x=><tr key={x.id}><td><b>{x.kode_kk}</b></td><td><button className="family-detail-link" onClick={()=>setSelectedFamilyId(x.id_kk)}>{x.nama_kepala_keluarga}</button></td><td>{[x.blok,x.no_rumah].filter(Boolean).join(" / ")||"—"}</td><td>{x.jumlah_anggota}</td><td>{x.jenis_hunian==="kontrak"?"Kontrak":"Tetap"}</td><td><span className="status-pill">{x.status_hunian}</span></td>{role==="super_admin"&&<td><button className="text-button" onClick={()=>startEditFamily(x)}>Edit</button><button className="text-button danger-text" onClick={()=>deleteFamily(x.id,x.nama_kepala_keluarga)}>Hapus</button></td>}</tr>))}</div><div className="family-mobile-summary"><div><Users size={19}/><span>Total Keluarga</span><b>{families.length} KK</b></div><div><CheckCircle2 size={19}/><span>KK Aktif</span><b>{activeFamilyCount} KK</b></div>{role==="super_admin"&&<div><UsersRound size={19}/><span>Pengecualian</span><b>{exceptionFamilyCount} KK</b></div>}</div><div className="family-cards-mobile">{filteredFamilies.length===0?<div className="empty-state family-empty-state"><span className="family-empty-icon"><UsersRound size={30}/></span><b>{families.length===0?"Belum Ada Data Keluarga":"Data Keluarga Tidak Ditemukan"}</b><span>{families.length===0?"Data keluarga RT 02/RW 03 belum tersedia. Mulai dengan menambahkan data kepala keluarga.":"Coba ubah kata kunci pencarian atau filter yang digunakan."}</span>{families.length===0&&role==="super_admin"?<button type="button" className="primary-small" onClick={()=>{setEditingFamilyId(null);setFamilyForm({nama_kepala_keluarga:"",blok:"",no_rumah:"",no_hp:"",jenis_hunian:"tetap",jumlah_anggota:"1",catatan:""});setShowFamilyForm(true);}}><Plus size={16}/> Tambah Keluarga</button>:families.length>0?<button type="button" className="secondary-button" onClick={()=>{setSearch("");setFamilyFilter("semua");setFamilyHousingFilter("semua");}}>Reset Pencarian & Filter</button>:null}</div>:filteredFamilies.map(x=><article className="family-card" key={x.id}><div className="family-card-main"><span className="family-home-icon"><Home size={25}/></span><div className="family-card-identity"><h4>{x.nama_kepala_keluarga}</h4></div><span className={`status-pill ${activeExceptionIds.has(x.id_kk)?"family-status-exception":x.status_hunian==="aktif"?"family-status-active status-active":"family-status-inactive"}` }>{activeExceptionIds.has(x.id_kk)?"Pengecualian":x.status_hunian==="aktif"?"Aktif":"Tidak aktif"}</span><button type="button" className={`family-actions-toggle ${expandedFamilyActions===String(x.id_kk)?"active":""}`} aria-label={`Tampilkan tindakan ${x.nama_kepala_keluarga}`} aria-expanded={expandedFamilyActions===String(x.id_kk)} aria-haspopup="true" onClick={()=>setExpandedFamilyActions(current=>current===String(x.id_kk)?null:String(x.id_kk))}><MoreVertical size={19}/></button></div><div className="family-card-details">{(x.blok||x.no_rumah)&&<div title="Blok / No. Rumah"><Home size={14}/><b>{[x.blok?`Blok ${x.blok}`:"",x.no_rumah?`No. ${x.no_rumah}`:""].filter(Boolean).join(" / ")}</b></div>}<div title="Jumlah Anggota"><Users size={14}/><b>{x.jumlah_anggota} orang</b></div><div title="Jenis Hunian"><Building2 size={14}/><b>{x.jenis_hunian==="kontrak"?"Kontrak":"Tetap"}</b></div></div><div className={`family-card-actions ${expandedFamilyActions===String(x.id_kk)?"is-expanded":""}`}><button type="button" className="text-button" onClick={()=>{setExpandedFamilyActions(null);setSelectedFamilyId(x.id_kk);}}><Eye size={15}/>Detail</button>{role==="super_admin"&&<><button type="button" className="text-button" onClick={()=>{setExpandedFamilyActions(null);startEditFamily(x);}}><Pencil size={14}/>Edit</button><button type="button" className="text-button danger-text" onClick={()=>{setExpandedFamilyActions(null);deleteFamily(x.id,x.nama_kepala_keluarga);}}><Trash2 size={14}/>Hapus</button></>}</div></article>)}</div></section>}

        {active==="Iuran & Tagihan"&&<><header className="billing-page-heading page-standard-heading"><div className="billing-page-heading-icon"><ReceiptText size={22}/></div><div className="billing-page-heading-copy"><h2>Iuran &amp; Tagihan</h2><p>Kelola periode tagihan dan jenis iuran warga</p></div></header><div className="billing-tabs-shell"><nav className="billing-mobile-tabs billing-mobile-tabs-equal" aria-label="Navigasi iuran">
          <button type="button" className={billingTab==="periode"?"active":""} aria-current={billingTab==="periode"?"page":undefined} onClick={()=>setBillingTab("periode")}><CalendarDays size={17}/>Periode Tagihan</button>
          <button type="button" className={billingTab==="jenis"?"active":""} aria-current={billingTab==="jenis"?"page":undefined} onClick={()=>setBillingTab("jenis")}><Layers size={17}/>Jenis Iuran</button>
        </nav></div>
        {billingTab==="periode"&&<>
<section className="billing-period-workspace" aria-label="Pengelolaan periode tagihan">
  <div className="billing-period-workspace-heading">
    <div className="billing-section-title"><span className="billing-section-icon"><CalendarDays size={20}/></span><div><h3>Periode Tagihan</h3><p>Kelola periode tagihan</p></div></div>
    {role&&<button type="button" className="primary-small billing-create-period" onClick={()=>setShowPeriodForm(!showPeriodForm)}><Plus size={16}/> Buat Periode</button>}
  </div>
  {showPeriodForm&&<form className="data-form billing-period-form" onSubmit={createPeriod}>
    <div className="wide billing-period-info-group">
      <div className="billing-period-info-heading">Informasi Periode</div>
      <div className="billing-period-info-grid">
        <label className="billing-period-start-field"><span className="billing-period-field-label"><CalendarDays size={14}/> Tanggal Mulai <i className="required-indicator">*</i></span><input required type="date" min="2026-12-01" value={periodForm.tanggal_mulai} onChange={e=>{const tanggal_mulai=e.target.value;setPeriodForm({...periodForm,tanggal_mulai});setPeriodFeeRows(current=>current.map(row=>({...row,kode_periode:buildPeriodCode(row.jenis_iuran_id,tanggal_mulai)})));}}/></label>
        <label className="billing-period-target-field"><span className="billing-period-field-label"><UsersRound size={14}/> Target Penerima</span><select value={periodForm.target_penerima} onChange={e=>setPeriodForm({...periodForm,target_penerima:e.target.value})}><option value="semua_kk">Semua KK aktif</option><option value="kk_tertentu">KK tertentu</option></select></label>
        <label><span className="billing-period-field-label"><CalendarCheck size={14}/> Tanggal Akhir <i className="required-indicator">*</i></span><input required type="date" min={periodForm.tanggal_mulai} value={periodForm.tanggal_akhir} onChange={e=>setPeriodForm({...periodForm,tanggal_akhir:e.target.value})}/></label>
        <label><span className="billing-period-field-label"><Clock3 size={14}/> Jatuh Tempo</span><input type="date" min={periodForm.tanggal_mulai} value={periodForm.tanggal_jatuh_tempo} onChange={e=>setPeriodForm({...periodForm,tanggal_jatuh_tempo:e.target.value})}/></label>
      </div>
    </div>
    <div className="wide billing-period-fee-list">
      <div className="billing-period-fee-heading"><strong>Jenis Iuran dalam Periode</strong><small>{periodFeeRows.length} jenis</small></div>
      {periodFeeRows.map((row,index)=><div className="billing-period-fee-row" key={index}>
        <div className="billing-period-fee-row-heading"><strong>Jenis Iuran {index+1}</strong>{periodFeeRows.length>1&&<button type="button" className="text-button danger-text billing-period-remove-fee" onClick={()=>setPeriodFeeRows(current=>current.filter((_,i)=>i!==index))}><Trash2 size={14}/> Hapus</button>}</div>
        <label className="billing-period-fee-type-field"><span className="billing-period-field-label">Jenis Iuran <i className="required-indicator">*</i></span><select required value={row.jenis_iuran_id} onChange={e=>setPeriodFeeRows(current=>current.map((item,i)=>i===index?{...item,jenis_iuran_id:e.target.value,kode_periode:buildPeriodCode(e.target.value,periodForm.tanggal_mulai)}:item))}><option value="">Pilih jenis iuran</option>{types.filter(t=>t.aktif).map(t=><option key={t.id} value={t.id}>{t.nama_iuran}</option>)}</select></label>
        <label><span className="billing-period-field-label">Kode Periode</span><input readOnly value={row.kode_periode||buildPeriodCode(row.jenis_iuran_id,periodForm.tanggal_mulai)} placeholder="Otomatis setelah jenis iuran dipilih"/></label>
        <label><span className="billing-period-field-label">Nama Periode <i className="required-indicator">*</i></span><input required value={row.nama_periode} onChange={e=>setPeriodFeeRows(current=>current.map((item,i)=>i===index?{...item,nama_periode:e.target.value}:item))} placeholder="Kas RT Januari 2027"/></label>
        <div className="billing-period-fee-bottom">
          <label><span className="billing-period-field-label">Nominal per KK <i className="required-indicator">*</i></span><input required type="number" min="1" value={row.nominal} onChange={e=>setPeriodFeeRows(current=>current.map((item,i)=>i===index?{...item,nominal:e.target.value}:item))} placeholder="Rp"/></label>
          {index===periodFeeRows.length-1&&<button type="button" className="primary-small billing-period-add-fee" onClick={()=>setPeriodFeeRows(current=>[...current,{jenis_iuran_id:"",kode_periode:"",nama_periode:"",nominal:""}])}><Plus size={14}/> Tambah Iuran</button>}
        </div>
      </div>)}
    </div>
    {periodForm.target_penerima==="kk_tertentu"&&<div className="wide recipient-picker"><b>Pilih KK penerima ({selectedRecipients.length} dipilih)</b><div className="recipient-grid">{families.filter(x=>x.status_hunian==="aktif").map(x=><label key={x.id_kk} className="recipient-option"><input type="checkbox" checked={selectedRecipients.includes(x.id_kk)} onChange={e=>setSelectedRecipients(e.target.checked?[...selectedRecipients,x.id_kk]:selectedRecipients.filter(v=>v!==x.id_kk))}/><span>{x.nama_kepala_keluarga}<small>{x.kode_kk||"KK "+x.id_kk}</small></span></label>)}</div></div>}
    <div className="form-actions billing-period-form-actions"><button className="primary-small billing-period-save" type="submit"><Save size={16}/> Simpan Draft</button><button type="button" className="secondary-button billing-period-cancel danger-text" onClick={()=>setShowPeriodForm(false)}><X size={16}/> Batal</button></div>
  </form>}
  {selectedBillingPeriod?<div className="billing-selected-period-card">
    <div className="billing-selected-period-switcher">
      <button type="button" aria-label="Periode sebelumnya" disabled={selectedBillingPeriodIndex<=0} onClick={()=>setSelectedBillingPeriodId(sortedBillingPeriods[selectedBillingPeriodIndex-1]?.id??null)}><ChevronLeft size={21}/></button>
      <div className="billing-selected-period-name"><small>Periode Terpilih</small><h2>{selectedBillingPeriod.nama_periode}</h2><span className={"billing-active-period-status "+(selectedBillingPeriod.status_periode==="diterbitkan"||selectedBillingPeriod.status_periode==="aktif"?"is-active":selectedBillingPeriod.status_periode==="ditutup"?"is-closed":"is-draft")}>{selectedBillingPeriod.status_periode==="diterbitkan"||selectedBillingPeriod.status_periode==="aktif"?"Diterbitkan":selectedBillingPeriod.status_periode==="ditutup"?"Ditutup":"Draft"}</span></div>
      <button type="button" aria-label="Periode berikutnya" disabled={selectedBillingPeriodIndex<0||selectedBillingPeriodIndex>=sortedBillingPeriods.length-1} onClick={()=>setSelectedBillingPeriodId(sortedBillingPeriods[selectedBillingPeriodIndex+1]?.id??null)}><ChevronRight size={21}/></button>
    </div>
    <div className="billing-selected-period-dates"><CalendarDays size={17}/><span>{dateID(selectedBillingPeriod.tanggal_mulai)} – {dateID(selectedBillingPeriod.tanggal_akhir)}</span><span className="billing-period-count">{selectedBillingMonthLabel} · {selectedBillingMonthPeriods.length} jenis iuran</span></div>
    <div className="billing-month-fee-group" aria-label={"Jenis iuran pada "+selectedBillingMonthLabel}>
      <div className="billing-month-fee-group-heading"><strong>Pilih Jenis Iuran</strong><span>Menampilkan {selectedBillingMonthIndex+1} dari {selectedBillingMonthPeriods.length} jenis iuran</span></div>
      <div className="billing-month-fee-options">{selectedBillingMonthPeriods.map(period=>{
        const feeType=types.find(type=>Number(type.id)===Number(period.jenis_iuran_id));
        const isSelected=period.id===selectedBillingPeriod.id;
        const status=period.status_periode==="diterbitkan"||period.status_periode==="aktif"?"Diterbitkan":period.status_periode==="ditutup"?"Ditutup":"Draft";
        return <button type="button" key={period.id} className={"billing-month-fee-option"+(isSelected?" is-selected":"")} aria-pressed={isSelected} onClick={()=>setSelectedBillingPeriodId(period.id)}>
          <span className="billing-month-fee-option-copy"><strong>{feeType?.nama_iuran||period.nama_periode}</strong><small>{status} · {money(period.nominal)} / KK</small></span>
          <span className="billing-month-fee-option-check">{isSelected?<><CheckCircle2 size={16}/> Terpilih</>:"Lihat"}</span>
        </button>;
      })}</div>
    </div>
    <div className="billing-selected-period-details">
      <div><small><Coins size={14}/> Nominal / KK</small><strong>{money(selectedBillingPeriod.nominal)}</strong></div>
      <div><small><CalendarDays size={14}/> Tanggal Mulai</small><strong>{dateID(selectedBillingPeriod.tanggal_mulai)}</strong></div>
      <div><small><Clock3 size={14}/> Jatuh Tempo</small><strong>{dateID(selectedBillingPeriod.tanggal_jatuh_tempo)}</strong></div>
      <div className="billing-selected-period-recipient">
        <div className="billing-selected-period-recipient-copy"><small><UsersRound size={14}/> Penerima</small><strong>{selectedBillingPeriod.target_penerima==="semua_kk"?"Semua KK aktif":(periodRecipients[selectedBillingPeriod.id]||[]).length+" KK dipilih"}</strong></div>
        {(selectedBillingPeriod.status_periode==="draft"||selectedBillingPeriod.status_periode==="diterbitkan"||selectedBillingPeriod.status_periode==="aktif")&&(selectedBillingPeriod.status_periode==="draft"?<button type="button" className="primary-small" onClick={()=>issuePeriod(selectedBillingPeriod.id)}><Send size={15}/> Terbitkan Tagihan</button>:<button type="button" className="secondary-button billing-close-period" onClick={()=>closePeriod(selectedBillingPeriod.id)}><LockKeyhole size={15}/> Tutup Periode</button>)}
      </div>
    </div>
  </div>:<div className="billing-selected-period-empty"><CalendarDays size={25}/><strong>Belum ada periode tagihan</strong><span>Buat periode baru untuk mulai menerbitkan tagihan warga.</span>{role&&<button type="button" className="primary-small" onClick={()=>setShowPeriodForm(true)}><Plus size={15}/> Buat Periode</button>}</div>}
  {!activeBillingPeriods.length&&periods.length>0&&<div className="billing-no-active-period"><Info size={15}/><div><strong>Tidak ada periode aktif</strong><small>Belum ada periode iuran yang diterbitkan untuk saat ini.</small></div></div>}
</section>
<section className="billing-summary-grid">
  <article className="billing-summary-card billing-summary-total"><div className="billing-summary-icon"><ReceiptText size={19}/></div><div className="billing-summary-copy"><span>Total Tagihan</span><strong>{billSummary.total}</strong><small>Tagihan yang sudah diterbitkan</small></div></article>
  <article className="billing-summary-card billing-summary-paid"><div className="billing-summary-icon"><BadgeCheck size={19}/></div><div className="billing-summary-copy"><span>Lunas</span><strong>{billSummary.paid}</strong><small>Sudah dibayar penuh</small></div></article>
  <article className="billing-summary-card billing-summary-partial"><div className="billing-summary-icon"><Coins size={19}/></div><div className="billing-summary-copy"><span>Sebagian</span><strong>{billSummary.partial}</strong><small>Masih memiliki sisa tagihan</small></div></article>
  <article className="billing-summary-card billing-summary-unpaid"><div className="billing-summary-icon"><Clock3 size={19}/></div><div className="billing-summary-copy"><span>Belum Bayar</span><strong>{billSummary.unpaid}</strong><small>Belum ada pembayaran tercatat</small></div></article>
</section>
<section id="billing-list-anchor" className="panel billing-list-panel"><div className="billing-filter-toolbar"><div className="search-box"><Search size={15}/><input value={billSearch} onChange={e=>setBillSearch(e.target.value)} placeholder="Cari nama / kode KK / periode"/></div><select aria-label="Filter status tagihan" value={billStatusFilter} onChange={e=>setBillStatusFilter(e.target.value)}><option value="semua">Semua status</option><option value="lunas">Lunas</option><option value="sebagian">Bayar sebagian</option><option value="belum">Belum bayar</option></select></div><div className="billing-table-desktop">{filteredBills.length===0?<div className="empty-state billing-empty-state"><span className="billing-empty-icon"><ReceiptText size={28}/></span><b>{bills.length===0?"Belum Ada Tagihan":"Tagihan Tidak Ditemukan"}</b><span>{bills.length===0?"Tagihan belum tersedia untuk periode yang dipilih. Periksa periode iuran atau buat periode baru.":"Tidak ada tagihan yang cocok dengan pencarian atau filter status."}</span>{bills.length>0?<button type="button" className="secondary-button" onClick={()=>{setBillSearch("");setBillStatusFilter("semua");}}>Reset Pencarian & Filter</button>:null}</div>:renderTable(["Periode","Kode KK","Nama Keluarga","Nominal","Terbayar","Sisa","Status"],filteredBills.map(b=>{const paid=paidByBill[b.id]||0;return <tr key={b.id}><td>{periodName(b.periode_iuran_id)}</td><td>{families.find(f=>f.id_kk===b.id_kk)?.kode_kk||b.id_kk}</td><td>{familyName(b.id_kk)}</td><td>{money(b.nominal_tagihan)}</td><td>{money(paid)}</td><td>{money(Math.max(0,Number(b.nominal_tagihan)-paid))}</td><td><span className={"status-pill "+billStatusClass(b)}>{billStatusLabel(b)}</span></td></tr>}))}</div><div className="billing-cards-mobile">{filteredBills.length===0?<div className="empty-state billing-empty-state"><span className="billing-empty-icon"><ReceiptText size={28}/></span><b>{bills.length===0?"Belum Ada Tagihan":"Tagihan Tidak Ditemukan"}</b><span>{bills.length===0?"Tagihan belum tersedia untuk periode yang dipilih. Periksa periode iuran atau buat periode baru.":"Tidak ada tagihan yang cocok dengan pencarian atau filter status."}</span>{bills.length>0?<button type="button" className="secondary-button" onClick={()=>{setBillSearch("");setBillStatusFilter("semua");}}>Reset Pencarian & Filter</button>:null}</div>:filteredBills.map(b=>{const paid=paidByBill[b.id]||0;return <article className="billing-card billing-invoice-card" key={b.id} role="button" tabIndex={0} aria-label="Lihat detail tagihan" onClick={()=>setSelectedBillId(b.id)} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();setSelectedBillId(b.id);}}}><div className="billing-card-head"><div className="billing-invoice-family"><span className="billing-family-avatar">{familyName(b.id_kk).trim().split(/\s+/).slice(0,2).map(x=>x[0]).join("").toUpperCase()}</span><div><b>{familyName(b.id_kk)}</b><small>{families.find(f=>f.id_kk===b.id_kk)?.kode_kk||"KK "+b.id_kk} · {periodName(b.periode_iuran_id)}</small></div></div><span className={"status-pill "+billStatusClass(b)}>{billStatusLabel(b)}</span><span className="billing-invoice-open" aria-hidden="true"><ChevronRight size={16}/></span></div><div className="billing-card-grid billing-invoice-grid"><div><small>Nominal Tagihan</small><b>{money(b.nominal_tagihan)}</b></div><div><small>Terbayar</small><b className="payment-paid-text">{money(paid)}</b></div><div><small>Sisa Tagihan</small><b className={remainingForBill(b)>0?"payment-unpaid-text":""}>{money(remainingForBill(b))}</b></div></div></article>})}</div></section>
</>}
{billingTab==="jenis"&&<>
<div id="billing-types-anchor" className="billing-types-anchor">{role==="super_admin"&&<section className="panel dues-type-panel"><div className="panel-heading"><div className="billing-section-title"><span className="billing-section-icon"><ReceiptText size={20}/></span><div><h3>Kelola Jenis Tagihan</h3><p>Kelola jenis iuran warga</p></div></div></div><form className="data-form dues-type-form family-form" onSubmit={saveDuesType}>
  <label className="wide"><span className="family-field-label"><ReceiptText size={15}/> Nama Jenis Iuran <i className="required-indicator">*</i></span><span className="family-field-control"><FileText size={17}/><input required maxLength={80} value={typeForm.nama_iuran} onChange={e=>setTypeForm({...typeForm,nama_iuran:e.target.value,kode_iuran:buildDuesCode(e.target.value)})} placeholder="Contoh: Iuran Kegiatan 17 Agustus"/></span></label>
  <label className="wide"><span className="family-field-label"><Hash size={15}/> Kode Iuran</span><span className="family-field-control dues-code-control"><input readOnly value={typeForm.kode_iuran||buildDuesCode(typeForm.nama_iuran)} placeholder="Kode otomatis"/><LockKeyhole size={16}/></span><small className="muted small dues-type-help">Dibuat otomatis dari nama iuran dan tidak dapat diedit.</small></label>
  <label><span className="family-field-label"><Layers size={15}/> Tipe Iuran <i className="required-indicator">*</i></span><span className="family-field-control"><Layers size={17}/><select required value={typeForm.kategori} onChange={e=>setTypeForm({...typeForm,kategori:e.target.value})}><option value="rutin">Rutin</option><option value="kegiatan">Kegiatan</option><option value="insidental">Insidental</option></select></span></label>
  <label><span className="family-field-label"><CalendarDays size={15}/> Frekuensi <i className="required-indicator">*</i></span><span className="family-field-control"><CalendarDays size={17}/><select required value={typeForm.frekuensi} onChange={e=>setTypeForm({...typeForm,frekuensi:e.target.value})}><option value="bulanan">Rutin Bulanan</option><option value="tahunan">Tahunan</option><option value="sekali">Sekali / Insidental</option></select></span></label>
  <label className="wide"><span className="family-field-label"><WalletCards size={15}/> Kategori Kas <i className="required-indicator">*</i></span><span className="family-field-control"><WalletCards size={17}/><select required value={typeForm.kategori_kas_id} onChange={e=>setTypeForm({...typeForm,kategori_kas_id:e.target.value})}><option value="">Pilih kategori pemasukan</option>{categories.filter(x=>x.aktif&&x.jenis_transaksi==="pemasukan").map(x=><option key={x.id} value={x.id}>{x.nama_kategori}</option>)}</select></span><small className="muted small dues-type-help">Diambil dari kategori pemasukan aktif pada menu Kategori Kas.</small></label>
  <label className="wide"><span className="family-field-label"><FileText size={15}/> Deskripsi <small>(opsional)</small></span><span className="family-field-control"><FileText size={17}/><input maxLength={180} value={typeForm.deskripsi} onChange={e=>setTypeForm({...typeForm,deskripsi:e.target.value})} placeholder="Keterangan singkat jenis iuran"/></span></label>
  <div className="dues-type-status-row wide"><span><BadgeCheck size={16}/> Status setelah disimpan</span><span className="status-pill payment-paid">Aktif</span></div>
  <div className="form-actions wide"><button className="primary-small" type="submit" disabled={duesTypeSaving}><Save size={16}/>{duesTypeSaving?"Menyimpan…":typeForm.editingId?"Simpan Perubahan":"Tambah Jenis Iuran"}</button>{typeForm.editingId&&<button className="secondary-button dues-type-cancel" type="button" onClick={()=>setTypeForm({nama_iuran:"",kode_iuran:"",kategori:"insidental",frekuensi:"sekali",kategori_kas_id:"",deskripsi:"",editingId:null})}><X size={15}/>Batal</button>}</div>
 </form><div className="desktop-record-table">{types.length===0?<div className="empty-state billing-empty-state"><span className="billing-empty-icon"><Layers size={28}/></span><b>Belum Ada Jenis Iuran</b><span>Tambahkan jenis iuran agar dapat digunakan saat membuat periode tagihan.</span></div>:renderTable(["Nama Jenis Iuran","Tipe","Kategori Kas","Status","Aksi"],types.map(t=><tr key={t.id}><td><b>{t.nama_iuran}</b><small className="cell-sub">{t.kode_iuran}</small></td><td>{t.kategori==="rutin"?"Rutin":t.kategori==="kegiatan"?"Kegiatan":"Insidental"} · {t.frekuensi==="bulanan"?"Bulanan":t.frekuensi==="tahunan"?"Tahunan":"Sekali"}</td><td>{categories.find(x=>x.id===t.kategori_kas_id)?.nama_kategori||"—"}</td><td><span className={"status-pill "+(t.aktif?"payment-paid status-active":"payment-unpaid")}>{t.aktif?"Aktif":"Nonaktif"}</span></td><td><button type="button" className="text-button" onClick={()=>setTypeForm({nama_iuran:t.nama_iuran,kode_iuran:t.kode_iuran||buildDuesCode(t.nama_iuran),kategori:t.kategori||"insidental",frekuensi:t.frekuensi||"sekali",kategori_kas_id:String(t.kategori_kas_id||""),deskripsi:t.deskripsi||"",editingId:t.id})}><Pencil size={14}/>Edit</button><button type="button" className="text-button" onClick={()=>toggleDuesType(t.id,t.aktif)}>{t.aktif?"Nonaktifkan":"Aktifkan"}</button>{!periods.some(p=>p.jenis_iuran_id===t.id)&&<button type="button" className="text-button danger-text" onClick={()=>deleteDuesType(t.id,t.nama_iuran)}><Trash2 size={14}/>Hapus</button>}</td></tr>))}</div><div className="dues-type-compact-list"><div className="dues-type-list-heading"><b>Daftar Jenis Iuran</b><span>{types.length} jenis</span></div>{types.length===0?<div className="empty-state billing-empty-state"><span className="billing-empty-icon"><Layers size={28}/></span><b>Belum Ada Jenis Iuran</b><span>Tambahkan jenis iuran agar dapat digunakan saat membuat periode tagihan.</span></div>:types.map(t=><article className="dues-type-compact-row" key={t.id}><div className="dues-type-compact-copy"><div className="dues-type-compact-title"><b>{t.nama_iuran}</b><span className={"status-pill "+(t.aktif?"payment-paid":"payment-unpaid")}>{t.aktif?"Aktif":"Nonaktif"}</span></div><div className="dues-type-compact-meta"><span>{t.kode_iuran||"Tanpa kode"}</span><i>·</i><span>{t.kategori==="rutin"?"Rutin":t.kategori==="kegiatan"?"Kegiatan":"Insidental"} / {t.frekuensi==="bulanan"?"Bulanan":t.frekuensi==="tahunan"?"Tahunan":"Sekali"}</span><i>·</i><span>{categories.find(x=>x.id===t.kategori_kas_id)?.nama_kategori||"—"}</span></div></div><div className="dues-type-compact-actions"><button type="button" className="dues-type-icon-action" aria-label={"Edit "+t.nama_iuran} onClick={()=>{setExpandedDuesActions(null);setTypeForm({nama_iuran:t.nama_iuran,kode_iuran:t.kode_iuran||buildDuesCode(t.nama_iuran),kategori:t.kategori||"insidental",frekuensi:t.frekuensi||"sekali",kategori_kas_id:String(t.kategori_kas_id||""),deskripsi:t.deskripsi||"",editingId:t.id});}}><Pencil size={16}/></button><button type="button" className="dues-type-icon-action" aria-label={"Tindakan "+t.nama_iuran} aria-expanded={expandedDuesActions===t.id} onClick={()=>setExpandedDuesActions(expandedDuesActions===t.id?null:t.id)}><MoreVertical size={17}/></button>{expandedDuesActions===t.id&&<div className="dues-type-action-menu"><button type="button" onClick={()=>{setExpandedDuesActions(null);toggleDuesType(t.id,t.aktif);}}>{t.aktif?"Nonaktifkan":"Aktifkan"}</button>{!periods.some(p=>p.jenis_iuran_id===t.id)&&<button type="button" className="danger-text" onClick={()=>{setExpandedDuesActions(null);deleteDuesType(t.id,t.nama_iuran);}}>Hapus</button>}</div>}</div></article>)}</div></section>}</div>
</>}</>}

        {active==="Pembayaran"&&<><PageHeading icon={WalletCards} title="Pembayaran" description="Catat dan pantau pembayaran iuran warga"/><section className="payment-overview-grid"><article className="payment-overview-card"><span className="payment-overview-icon"><WalletCards size={19}/></span><div><small>Total Transaksi</small><b>{paymentStats.count}</b></div></article><article className="payment-overview-card payment-overview-income"><TransactionTypeIcon type="pemasukan" size="sm"/><div><small>Total Pemasukan</small><b>{money(paymentStats.income)}</b></div></article><article className="payment-overview-card payment-overview-paid"><span className="payment-overview-icon"><Layers size={19}/></span><div><small>Tagihan Lunas</small><b>{paymentStats.paid} KK</b></div></article></section><section className="panel payment-entry-panel"><div className="panel-heading payment-entry-heading"><div className="payment-entry-title"><span className="payment-entry-icon"><WalletCards size={21}/></span><div><h3>Form Pembayaran Iuran</h3><p>Catat pembayaran iuran warga</p></div></div></div><form className="data-form payment-form" onSubmit={reviewPayment}><label className="payment-field"><span><ReceiptText size={15}/> Jenis Tagihan</span><select value={paymentEntryTypeFilter} onChange={e=>{setPaymentEntryTypeFilter(e.target.value);setPaymentForm({...paymentForm,billId:"",amount:""});}}><option value="semua">Semua Jenis</option><option value="kas">Kas RT Bulanan</option><option value="kegiatan">Iuran Kegiatan</option></select></label><div className="payment-field payment-family-picker-field" aria-required="true"><span><ReceiptText size={15}/> Pilih Keluarga / Tagihan <i className="required-indicator">*</i></span><button type="button" className={`payment-family-picker-trigger ${selectedPaymentBill?"has-selection":""}`} onClick={()=>{setPaymentFamilySearch("");setPaymentFamilyPickerOpen(true);}}><span>{selectedPaymentBill?<><b>{selectedPaymentFamily?.nama_kepala_keluarga||"Keluarga"}</b><small>{selectedPaymentFamily?.kode_kk||"KK "+selectedPaymentBill.id_kk} · {selectedPaymentBills.length} tagihan dipilih</small></>:"Pilih keluarga yang membayar"}</span><span className="payment-family-picker-action">{selectedPaymentBill?"Ubah pilihan":"Lihat daftar"} <ChevronRight size={16}/></span></button></div>{selectedPaymentBill&&<div className="payment-auto-summary"><div className="payment-summary-heading"><span><ReceiptText size={16}/> Ringkasan Tagihan</span><span className="payment-summary-live"><CheckCircle2 size={12}/> Otomatis</span></div><div className="payment-summary-person"><span className="payment-summary-avatar">{(selectedPaymentFamily?.nama_kepala_keluarga||"K").trim().split(/\s+/).slice(0,2).map(x=>x[0]).join("").toUpperCase()}</span><div><b>{selectedPaymentFamily?.nama_kepala_keluarga||"Keluarga"}</b><small>{selectedPaymentFamily?.kode_kk||"KK "+selectedPaymentBill.id_kk} · {selectedPaymentPeriod?.nama_periode||"Periode"}</small></div></div><div className="payment-batch-item-list">{selectedPaymentItems.map(item=><div className="payment-batch-item" key={item.bill.id}><div><b>{item.type}</b><small>{item.period} · Sisa {money(item.remaining)}</small></div><label><span>Nominal bayar</span><input type="number" min="1" max={item.remaining} value={paymentAmounts[item.bill.id]??String(item.remaining)} onChange={e=>setPaymentAmounts(current=>({...current,[item.bill.id]:e.target.value}))}/></label></div>)}</div><div className="payment-batch-total"><span>Total dibayarkan</span><b>{money(selectedPaymentAmount)}</b></div></div>}<div className="payment-remaining-card payment-batch-remaining"><small>Total sisa tagihan terpilih</small><b>{money(selectedPaymentRemaining)}</b></div><small className="payment-field-hint payment-amount-hint">Atur nominal pada setiap tagihan. Satu kwitansi hanya untuk satu KK.</small><label className="payment-field"><span><CalendarDays size={15}/> Tanggal Pembayaran <i className="required-indicator">*</i></span><input required type="date" min="2026-12-01" value={paymentForm.date} onChange={e=>setPaymentForm({...paymentForm,date:e.target.value})}/></label><div className="payment-field payment-method-field"><span><WalletCards size={15}/> Metode Pembayaran</span><div className="payment-method-options"><button type="button" className={paymentForm.method==="tunai"?"active":""} onClick={()=>setPaymentForm({...paymentForm,method:"tunai"})}><Banknote size={22}/><b>Tunai</b><i>{paymentForm.method==="tunai"?"●":"○"}</i></button><button type="button" className={paymentForm.method==="qris"?"active":""} onClick={()=>setPaymentForm({...paymentForm,method:"qris"})}><QrCode size={22}/><b>QRIS</b><i>{paymentForm.method==="qris"?"●":"○"}</i></button><button type="button" className={paymentForm.method==="transfer"?"active":""} onClick={()=>setPaymentForm({...paymentForm,method:"transfer"})}><Landmark size={22}/><b>Transfer</b><i>{paymentForm.method==="transfer"?"●":"○"}</i></button></div></div><label className="payment-field"><span><FileText size={15}/> Keterangan <small>(opsional)</small></span><input type="text" maxLength={180} value={paymentForm.note} placeholder="Contoh: Pembayaran iuran Januari 2027" onChange={e=>setPaymentForm({...paymentForm,note:e.target.value})}/></label><div className="form-actions payment-form-actions"><button type="submit" className="primary-small"><CheckCircle2 size={16}/> Lanjutkan ke Konfirmasi</button></div></form></section>{paymentFamilyPickerOpen&&<div className="payment-family-picker-backdrop" role="presentation" onClick={()=>setPaymentFamilyPickerOpen(false)}><section className="payment-family-picker-sheet" role="dialog" aria-modal="true" aria-labelledby="payment-family-picker-title" onClick={e=>e.stopPropagation()}><div className="payment-family-picker-grabber"/><div className="payment-family-picker-header"><div><span>Pilih tagihan yang akan dibayar</span><h3 id="payment-family-picker-title">Daftar Keluarga</h3></div><button type="button" aria-label="Tutup daftar keluarga" onClick={()=>setPaymentFamilyPickerOpen(false)}><X size={20}/></button></div><div className="payment-family-picker-search"><Search size={17}/><input type="search" value={paymentFamilySearch} onChange={e=>setPaymentFamilySearch(e.target.value)} placeholder="Cari nama Kepala Keluarga / kode KK..."/></div><div className="payment-family-picker-meta"><b>{openPaymentBills.filter(b=>(paymentEntryTypeFilter==="semua"||paymentCategoryForBill(b)===paymentEntryTypeFilter)&&[familyName(b.id_kk),families.find(f=>f.id_kk===b.id_kk)?.kode_kk||"",periodName(b.periode_iuran_id)].join(" ").toLowerCase().includes(paymentFamilySearch.trim().toLowerCase())).length} tagihan tersedia</b><small>Hanya tagihan yang belum lunas</small></div><div className="payment-family-picker-list">{openPaymentBills.filter(b=>(paymentEntryTypeFilter==="semua"||paymentCategoryForBill(b)===paymentEntryTypeFilter)&&[familyName(b.id_kk),families.find(f=>f.id_kk===b.id_kk)?.kode_kk||"",periodName(b.periode_iuran_id)].join(" ").toLowerCase().includes(paymentFamilySearch.trim().toLowerCase())).map(b=>{const family=families.find(f=>f.id_kk===b.id_kk);const period=periods.find(p=>p.id===b.periode_iuran_id);const paid=paidByBill[b.id]||0;const remaining=Math.max(0,Number(b.nominal_tagihan)-paid);const status=paid>0?"Bayar sebagian":Boolean(b.tanggal_jatuh_tempo)&&b.tanggal_jatuh_tempo!<jakartaToday?"Terlambat":"Belum bayar";return <button type="button" disabled={selectedPaymentBills.length>0&&selectedPaymentBills[0].id_kk!==b.id_kk&&!selectedPaymentBillIds.includes(b.id)} className={`payment-family-picker-row ${selectedPaymentBillIds.includes(b.id)?"is-selected":""}`} key={b.id} onClick={()=>{setSelectedPaymentBillIds(current=>{const next=current.includes(b.id)?current.filter(id=>id!==b.id):[...current,b.id];setPaymentAmounts(currentAmounts=>{const updated={...currentAmounts};if(next.includes(b.id)&&updated[b.id]===undefined)updated[b.id]=String(remaining);if(!next.includes(b.id))delete updated[b.id];return updated;});setPaymentForm(form=>({...form,billId:String(next[0]||""),amount:""}));return next;});setReceipt(null);setReceiptOpen(false);}}><span className="payment-family-picker-avatar">{selectedPaymentBillIds.includes(b.id)?<CheckCircle2 size={18}/>:((family?.nama_kepala_keluarga||"K").trim().split(/\s+/).slice(0,2).map(x=>x[0]).join("").toUpperCase())}</span><span className="payment-family-picker-info"><b>{family?.nama_kepala_keluarga||"Keluarga"}</b><small>{family?.kode_kk||"KK "+b.id_kk} · {period?.nama_periode||"Periode"}</small><em className={paid>0?"is-partial":status==="Terlambat"?"is-overdue":"is-unpaid"}>{status}</em></span><span className="payment-family-picker-amount"><b>{money(remaining)}</b><small>Sisa tagihan</small></span><ChevronRight size={17}/></button>})}{openPaymentBills.filter(b=>(paymentEntryTypeFilter==="semua"||paymentCategoryForBill(b)===paymentEntryTypeFilter)&&[familyName(b.id_kk),families.find(f=>f.id_kk===b.id_kk)?.kode_kk||"",periodName(b.periode_iuran_id)].join(" ").toLowerCase().includes(paymentFamilySearch.trim().toLowerCase())).length===0&&<div className="payment-family-picker-empty"><Search size={24}/><b>Tidak ada tagihan ditemukan</b><span>Coba kata kunci nama atau kode KK yang lain.</span></div>}</div><div className="payment-family-picker-footer"><span>{selectedPaymentBillIds.length} tagihan dipilih</span><button type="button" disabled={!selectedPaymentBillIds.length} onClick={()=>setPaymentFamilyPickerOpen(false)}>Gunakan Pilihan</button></div></section></div>}{paymentConfirmOpen&&selectedPaymentBill&&<div className="payment-confirm-backdrop" role="presentation" onClick={()=>!paymentSaving&&setPaymentConfirmOpen(false)}><section className="payment-confirm-sheet" role="dialog" aria-modal="true" aria-labelledby="payment-confirm-title" onClick={e=>e.stopPropagation()}><div className="payment-confirm-header"><div><span>Periksa sebelum menyimpan</span><h3 id="payment-confirm-title">Konfirmasi Pembayaran</h3></div><button type="button" className="payment-confirm-close" aria-label="Tutup konfirmasi" disabled={paymentSaving} onClick={()=>setPaymentConfirmOpen(false)}><X size={19}/></button></div><div className="payment-confirm-person"><span className="payment-summary-avatar">{(selectedPaymentFamily?.nama_kepala_keluarga||"K").trim().split(/\s+/).slice(0,2).map(x=>x[0]).join("").toUpperCase()}</span><div><b>{selectedPaymentFamily?.nama_kepala_keluarga||"Keluarga"}</b><small>{selectedPaymentFamily?.kode_kk||"KK "+selectedPaymentBill.id_kk} · {selectedPaymentPeriod?.nama_periode||"Periode"}</small></div></div><div className="payment-confirm-group"><h4><ReceiptText size={15}/> Rincian Tagihan ({selectedPaymentItems.length})</h4>{selectedPaymentItems.map(item=><div key={item.bill.id}><span>{item.type} · {item.period}</span><b>{money(item.amount)}</b></div>)}<div><span>Total sisa sebelum bayar</span><b>{money(selectedPaymentRemaining)}</b></div></div><div className="payment-confirm-group"><h4><WalletCards size={15}/> Informasi Transaksi</h4><div><span>Total pembayaran</span><b className="payment-confirm-amount">{money(selectedPaymentAmount)}</b></div><div><span>Sisa setelah pembayaran</span><b className={selectedPaymentAfter>0?"payment-unpaid-text":"payment-paid-text"}>{money(selectedPaymentAfter)}</b></div><div><span>Tanggal</span><b>{dateID(paymentForm.date)}</b></div><div><span>Metode</span><b>{paymentForm.method.toUpperCase()}</b></div>{paymentForm.note.trim()&&<div><span>Keterangan</span><b>{paymentForm.note}</b></div>}</div><div className="payment-confirm-actions"><button type="button" className="payment-confirm-edit" disabled={paymentSaving} onClick={()=>setPaymentConfirmOpen(false)}><Pencil size={15}/> Ubah</button><button type="button" className="payment-confirm-save" disabled={paymentSaving} onClick={recordPayment}>{paymentSaving?<Activity size={16} className="payment-saving-spin"/>:<CheckCircle2 size={16}/>} {paymentSaving?"Menyimpan...":"Simpan Pembayaran"}</button></div><p className="payment-confirm-footnote"><ShieldCheck size={13}/> Transaksi baru dicatat setelah tombol Simpan Pembayaran ditekan.</p></section></div>}
          {receipt&&receiptOpen&&<div className="receipt-modal-backdrop" role="presentation" onClick={()=>setReceiptOpen(false)}><section className="receipt-modal-sheet" role="dialog" aria-modal="true" aria-labelledby="receipt-modal-title" onClick={e=>e.stopPropagation()}><div className="receipt-modal-heading"><div><span>Bukti transaksi tersimpan</span><h3 id="receipt-modal-title">Kwitansi Digital</h3></div><button type="button" className="receipt-modal-close" aria-label="Tutup kwitansi" onClick={()=>setReceiptOpen(false)}><X size={20}/></button></div><div className="receipt-modal-status"><span className="receipt-modal-status-icon"><ReceiptText size={19}/></span><div><b>{receipt.family}</b><small>{receipt.number} · {dateID(receipt.date)}</small></div><span className="receipt-recorded"><BadgeCheck size={13}/> Tercatat</span></div><div className="receipt-paper"><div className="receipt-head"><b>PORTAL DIGITAL RT 02 RW 03</b><span>BUKTI PEMBAYARAN IURAN</span><small>Kelurahan Pabuaran · Kecamatan Cibinong · Kabupaten Bogor</small></div><div className="receipt-meta"><span><FileText size={13}/> Nomor Kwitansi</span><b>{receipt.number}</b><span><CalendarDays size={13}/> Tanggal</span><b>{dateID(receipt.date)}</b><span><UsersRound size={13}/> Kepala Keluarga</span><b>{receipt.family}</b><span><Hash size={13}/> Kode KK</span><b>{receipt.code}</b><span><WalletCards size={13}/> Metode</span><b>{receipt.method.toUpperCase()}</b><span><BadgeCheck size={13}/> Status Tagihan</span><b className={`receipt-bill-status ${/^lunas$/i.test(receipt.billStatus.trim())?"is-paid":/sebagian|parsial/i.test(receipt.billStatus)?"is-partial":"is-unpaid"}`}>{receipt.billStatus}</b><span><Coins size={13}/> Sisa Tagihan</span><b>{money(receipt.remaining)}</b></div><div className="receipt-itemized-list"><b>Rincian Tagihan</b>{(receipt.items||[{name:receipt.period,amount:receipt.amount,billTotal:receipt.billTotal,remaining:receipt.remaining,status:receipt.billStatus}]).map((item,index)=><div key={index}><span>{item.name}<small>{item.status}</small></span><b>{money(item.amount)}</b></div>)}</div><div className="receipt-total"><span>TOTAL DIBAYARKAN</span><b>{money(receipt.amount)}</b></div><p><b>Kwitansi ini merupakan bukti pembayaran yang telah tercatat.</b> Status tagihan menunjukkan posisi kewajiban setelah transaksi ini. Terima kasih atas partisipasi dan kontribusi Anda.</p></div><div className="receipt-modal-actions"><button type="button" className="receipt-download-action" onClick={downloadReceiptPNG}><Download size={17}/> Unduh PNG</button><button type="button" className="receipt-whatsapp-action" onClick={shareReceiptWhatsApp}><MessageCircle size={17}/> Bagikan WhatsApp</button></div></section></div>}<section className="panel payment-history-panel"><div className="panel-heading payment-history-heading"><div className="payment-history-title"><span className="payment-history-icon"><ReceiptText size={19}/></span><div><h3>Riwayat Pembayaran</h3><p>Menampilkan {filteredPayments.length} dari {payments.length} catatan pembayaran</p></div></div><div className="payment-history-toolbar"><div className="payment-type-tabs"><button type="button" className={paymentTypeFilter==="semua"?"active":""} onClick={()=>setPaymentTypeFilter("semua")}>Semua</button><button type="button" className={paymentTypeFilter==="kas"?"active":""} onClick={()=>setPaymentTypeFilter("kas")}>Kas RT</button><button type="button" className={paymentTypeFilter==="kegiatan"?"active":""} onClick={()=>setPaymentTypeFilter("kegiatan")}>Kegiatan</button></div><div className="billing-filter-toolbar"><div className="search-box"><Search size={15}/><input value={paymentSearch} onChange={e=>setPaymentSearch(e.target.value)} placeholder="Cari nama / kode KK / kwitansi"/></div><select aria-label="Filter periode pembayaran" value={paymentPeriodFilter} onChange={e=>setPaymentPeriodFilter(e.target.value)}><option value="semua">Semua periode</option>{periods.map(p=><option key={p.id} value={String(p.id)}>{p.nama_periode}</option>)}</select><select aria-label="Filter metode pembayaran" value={paymentMethodFilter} onChange={e=>setPaymentMethodFilter(e.target.value)}><option value="semua">Semua metode</option><option value="tunai">Tunai</option><option value="qris">QRIS</option><option value="transfer">Transfer</option></select></div></div></div><div className="desktop-record-table">{renderTable(["Tanggal","Keluarga","Periode","Nominal","Metode","Status","Kwitansi"],filteredPayments.map(p=>{const bill=bills.find(b=>b.id===p.tagihan_iuran_id);return <tr key={p.id}><td>{dateID(p.tanggal_bayar)}</td><td>{bill?familyName(bill.id_kk):"—"}</td><td>{bill?periodName(bill.periode_iuran_id):"—"}</td><td>{money(p.nominal_bayar)}</td><td>{p.metode_pembayaran}</td><td><span className={`status-pill ${/belum|sebagian|parsial/i.test(p.status_pembayaran)?"payment-unpaid":/lunas|tercatat/i.test(p.status_pembayaran)?"payment-paid":""}`}>{p.status_pembayaran}</span></td><td><div className="payment-receipt-actions"><button type="button" className="text-button" onClick={()=>openPaymentReceipt(p)}>Lihat / Unduh</button>{role==="super_admin"&&String(p.status_pembayaran||"").toLowerCase()==="tercatat"&&<button type="button" className="text-button danger-text" onClick={()=>requestCancelPayment(p)}><Ban size={14}/> Batalkan</button>}</div></td></tr>}))}</div><div className="mobile-record-list">{filteredPayments.length===0?<p className="muted small">Tidak ada pembayaran yang cocok dengan pencarian atau metode.</p>:filteredPayments.map(p=>{const bill=bills.find(b=>b.id===p.tagihan_iuran_id);return <article className="mobile-record-card" key={p.id}><div className="mobile-record-head"><b>{bill?familyName(bill.id_kk):"Keluarga"}</b><span className={`status-pill ${/belum|sebagian|parsial/i.test(p.status_pembayaran)?"payment-unpaid":/lunas|tercatat/i.test(p.status_pembayaran)?"payment-paid":""}`}>{p.status_pembayaran}</span></div><small>{bill?periodName(bill.periode_iuran_id):"—"} · {dateID(p.tanggal_bayar)}</small><div className="mobile-record-compact-meta"><span>{p.metode_pembayaran||"—"} · {dateID(p.tanggal_bayar)}</span><b>{money(p.nominal_bayar)}</b></div><div className="payment-receipt-actions"><button type="button" className="text-button" onClick={()=>openPaymentReceipt(p)}><ReceiptText size={14}/> Lihat Kwitansi</button>{role==="super_admin"&&String(p.status_pembayaran||"").toLowerCase()==="tercatat"&&<button type="button" className="text-button danger-text" onClick={()=>requestCancelPayment(p)}><Ban size={14}/> Batalkan Pembayaran</button>}</div></article>})}</div></section></>}

        {active==="Buku Kas"&&<div className="cash-page-layout"><PageHeading icon={Wallet} title="Buku Kas" description="Catatan pemasukan dan pengeluaran kas RT"/>
          <section className="cash-overview">
            <article className="cash-balance-feature">
              <div className="cash-balance-copy"><span>Saldo Akhir</span><strong>{money(balance)}</strong><small>Saldo kas tersedia</small></div>
              <div className="cash-balance-icon"><Wallet size={29}/></div>
            </article>
            <div className="cash-mini-stats">
              <article className="cash-mini-stat cash-opening"><span className="cash-mini-icon"><Wallet size={19}/></span><span className="cash-mini-label">Saldo Awal</span><b data-amount-length={money(opening).length}>{money(opening)}</b></article>
              <article className="cash-mini-stat cash-income"><span className="cash-mini-icon"><TransactionTypeIcon type="pemasukan" size="sm"/></span><span className="cash-mini-label">Pemasukan</span><b data-amount-length={money(totalIncome).length}>{money(totalIncome)}</b></article>
              <article className="cash-mini-stat cash-expense"><span className="cash-mini-icon"><TransactionTypeIcon type="pengeluaran" size="sm"/></span><span className="cash-mini-label">Pengeluaran</span><b data-amount-length={money(totalExpense).length}>{money(totalExpense)}</b></article>
            </div>
          </section>
          <button type="button" className={`cash-add-trigger ${cashFormOpen?"is-open":""}`} onClick={()=>setCashFormOpen(!cashFormOpen)}>
            {cashFormOpen?<X size={19}/>:<Plus size={20}/>} {cashFormOpen?"Tutup Form":"Catat Transaksi"}
          </button>
          {cashFormOpen&&<section className="panel cash-entry-panel"><div className="panel-heading"><div><h3>Catat Transaksi Kas</h3><p>Gunakan kategori yang sudah ditetapkan Super Admin.</p></div></div><form className="data-form" onSubmit={recordCash}><label><span>Kategori <i className="required-indicator">*</i></span><select required value={cashForm.categoryId} onChange={e=>setCashForm({...cashForm,categoryId:e.target.value})}><option value="">Pilih kategori</option>{categories.filter(c=>c.aktif&&(c.jenis_transaksi!=="saldo_awal"||role==="super_admin")).map(c=><option key={c.id} value={c.id}>{c.nama_kategori}</option>)}</select></label><label><span>Nominal <i className="required-indicator">*</i></span><input required type="number" min="1" value={cashForm.amount} onChange={e=>setCashForm({...cashForm,amount:e.target.value})}/></label><label><span>Tanggal <i className="required-indicator">*</i></span><input required type="date" value={cashForm.date} onChange={e=>setCashForm({...cashForm,date:e.target.value})}/></label><label>Metode<select value={cashForm.method} onChange={e=>setCashForm({...cashForm,method:e.target.value})}><option value="tunai">Tunai</option><option value="qris">QRIS</option><option value="transfer">Transfer</option></select></label><label className="wide"><span>Keterangan <i className="required-indicator">*</i></span><input required value={cashForm.note} onChange={e=>setCashForm({...cashForm,note:e.target.value})}/></label><div className="form-actions"><button className="primary-small"><CheckCircle2 size={15}/> Simpan Transaksi</button></div></form></section>}
          <CashCategoryBreakdown cash={cash} categories={categories}/>
          <section className="panel cash-ledger-panel"><div className="panel-heading"><div><h3>Mutasi Buku Kas</h3><p>Menampilkan {filteredCash.length} dari {cash.length} transaksi.</p></div><button className="secondary-button cash-export-button" onClick={exportCashCSV}><Download size={14}/> Ekspor CSV</button></div><div className="cash-filter-toolbar"><div className="cash-search-row"><div className="search-box"><Search size={16}/><input value={cashSearch} onChange={e=>setCashSearch(e.target.value)} placeholder="Cari transaksi..."/></div><button type="button" className={`cash-filter-toggle ${cashFiltersOpen?"is-active":""}`} aria-label="Tampilkan filter transaksi" aria-expanded={cashFiltersOpen} onClick={()=>setCashFiltersOpen(!cashFiltersOpen)}><Filter size={17}/></button></div>{cashFiltersOpen&&<div className="cash-filter-fields"><select aria-label="Filter jenis transaksi" value={cashTypeFilter} onChange={e=>{setCashTypeFilter(e.target.value);setCashCategoryFilter("semua");}}><option value="semua">Semua jenis</option><option value="pemasukan">Pemasukan</option><option value="pengeluaran">Pengeluaran</option></select><select aria-label="Filter kategori transaksi" value={cashCategoryFilter} onChange={e=>setCashCategoryFilter(e.target.value)}><option value="semua">Semua kategori</option>{categories.filter(cat=>cashTypeFilter==="semua"||cat.jenis_transaksi===cashTypeFilter).map(cat=><option key={cat.id} value={String(cat.id)}>{cat.nama_kategori}</option>)}</select></div>}</div><div className="desktop-record-table">{renderTable(["Tanggal","Kategori","Jenis","Keterangan","Nominal","Status"],filteredCash.map(x=><tr key={x.id}><td>{dateID(x.tanggal_transaksi)}</td><td>{categories.find(c=>c.id===x.kategori_id)?.nama_kategori||"—"}</td><td><span className={x.jenis_transaksi==="pengeluaran"?"finance-expense":"finance-income"}>{x.jenis_transaksi==="pengeluaran"?"Pengeluaran":"Pemasukan"}</span></td><td>{cashDisplayDescription(x)}</td><td className={x.jenis_transaksi==="pengeluaran"?"finance-expense":"finance-income"}>{x.jenis_transaksi==="pengeluaran"?"− ":"+ "}{money(x.nominal)}</td><td><span className={`status-pill ${/belum|batal|gagal/i.test(x.status_transaksi)?"payment-unpaid":/lunas|selesai|tercatat/i.test(x.status_transaksi)?"payment-paid":""}`}>{x.status_transaksi}</span></td></tr>))}</div><div className="mobile-record-list cash-mobile-list">{filteredCash.length===0?<p className="muted small">Tidak ada transaksi yang cocok dengan pencarian atau filter.</p>:filteredCash.map(x=><article className="mobile-record-card cash-mobile-card" key={x.id} role="button" tabIndex={0} aria-label={`Lihat detail transaksi ${categories.find(c=>c.id===x.kategori_id)?.nama_kategori||x.jenis_transaksi}, ${money(x.nominal)}`} onClick={()=>setSelectedCashId(x.id)} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();setSelectedCashId(x.id);}}}><TransactionTypeIcon type={x.jenis_transaksi==="pengeluaran"?"pengeluaran":"pemasukan"} size="sm"/><div className="cash-record-content"><div className="mobile-record-head"><b>{categories.find(c=>c.id===x.kategori_id)?.nama_kategori||x.jenis_transaksi}</b><span className={`status-pill ${/belum|batal|gagal/i.test(x.status_transaksi)?"payment-unpaid":/lunas|selesai|tercatat/i.test(x.status_transaksi)?"payment-paid":""}`}>{x.status_transaksi}</span></div><small>{dateID(x.tanggal_transaksi)} · {x.metode_pembayaran||"—"}</small><p className="mobile-record-description">{cashDisplayDescription(x)}</p></div><b className={`cash-record-amount ${x.jenis_transaksi==="pengeluaran"?"finance-expense":"finance-income"}`}>{x.jenis_transaksi==="pengeluaran"?"− ":"+ "}{money(x.nominal)}</b><span className="cash-card-open-hint"><ChevronRight size={15}/></span></article>)}</div></section>
        </div>}
        
        {active==="Pengecualian Iuran"&&<><PageHeading icon={ShieldCheck} title="Pengecualian Iuran" description="Kelola pengecualian tagihan iuran per KK"/><section className="panel exception-page-panel">
          {role==="super_admin"&&<form className="data-form" onSubmit={saveException}>
            <label><span>Kepala Keluarga <i className="required-indicator">*</i></span><select required value={exceptionForm.id_kk} onChange={e=>setExceptionForm({...exceptionForm,id_kk:e.target.value})}><option value="">Pilih KK</option>{families.map(x=><option key={x.id_kk} value={x.id_kk}>{x.nama_kepala_keluarga} · {x.kode_kk||x.id_kk}</option>)}</select></label>
            <label>Jenis Perlakuan<select value={exceptionForm.jenis_perlakuan} onChange={e=>setExceptionForm({...exceptionForm,jenis_perlakuan:e.target.value})}><option value="nominal_khusus">Nominal khusus</option><option value="bebas_iuran">Bebas iuran</option></select></label>
            {exceptionForm.jenis_perlakuan==="nominal_khusus"&&<label><span>Nominal Khusus <i className="required-indicator">*</i></span><input required type="number" min="0" value={exceptionForm.nominal_khusus} onChange={e=>setExceptionForm({...exceptionForm,nominal_khusus:e.target.value})}/></label>}
            <label><span>Berlaku Mulai <i className="required-indicator">*</i></span><input required type="date" min="2026-12-01" value={exceptionForm.berlaku_mulai} onChange={e=>setExceptionForm({...exceptionForm,berlaku_mulai:e.target.value})}/></label>
            <label>Berlaku Sampai (opsional)<input type="date" min={exceptionForm.berlaku_mulai} value={exceptionForm.berlaku_sampai} onChange={e=>setExceptionForm({...exceptionForm,berlaku_sampai:e.target.value})}/></label>
            <label className="wide">Alasan / Catatan<input value={exceptionForm.alasan} onChange={e=>setExceptionForm({...exceptionForm,alasan:e.target.value})} placeholder="Keterangan internal pengurus"/></label>
            <div className="form-actions"><button className="primary-small">Simpan Pengecualian</button></div>
          </form>}
          <div className="cash-filter-toolbar"><div className="search-box"><Search size={15}/><input value={exceptionSearch} onChange={e=>setExceptionSearch(e.target.value)} placeholder="Cari nama / kode KK / alasan"/></div><select aria-label="Filter status pengecualian" value={exceptionStatusFilter} onChange={e=>setExceptionStatusFilter(e.target.value)}><option value="semua">Semua status</option><option value="aktif">Aktif</option><option value="nonaktif">Nonaktif</option></select></div>
          <div className="desktop-record-table">{renderTable(["Kepala Keluarga","Perlakuan","Nominal","Masa Berlaku","Alasan","Status","Aksi"],filteredExceptions.map(x=><tr key={x.id}><td>{familyName(x.id_kk)}</td><td>{x.jenis_perlakuan==="bebas_iuran"?"Bebas iuran":"Nominal khusus"}</td><td>{x.nominal_khusus==null?"—":money(x.nominal_khusus)}</td><td>{dateID(x.berlaku_mulai)} – {dateID(x.berlaku_sampai)}</td><td>{x.alasan||"—"}</td><td><span className={`status-pill exception-status-pill ${x.aktif?"exception-status-active status-active":"exception-status-inactive"}`}>{x.aktif?"Aktif":"Nonaktif"}</span></td><td>{role==="super_admin"&&<button className="text-button" onClick={()=>toggleException(x.id,x.aktif)}>{x.aktif?"Nonaktifkan":"Aktifkan"}</button>}</td></tr>))}</div>
          <div className="mobile-record-list">{filteredExceptions.length===0?<p className="muted small">Tidak ada pengecualian yang cocok.</p>:filteredExceptions.map(x=><article className="mobile-record-card" key={x.id}><div className="mobile-record-head"><b>{familyName(x.id_kk)}</b><span className={`status-pill exception-status-pill ${x.aktif?"exception-status-active":"exception-status-inactive"}`}>{x.aktif?"Aktif":"Nonaktif"}</span></div><small>{x.jenis_perlakuan==="bebas_iuran"?"Bebas iuran":"Nominal khusus"} · {x.nominal_khusus==null?"Tanpa nominal":money(x.nominal_khusus)}</small><div className="mobile-record-meta"><span>Berlaku mulai</span><b>{dateID(x.berlaku_mulai)}</b><span>Berlaku sampai</span><b>{dateID(x.berlaku_sampai)}</b></div><p className="mobile-record-description">{x.alasan||"Tidak ada catatan"}</p>{role==="super_admin"&&<button className="text-button" onClick={()=>toggleException(x.id,x.aktif)}>{x.aktif?"Nonaktifkan":"Aktifkan"}</button>}</article>)}</div></section></>}

        {active==="Laporan"&&<section className="panel report-document">
          <div className="panel-heading no-print report-page-heading page-standard-heading"><div className="report-heading-title"><span className="report-heading-icon"><Activity size={20}/></span><div><h3>Laporan Keuangan RT</h3><p>Ringkasan dan rincian mutasi kas yang tercatat.</p></div></div><div className="report-actions"><select aria-label="Pilih periode laporan" value={reportMonth} onChange={e=>setReportMonth(e.target.value)}><option value="semua">Semua Periode</option>{reportMonths.map(m=><option key={m} value={m}>{new Date(m+"-01T00:00:00").toLocaleDateString("id-ID",{month:"long",year:"numeric"})}</option>)}</select><button className="secondary-button report-pdf-button" onClick={exportReportPdf}><Download size={15}/> Unduh / Bagikan PDF</button></div></div>
          <header className="official-letterhead"><div className="letterhead-mark">RT</div><div><h2>RUKUN TETANGGA {settings?.nomor_rt||"02"} · RUKUN WARGA {settings?.nomor_rw||"03"}</h2><h3>Kelurahan {settings?.nama_kelurahan||"Pabuaran"} · Kecamatan {settings?.nama_kecamatan||"Cibinong"}</h3><p>Kabupaten {settings?.nama_kabupaten_kota||"Bogor"} · Provinsi {settings?.nama_provinsi||"Jawa Barat"}</p><small>Alamat Sekretariat: {formatOfficialAddress(settings?.alamat_sekretariat||"",settings?.nomor_rt||"02",settings?.nomor_rw||"03")}</small></div></header>
          <div className="report-title"><h2>LAPORAN KEUANGAN</h2><p>RT {settings?.nomor_rt||"02"} / RW {settings?.nomor_rw||"03"} · {reportMonth==="semua"?"Seluruh Periode Pencatatan":new Date(reportMonth+"-01T00:00:00").toLocaleDateString("id-ID",{month:"long",year:"numeric"})}</p><small>Tanggal cetak: {new Date().toLocaleDateString("id-ID",{day:"2-digit",month:"long",year:"numeric"})}</small></div>
          <div className="report-grid report-summary-grid"><div><span>Saldo Awal</span><b>{money(reportOpening)}</b></div><div className="report-income-card"><span>Total Pemasukan</span><b>{money(reportIncome)}</b></div><div className="report-expense-card"><span>Total Pengeluaran</span><b>{money(reportExpense)}</b></div><div className="report-balance-card"><span>Saldo Akhir</span><b>{money(reportClosing)}</b></div></div>
          <h3 className="report-section-title">Rincian Pemasukan</h3><div className="desktop-record-table">{renderTable(["Tanggal","Keterangan","Kategori","Jumlah"],reportCash.filter(x=>x.jenis_transaksi==="pemasukan").map(x=><tr key={x.id}><td>{dateID(x.tanggal_transaksi)}</td><td>{cashDisplayDescription(x)}</td><td>{categories.find(c=>c.id===x.kategori_id)?.nama_kategori||"—"}</td><td className="income-text">{money(x.nominal)}</td></tr>))}</div><div className="report-mobile-list">{reportCash.filter(x=>x.jenis_transaksi==="pemasukan").length===0?<p className="muted small">Tidak ada pemasukan pada periode ini.</p>:reportCash.filter(x=>x.jenis_transaksi==="pemasukan").map(x=><article className="report-mobile-row" key={x.id}><div><b>{cashDisplayDescription(x)}</b><small>{dateID(x.tanggal_transaksi)} · {categories.find(c=>c.id===x.kategori_id)?.nama_kategori||"—"}</small></div><strong className="income-text">{money(x.nominal)}</strong></article>)}</div>
          <h3 className="report-section-title">Rincian Pengeluaran</h3><div className="desktop-record-table">{renderTable(["Tanggal","Keterangan","Kategori","Jumlah"],reportCash.filter(x=>x.jenis_transaksi==="pengeluaran").map(x=><tr key={x.id}><td>{dateID(x.tanggal_transaksi)}</td><td>{cashDisplayDescription(x)}</td><td>{categories.find(c=>c.id===x.kategori_id)?.nama_kategori||"—"}</td><td className="negative">{money(x.nominal)}</td></tr>))}</div><div className="report-mobile-list">{reportCash.filter(x=>x.jenis_transaksi==="pengeluaran").length===0?<p className="muted small">Tidak ada pengeluaran pada periode ini.</p>:reportCash.filter(x=>x.jenis_transaksi==="pengeluaran").map(x=><article className="report-mobile-row" key={x.id}><div><b>{cashDisplayDescription(x)}</b><small>{dateID(x.tanggal_transaksi)} · {categories.find(c=>c.id===x.kategori_id)?.nama_kategori||"—"}</small></div><strong className="negative">{money(x.nominal)}</strong></article>)}</div>
          <div className="report-recap"><h3>Rekapitulasi Keuangan</h3><div><span>Saldo Awal</span><b>{money(reportOpening)}</b></div><div><span>Total Pemasukan</span><b className="income-text">{money(reportIncome)}</b></div><div><span>Total Pengeluaran</span><b className="negative">{money(reportExpense)}</b></div><div className="report-final-balance"><span>Saldo Akhir</span><b>{money(reportClosing)}</b></div></div>
          <p className="report-note">Saldo akhir merupakan saldo awal ditambah total pemasukan dan dikurangi total pengeluaran. Seluruh rincian diambil dari Buku Kas dengan status transaksi tercatat.</p>
          <div className="report-signatures"><div><span>Mengetahui,</span><b>Ketua RT {settings?.nomor_rt||"02"}</b><i>{officers.find(o=>o.jabatan==="Ketua RT")?.nama_petugas||"____________________"}</i></div><div><span>Bendahara,</span><b>RT {settings?.nomor_rt||"02"} / RW {settings?.nomor_rw||"03"}</b><i>{officers.find(o=>o.jabatan==="Bendahara")?.nama_petugas||"____________________"}</i></div></div>
          <p className="muted small no-print report-source-note">Data laporan ditarik langsung dari Supabase. Nilai saldo akhir mengikuti akumulasi transaksi tercatat hingga periode yang dipilih.</p></section>}

        {active==="Profil Akun"&&<section className="account-page"><PageHeading icon={UserRound} title="Profil Akun" description="Kelola informasi profil yang ditampilkan pada portal."/><div className="panel account-profile-panel"><div className="account-profile-summary"><div className="account-profile-avatar">{role==="super_admin"?"SA":"AD"}</div><div><h3>{accountName||"Pengurus"}</h3><p>{role==="super_admin"?"Super Admin":"Admin / Petugas"}</p></div></div><form className="data-form" onSubmit={saveMyProfile}><label><span>Nama Lengkap <i className="required-indicator">*</i></span><input required maxLength={100} value={profileNameDraft} onChange={e=>setProfileNameDraft(e.target.value)} placeholder="Masukkan nama lengkap"/></label><div className="form-actions"><button className="primary-small" disabled={profileSaving}>{profileSaving?"Menyimpan…":"Simpan Profil"}</button></div></form></div></section>}
        {active==="Peran & Akses"&&<section className="account-page"><PageHeading icon={ShieldCheck} title="Peran & Akses" description="Informasi peran dan kewenangan akun Anda di Portal Digital RT."/><div className="panel account-access-panel"><div className="account-profile-summary"><div className="account-profile-avatar"><ShieldCheck size={24}/></div><div><h3>{role==="super_admin"?"Super Admin":"Admin / Petugas"}</h3><p>Peran akun yang terdeteksi saat ini</p></div><span className="account-active-pill">Aktif</span></div><div className="account-access-note"><b>{role==="super_admin"?"Akses pengelolaan penuh":"Akses pengelolaan sesuai penugasan"}</b><p>{role==="super_admin"?"Akun Super Admin memiliki kewenangan untuk mengelola konfigurasi portal dan administrasi pengurus.":"Akses Admin/Petugas mengikuti peran dan kebijakan yang ditetapkan pada sistem. Fitur yang dapat digunakan akan mengikuti izin akun."}</p></div><div className="account-access-footnote"><Info size={16}/> Informasi ini bersifat penjelasan. Hak akses aktual tetap ditentukan oleh sistem keamanan portal.</div></div></section>}
        {active==="Pengaturan"&&<><PageHeading icon={Settings} title="Pengaturan" description="Kelola identitas dan konfigurasi portal RT"/><details className="panel settings-accordion"><summary className="settings-accordion-head"><span className="settings-accordion-icon"><UserRound size={18}/></span><div><h3>Profil Anda</h3><p>Atur nama yang ditampilkan saat kamu masuk ke portal.</p></div><span className="settings-accordion-chevron">⌄</span></summary><form className="data-form" onSubmit={saveMyProfile}><label><span>Nama Lengkap <i className="required-indicator">*</i></span><input required maxLength={100} value={profileNameDraft} onChange={e=>setProfileNameDraft(e.target.value)} placeholder="Masukkan nama lengkap"/></label><div className="form-actions"><button className="primary-small" disabled={profileSaving}>{profileSaving?"Menyimpan…":"Simpan Profil"}</button></div></form></details>
          {role==="super_admin"&&<details className="panel settings-accordion"><summary className="settings-accordion-head"><span className="settings-accordion-icon"><ShieldCheck size={18}/></span><div><h3>Akun Pengurus</h3><p>Buat akun Admin/Petugas dan atur akses masuk. Akun Super Admin tidak dapat diubah dari bagian ini.</p></div><span className="settings-accordion-chevron">⌄</span></summary>
            <div className="settings-accordion-content"><div className="settings-inline-action"><button type="button" className="secondary-button" onClick={loadAdminUsers}>Muat Akun</button></div><form className="data-form" onSubmit={createAdmin}>
              <label><span>Nama Lengkap <i className="required-indicator">*</i></span><input required value={adminForm.nama_lengkap} onChange={e=>setAdminForm({...adminForm,nama_lengkap:e.target.value})} placeholder="Nama petugas"/></label>
              <label><span>Email Login <i className="required-indicator">*</i></span><input required type="email" value={adminForm.email} onChange={e=>setAdminForm({...adminForm,email:e.target.value})} placeholder="petugas@email.com"/></label>
              <label><span>Kata Sandi Awal <i className="required-indicator">*</i></span><input required type="password" minLength={8} value={adminForm.password} onChange={e=>setAdminForm({...adminForm,password:e.target.value})} placeholder="Minimal 8 karakter"/></label>
              <div className="form-actions"><button className="primary-small" disabled={adminBusy}>{adminBusy?"Menyimpan…":"Buat Akun Admin"}</button></div>
            </form>
            <div className="cash-filter-toolbar"><div className="search-box"><Search size={15}/><input value={adminSearch} onChange={e=>setAdminSearch(e.target.value)} placeholder="Cari nama, email, atau peran akun"/></div><span className="muted small">{filteredAdminUsers.length} akun</span></div>
            <div className="desktop-record-table">{renderTable(["Nama","Email","Peran","Tanggal Dibuat","Status","Aksi"],filteredAdminUsers.map(u=><tr key={u.id}><td>{u.nama||"—"}</td><td>{u.email||"—"}</td><td>{u.role==="tanpa_role"?"Belum diberi akses":u.role}</td><td>{u.created_at?dateID(u.created_at):"—"}</td><td><span className={`status-pill settings-status-pill ${u.aktif?"settings-status-active":"settings-status-inactive"}`}>{u.aktif?"Aktif":"Nonaktif"}</span></td><td>{u.role==="admin"&&u.aktif?<><button className="text-button" onClick={()=>resetAdminPassword(u.id)}>Ubah sandi</button><button className="text-button danger-text" onClick={()=>toggleAdminUser(u.id,false)}>Nonaktifkan</button></>:u.role==="admin"&&!u.aktif?<button className="text-button" onClick={()=>toggleAdminUser(u.id,true)}>Aktifkan</button>:<span className="muted small">{u.role==="tanpa_role"?"Tidak memiliki akses":"Dilindungi"}</span>}</td></tr>))}</div>
            <div className="mobile-record-list">{filteredAdminUsers.length===0?<p className="muted small">Tidak ada akun yang cocok.</p>:filteredAdminUsers.map(u=><article className="mobile-record-card" key={u.id}><div className="mobile-record-head"><b>{u.nama||"Tanpa nama"}</b><span className={`status-pill settings-status-pill ${u.aktif?"settings-status-active":"settings-status-inactive"}`}>{u.aktif?"Aktif":"Nonaktif"}</span></div><small>{u.email||"Email tidak tersedia"} · {u.role==="tanpa_role"?"Belum diberi akses":u.role}</small><div className="mobile-record-meta"><span>Dibuat</span><b>{u.created_at?dateID(u.created_at):"—"}</b></div>{u.role==="admin"&&u.aktif?<div className="form-actions"><button className="text-button" onClick={()=>resetAdminPassword(u.id)}>Ubah sandi</button><button className="text-button danger-text" onClick={()=>toggleAdminUser(u.id,false)}>Nonaktifkan</button></div>:u.role==="admin"&&!u.aktif?<button className="text-button" onClick={()=>toggleAdminUser(u.id,true)}>Aktifkan</button>:<span className="muted small">{u.role==="tanpa_role"?"Tidak memiliki akses":"Akun dilindungi"}</span>}</article>)}</div></div></details>}
          <details className="panel settings-accordion"><summary className="settings-accordion-head"><span className="settings-accordion-icon"><Landmark size={18}/></span><div><h3>Identitas RT & Pengurus</h3><p>Informasi wilayah dan susunan pengurus RT. Super Admin dapat mengubah data di bagian ini.</p></div><span className="settings-accordion-chevron">⌄</span></summary>
            <div className="settings-accordion-content"><h4>Informasi Wilayah</h4><div className="report-grid">{[["RT",settings?.nomor_rt],["RW",settings?.nomor_rw],["Kelurahan",settings?.nama_kelurahan],["Kecamatan",settings?.nama_kecamatan],["Kabupaten/Kota",settings?.nama_kabupaten_kota],["Provinsi",settings?.nama_provinsi],["Alamat Sekretariat",settings?.alamat_sekretariat]].map(([k,v])=><div key={k}><span>{k}</span><b>{v||"Belum diatur"}</b></div>)}</div><h4>Susunan Pengurus</h4>{renderTable(["Jabatan","Nama","No. HP"],officers.map(o=><tr key={o.id}><td>{o.jabatan}</td><td>{o.nama_petugas}</td><td>{o.no_hp||"—"}</td></tr>))}</div>
            {role==="super_admin"&&<><div className="settings-accordion-content"><h4>Edit Informasi</h4></div><form className="data-form" onSubmit={saveSettings}>
              <label><span>Nomor RT <i className="required-indicator">*</i></span><input required value={settingsForm.nomor_rt} onChange={e=>setSettingsForm({...settingsForm,nomor_rt:e.target.value})}/></label>
              <label><span>Nomor RW <i className="required-indicator">*</i></span><input required value={settingsForm.nomor_rw} onChange={e=>setSettingsForm({...settingsForm,nomor_rw:e.target.value})}/></label>
              <label><span>Kelurahan <i className="required-indicator">*</i></span><input required value={settingsForm.nama_kelurahan} onChange={e=>setSettingsForm({...settingsForm,nama_kelurahan:e.target.value})}/></label>
              <label><span>Kecamatan <i className="required-indicator">*</i></span><input required value={settingsForm.nama_kecamatan} onChange={e=>setSettingsForm({...settingsForm,nama_kecamatan:e.target.value})}/></label>
              <label><span>Kabupaten/Kota <i className="required-indicator">*</i></span><input required value={settingsForm.nama_kabupaten_kota} onChange={e=>setSettingsForm({...settingsForm,nama_kabupaten_kota:e.target.value})}/></label>
              <label><span>Provinsi <i className="required-indicator">*</i></span><input required value={settingsForm.nama_provinsi} onChange={e=>setSettingsForm({...settingsForm,nama_provinsi:e.target.value})}/></label>
              <label className="wide">Alamat Sekretariat<input value={settingsForm.alamat_sekretariat} onChange={e=>setSettingsForm({...settingsForm,alamat_sekretariat:e.target.value})}/></label>
              <label>Ketua RT<input value={officerForm.ketua} onChange={e=>setOfficerForm({...officerForm,ketua:e.target.value})}/></label>
              <label>Bendahara<input value={officerForm.bendahara} onChange={e=>setOfficerForm({...officerForm,bendahara:e.target.value})}/></label>
              <label>Sekretaris<input value={officerForm.sekretaris} onChange={e=>setOfficerForm({...officerForm,sekretaris:e.target.value})}/></label>
              <div className="form-actions"><button className="primary-small">Simpan Pengaturan</button></div>
            </form></>}</details></> }
        {selectedBillId!==null&&(()=>{const item=bills.find(b=>b.id===selectedBillId);if(!item)return null;const period=periods.find(p=>p.id===item.periode_iuran_id);const family=families.find(f=>f.id_kk===item.id_kk);const paid=paidByBill[item.id]||0;const remaining=remainingForBill(item);const isOverdue=remaining>0&&Boolean(item.tanggal_jatuh_tempo)&&item.tanggal_jatuh_tempo!<jakartaToday;const status=remaining===0?"Lunas":paid>0?"Bayar sebagian":isOverdue?"Terlambat":"Belum bayar";const history=payments.filter(p=>p.tagihan_iuran_id===item.id).sort((a,b)=>b.tanggal_bayar.localeCompare(a.tanggal_bayar));const shareBillingDetail=()=>{const lines=["RINCIAN TAGIHAN IURAN RT 02 RW 03","Kepala Keluarga: "+(family?.nama_kepala_keluarga||"Keluarga"),"Kode KK: "+(family?.kode_kk||String(item.id_kk)),"Periode: "+(period?.nama_periode||"—"),"Status: "+status,"Nominal tagihan: "+money(item.nominal_tagihan),"Total pembayaran: "+money(paid),"Sisa tagihan: "+money(remaining),"","RIWAYAT PEMBAYARAN",...(history.length?history.map(p=>dateID(p.tanggal_bayar)+" · "+(p.metode_pembayaran||"—")+" · "+money(p.nominal_bayar)+" · "+(p.nomor_bukti||"Tanpa nomor bukti")):["Belum ada pembayaran tercatat."]),"","Informasi ini berasal dari Portal Digital RT 02 RW 03."].join("\n");window.open("https://wa.me/?text="+encodeURIComponent(lines),"_blank","noopener,noreferrer");};return <div className="cash-detail-backdrop billing-detail-backdrop" role="presentation" onClick={()=>setSelectedBillId(null)}><section className="cash-detail-sheet billing-detail-sheet billing-detail-compact" role="dialog" aria-modal="true" aria-labelledby="billing-detail-title" onClick={e=>e.stopPropagation()}><div className="cash-detail-heading billing-detail-topbar"><div><span>Rincian Iuran &amp; Tagihan</span><h3 id="billing-detail-title">Detail Tagihan</h3></div><button type="button" className="cash-detail-close" aria-label="Tutup detail tagihan" onClick={()=>setSelectedBillId(null)}><X size={19}/></button></div><div className="billing-detail-scroll"><div className="billing-detail-person billing-detail-person-compact"><span className="billing-family-avatar">{(family?.nama_kepala_keluarga||"K").trim().split(/\s+/).slice(0,2).map(x=>x[0]).join("").toUpperCase()}</span><div><b>{family?.nama_kepala_keluarga||"Keluarga"}</b><small>{family?.kode_kk||"KK "+item.id_kk} · {period?.nama_periode||"Periode"}</small></div><span className={"status-pill "+(status==="Lunas"?"payment-paid":status==="Bayar sebagian"?"payment-partial":"payment-unpaid")}>{status}</span></div><div className="billing-detail-total billing-detail-total-blue"><span className="billing-detail-icon"><ReceiptText size={21}/></span><div><small>Total Tagihan</small><strong>{money(item.nominal_tagihan)}</strong></div></div><div className="cash-detail-rows billing-detail-rows billing-detail-rows-compact"><div><span><CalendarDays size={14}/> Periode Iuran</span><b>{period?.nama_periode||"—"}</b></div><div><span><Clock3 size={14}/> Tanggal Jatuh Tempo</span><b>{dateID(item.tanggal_jatuh_tempo)}</b></div><div><span><Coins size={14}/> Nominal Tagihan</span><b>{money(item.nominal_tagihan)}</b></div><div><span><WalletCards size={14}/> Total Pembayaran</span><b className="payment-paid-text">{money(paid)}</b></div><div><span><ReceiptText size={14}/> Sisa Tagihan</span><b className={remaining>0?"payment-unpaid-text":""}>{money(remaining)}</b></div><div><span><BadgeCheck size={14}/> Status Pembayaran</span><b>{status}</b></div></div><div className="billing-detail-history billing-detail-history-compact"><h4><Clock3 size={15}/> Riwayat Pembayaran ({history.length})</h4>{history.length===0?<p>Belum ada pembayaran tercatat.</p>:history.map(p=><div className="billing-detail-payment" key={p.id}><span><b>{dateID(p.tanggal_bayar)}</b><small>{p.metode_pembayaran||"—"} · {p.nomor_bukti||"Tanpa nomor bukti"}</small></span><strong>{money(p.nominal_bayar)}</strong></div>)}</div></div><div className="billing-detail-footer">{status==="Lunas"&&history.length>0?<><button type="button" className="billing-download-receipt" onClick={()=>openPaymentReceipt(history[0])}><Download size={16}/> Unduh Kwitansi</button><button type="button" className="billing-share-whatsapp" onClick={shareBillingDetail}><MessageCircle size={16}/> Bagikan WhatsApp</button></>:<button type="button" className="cash-detail-done" onClick={()=>setSelectedBillId(null)}>Tutup</button>}</div></section></div>;})()}{selectedCashId!==null&&(()=>{const item=cash.find(x=>x.id===selectedCashId);if(!item)return null;const category=categories.find(c=>c.id===item.kategori_id);const expense=item.jenis_transaksi==="pengeluaran";const paymentInfo=cashPaymentInfo(item);return <div className="cash-detail-backdrop" role="presentation" onClick={()=>setSelectedCashId(null)}><section className="cash-detail-sheet" role="dialog" aria-modal="true" aria-labelledby="cash-detail-title" onClick={e=>e.stopPropagation()}><div className="cash-detail-handle"/><div className="cash-detail-heading"><div><span>Mutasi Buku Kas</span><h3 id="cash-detail-title">Detail Transaksi</h3></div><button type="button" className="cash-detail-close" aria-label="Tutup detail" onClick={()=>setSelectedCashId(null)}><X size={19}/></button></div><div className="cash-detail-amount-block"><TransactionTypeIcon type={expense?"pengeluaran":"pemasukan"} size="lg"/><strong className={expense?"finance-expense":"finance-income"}>{expense?"− ":"+ "}{money(item.nominal)}</strong><span className={`status-pill ${/belum|batal|gagal/i.test(item.status_transaksi)?"payment-unpaid":"payment-paid"}`}>{item.status_transaksi}</span><small>{expense?"Pengeluaran":"Pemasukan"}</small></div><div className="cash-detail-rows"><div><span>Kategori dana</span><b>{category?.nama_kategori||"—"}</b></div><div><span>Tanggal transaksi</span><b>{dateID(item.tanggal_transaksi)}</b></div><div><span>Metode pembayaran</span><b>{item.metode_pembayaran||"—"}</b></div><div><span>Jenis transaksi</span><b>{expense?"Pengeluaran":"Pemasukan"}</b></div>{paymentInfo&&<><div><span>Kepala keluarga</span><b>{paymentInfo.family.nama_kepala_keluarga}</b></div><div><span>Kode KK</span><b>{paymentInfo.family.kode_kk}</b></div><div className="cash-detail-payment-items"><span>Rincian iuran ({paymentInfo.details.length})</span><div>{paymentInfo.details.map((detail,index)=><div className="cash-detail-payment-item" key={index}><b>{detail.label}</b><strong>{money(detail.amount)}</strong></div>)}</div></div><div><span>Nomor kwitansi</span><b>{paymentInfo.receipt||"—"}</b></div></>}{!paymentInfo&&<div><span>Keterangan</span><b className="cash-detail-description">{item.keterangan||"Tanpa keterangan"}</b></div>}</div><button type="button" className="cash-detail-done" onClick={()=>setSelectedCashId(null)}>Tutup</button></section></div>;})()}<footer>Portal Digital RT 02 RW 03 <span>·</span> Sistem administrasi dan keuangan RT</footer>
      </div>
    </main>
    <nav className="mobile-bottom-nav" aria-label="Navigasi utama">
      {[
        ["Dashboard",Home,"Beranda"],
        ["Data Keluarga",Users,"Keluarga"],
        ["Iuran & Tagihan",FileText,"Iuran"],
        ["Pembayaran",Wallet,"Bayar"]
      ].map(([target,Icon,label]:any)=><button key={target} className={active===target?"active":""} onClick={()=>{setActive(target);setSearch("");setSidebarOpen(false);}}><Icon size={19}/><span>{label}</span></button>)}
      <button className={active==="Lainnya"||!["Dashboard","Data Keluarga","Iuran & Tagihan","Pembayaran"].includes(active)?"active":""} onClick={()=>{setActive("Lainnya");setSidebarOpen(false);}}><Layers size={19}/><span>Lainnya</span></button>
    </nav>
  </div>;
}
export default App;