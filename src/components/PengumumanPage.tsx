import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, Archive, CalendarDays, Clock3, Edit3, FileText, MapPin, Megaphone, Plus, Printer, Search, Send, Tag, Trash2, UserRound, Save } from "lucide-react";
import { supabase } from "../lib/supabase";
import { PageHeading } from "./PageHeading";
import "./PengumumanPage.css";

type Announcement = {
  id: number;
  judul: string;
  kategori: string;
  penanggung_jawab: string;
  tanggal: string;
  waktu: string;
  lokasi: string;
  isi: string;
  status: "diterbitkan" | "arsip" | string;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

type FormState = Omit<Announcement, "id" | "created_by" | "created_at" | "updated_at" | "status">;
const emptyForm: FormState = {
  judul: "", kategori: "Pengumuman", penanggung_jawab: "",
  tanggal: "", waktu: "", lokasi: "", isi: "",
};

const categories = ["Pengumuman", "Kegiatan", "Pemberitahuan", "Informasi", "Darurat"];

function displayDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeZone: "UTC" })
    .format(new Date(value + "T00:00:00Z"));
}

export function PengumumanPage() {
  const [items, setItems] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"semua" | "diterbitkan" | "arsip">("semua");
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [printItem, setPrintItem] = useState<Announcement | null>(null);
  const closePrint = useCallback(() => setPrintItem(null), []);

  const loadAnnouncements = useCallback(async () => {
    if (!supabase) {
      setError("Koneksi database belum tersedia.");
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const { data, error: loadError } = await supabase
        .from("pengumuman_rt")
        .select("id,judul,kategori,penanggung_jawab,tanggal,waktu,lokasi,isi,status,created_by,created_at,updated_at")
        .order("created_at", { ascending: false });
      if (loadError) throw loadError;
      setItems((data || []) as Announcement[]);
      setError("");
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Gagal memuat pengumuman. Silakan coba lagi.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void loadAnnouncements(); }, [loadAnnouncements]);

  const visibleItems = useMemo(() => items.filter((item) => {
    const matchesFilter = filter === "semua" || item.status === filter;
    const haystack = [item.judul, item.kategori, item.isi, item.lokasi].join(" ").toLowerCase();
    return matchesFilter && haystack.includes(query.trim().toLowerCase());
  }), [items, filter, query]);

  function openCreate() {
    setEditingId(null);
    setForm(emptyForm);
    setFormOpen(true);
  }

  function openEdit(item: Announcement) {
    setEditingId(item.id);
    setForm({
      judul: item.judul,
      kategori: item.kategori,
      penanggung_jawab: item.penanggung_jawab,
      tanggal: item.tanggal,
      waktu: item.waktu,
      lokasi: item.lokasi,
      isi: item.isi,
    });
    setFormOpen(true);
  }

  async function saveAnnouncement(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || saving) return;
    setSaving(true);
    setError("");
    try {
      const payload = {
        ...form,
        status: "diterbitkan",
      };
      if (editingId === null) {
        const { data: authData, error: authError } = await supabase.auth.getUser();
        if (authError) throw authError;
        const { error: insertError } = await supabase.from("pengumuman_rt").insert({
          ...payload,
          created_by: authData.user?.id ?? null,
        });
        if (insertError) throw insertError;
      } else {
        const { error: updateError } = await supabase
          .from("pengumuman_rt")
          .update(payload)
          .eq("id", editingId);
        if (updateError) throw updateError;
      }
      setFormOpen(false);
      setEditingId(null);
      setForm(emptyForm);
      await loadAnnouncements();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Gagal menyimpan pengumuman. Silakan coba lagi.");
    } finally {
      setSaving(false);
    }
  }

  async function updateStatus(item: Announcement, status: "diterbitkan" | "arsip") {
    if (!supabase) return;
    try {
      const { error: updateError } = await supabase
        .from("pengumuman_rt")
        .update({ status })
        .eq("id", item.id);
      if (updateError) throw updateError;
      await loadAnnouncements();
    } catch (statusError) {
      setError(statusError instanceof Error ? statusError.message : "Gagal memperbarui status pengumuman.");
    }
  }

  async function deleteAnnouncement(item: Announcement) {
    if (!supabase || !window.confirm(`Hapus pengumuman "${item.judul}"? Tindakan ini tidak dapat dibatalkan.`)) return;
    try {
      const { error: deleteError } = await supabase
        .from("pengumuman_rt")
        .delete()
        .eq("id", item.id);
      if (deleteError) throw deleteError;
      await loadAnnouncements();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Gagal menghapus pengumuman.");
    }
  }

  return (
    <section className="announcement-page">

      {formOpen ? (
        <section className="announcement-editor-page" aria-labelledby="announcement-form-title">
          <div className="announcement-editor-heading">
            <button type="button" className="announcement-back-button" onClick={() => { setFormOpen(false); setEditingId(null); setForm(emptyForm); }}>
              <ArrowLeft size={17} /> Kembali ke Pengumuman
            </button>
            <div className="announcement-modal-heading">
              <span className="announcement-modal-heading-icon"><Megaphone size={22} /></span>
              <div>
                <h2 id="announcement-form-title">{editingId === null ? "Buat Pengumuman" : "Edit Pengumuman"}</h2>
                <p>Lengkapi informasi pengumuman berikut. Pengumuman akan langsung diterbitkan setelah disimpan.</p>
              </div>
            </div>
          </div>
          {error && <p className="announcement-error" role="alert">{error}</p>}
          <form className="announcement-form portal-form-system" onSubmit={saveAnnouncement}>
            <label className="wide">
              <span className="family-field-label">Judul Pengumuman <i className="required-indicator">*</i></span>
              <span className="family-field-control"><FileText size={18} /><input required maxLength={160} value={form.judul} onChange={(event) => setForm({ ...form, judul: event.target.value })} /></span>
            </label>
            <label className="wide">
              <span className="family-field-label">Kategori</span>
              <span className="family-field-control"><Tag size={18} /><select value={form.kategori} onChange={(event) => setForm({ ...form, kategori: event.target.value })}>{categories.map((category) => <option key={category}>{category}</option>)}</select></span>
            </label>
            <div className="announcement-form-grid announcement-form-schedule-grid">
              <label>
                <span className="family-field-label">Tanggal / Waktu (opsional)</span>
                <span className="announcement-schedule-controls">
                  <span className="family-field-control"><CalendarDays size={18} /><input aria-label="Tanggal" type="date" value={form.tanggal} onChange={(event) => setForm({ ...form, tanggal: event.target.value })} /></span>
                  <span className="family-field-control"><Clock3 size={18} /><input aria-label="Waktu" value={form.waktu} onChange={(event) => setForm({ ...form, waktu: event.target.value })} /></span>
                </span>
              </label>
              <label>
                <span className="family-field-label">Penanggung Jawab</span>
                <span className="family-field-control"><UserRound size={18} /><input maxLength={120} value={form.penanggung_jawab} onChange={(event) => setForm({ ...form, penanggung_jawab: event.target.value })} /></span>
              </label>
            </div>
            <label className="wide">
              <span className="family-field-label">Lokasi (opsional)</span>
              <span className="family-field-control"><MapPin size={18} /><input maxLength={180} value={form.lokasi} onChange={(event) => setForm({ ...form, lokasi: event.target.value })} /></span>
            </label>
            <label className="wide">
              <span className="family-field-label">Isi Pengumuman <i className="required-indicator">*</i></span>
              <span className="family-field-control announcement-textarea-control"><FileText size={18} /><textarea required rows={8} maxLength={5000} value={form.isi} onChange={(event) => setForm({ ...form, isi: event.target.value })} /></span>
            </label>
            <footer className="announcement-editor-actions">
              <button type="button" className="announcement-editor-cancel" onClick={() => { setFormOpen(false); setEditingId(null); setForm(emptyForm); }}>Batal</button>
              <button type="submit" className="announcement-primary" disabled={saving}><Save size={16} />{saving ? "Menyimpan..." : editingId === null ? "Terbitkan Pengumuman" : "Simpan Perubahan"}</button>
            </footer>
          </form>
        </section>
      ) : (
        <>
      <PageHeading icon={Megaphone} title="Pengumuman" description="Kelola informasi dan pengumuman resmi pengurus RT." />
      <div className="announcement-toolbar">
        <div className="announcement-search">
          <Search size={17} />
          <input aria-label="Cari pengumuman" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari pengumuman..." />
        </div>
        <button type="button" className="announcement-primary" onClick={openCreate}><Plus size={17} /> Buat Pengumuman</button>
      </div>

      <div className="announcement-filters" role="group" aria-label="Filter pengumuman">
        {(["semua", "diterbitkan", "arsip"] as const).map((value) => (
          <button type="button" key={value} className={filter === value ? "active" : ""} onClick={() => setFilter(value)}>
            {value === "semua" ? "Semua" : value === "diterbitkan" ? "Diterbitkan" : "Arsip"}
          </button>
        ))}
        <span>{visibleItems.length} pengumuman</span>
      </div>

      {error && <p className="announcement-error" role="alert">{error}</p>}
      {loading ? <div className="announcement-empty">Memuat pengumuman...</div> :
        visibleItems.length === 0 ? (
          <div className="announcement-empty">
            <span><Megaphone size={25} /></span>
            <b>{query || filter !== "semua" ? "Pengumuman tidak ditemukan" : "Belum ada pengumuman"}</b>
            <p>{query || filter !== "semua" ? "Coba ubah kata kunci atau filter." : "Buat pengumuman pertama untuk menyampaikan informasi RT."}</p>
            
          </div>
        ) : (
          <div className="announcement-list">
            {visibleItems.map((item) => (
              <article className="announcement-card" key={item.id}>
                <div className="announcement-card-top">
                  <span className="announcement-category">{item.kategori}</span>
                  <span className={item.status === "diterbitkan" ? "announcement-status published" : "announcement-status archived"}>
                    {item.status === "diterbitkan" ? "Diterbitkan" : "Arsip"}
                  </span>
                </div>
                <h3>{item.judul}</h3>
                <p className="announcement-body">{item.isi}</p>
                <div className="announcement-meta">
                  {item.tanggal && <span><CalendarDays size={15} /> {displayDate(item.tanggal)}{item.waktu ? ` · ${item.waktu}` : ""}</span>}
                  {item.lokasi && <span><MapPin size={15} /> {item.lokasi}</span>}
                </div>
                <div className="announcement-owner">Penanggung jawab: {item.penanggung_jawab}</div>
                <div className="announcement-actions">
                  <button type="button" onClick={() => setPrintItem(item)}><Printer size={15} /> Cetak Surat</button>
                  <button type="button" onClick={() => openEdit(item)}><Edit3 size={15} /> Edit</button>
                  {item.status === "diterbitkan"
                    ? <button type="button" onClick={() => void updateStatus(item, "arsip")}><Archive size={15} /> Arsipkan</button>
                    : <button type="button" onClick={() => void updateStatus(item, "diterbitkan")}><Send size={15} /> Terbitkan</button>}
                  <button type="button" className="danger" onClick={() => void deleteAnnouncement(item)}><Trash2 size={15} /> Hapus</button>
                </div>
              </article>
            ))}
          </div>
        )
      }


        </>
      )}
      {printItem && <AnnouncementPrintDocument item={printItem} sequence={String(items.filter((entry) => new Date(entry.created_at).getFullYear() === new Date(printItem.created_at).getFullYear() && entry.created_at <= printItem.created_at).length).padStart(3, "0")} onClose={closePrint} />}

      {formOpen && (
        <div className="announcement-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setFormOpen(false); }}>
          <section className="announcement-modal" role="dialog" aria-modal="true" aria-labelledby="announcement-form-title">
            <header><div className="announcement-modal-heading"><span className="announcement-modal-heading-icon"><Megaphone size={22} /></span><div><h3 id="announcement-form-title">{editingId === null ? "Buat Pengumuman" : "Edit Pengumuman"}</h3><p>Pengumuman akan langsung diterbitkan setelah disimpan.</p></div></div><button type="button" aria-label="Tutup" onClick={() => setFormOpen(false)}><X size={20} /></button></header>
            <form className="announcement-form portal-form-system" onSubmit={saveAnnouncement}>
              <label className="wide">
                <span className="family-field-label">Judul Pengumuman <i className="required-indicator">*</i></span>
                <span className="family-field-control"><FileText size={18} /><input required maxLength={160} value={form.judul} onChange={(event) => setForm({ ...form, judul: event.target.value })} /></span>
              </label>
              <label className="wide">
                <span className="family-field-label">Kategori</span>
                <span className="family-field-control"><Tag size={18} /><select value={form.kategori} onChange={(event) => setForm({ ...form, kategori: event.target.value })}>{categories.map((category) => <option key={category}>{category}</option>)}</select></span>
              </label>
              <div className="announcement-form-grid announcement-form-schedule-grid">
                <label>
                  <span className="family-field-label">Tanggal / Waktu (opsional)</span>
                  <span className="announcement-schedule-controls">
                    <span className="family-field-control"><CalendarDays size={18} /><input aria-label="Tanggal" type="date" value={form.tanggal} onChange={(event) => setForm({ ...form, tanggal: event.target.value })} /></span>
                    <span className="family-field-control"><Clock3 size={18} /><input aria-label="Waktu" value={form.waktu} onChange={(event) => setForm({ ...form, waktu: event.target.value })} /></span>
                  </span>
                </label>
                <label>
                  <span className="family-field-label">Penanggung Jawab</span>
                  <span className="family-field-control"><UserRound size={18} /><input maxLength={120} value={form.penanggung_jawab} onChange={(event) => setForm({ ...form, penanggung_jawab: event.target.value })} /></span>
                </label>
              </div>
              <label className="wide">
                <span className="family-field-label">Lokasi (opsional)</span>
                <span className="family-field-control"><MapPin size={18} /><input maxLength={180} value={form.lokasi} onChange={(event) => setForm({ ...form, lokasi: event.target.value })} /></span>
              </label>
              <label className="wide">
                <span className="family-field-label">Isi Pengumuman <i className="required-indicator">*</i></span>
                <span className="family-field-control announcement-textarea-control"><FileText size={18} /><textarea required rows={5} maxLength={5000} value={form.isi} onChange={(event) => setForm({ ...form, isi: event.target.value })} /></span>
              </label>
              <footer className="form-actions wide">
                <button type="submit" className="primary-small" disabled={saving}><Save size={16} />{saving ? "Menyimpan..." : editingId === null ? "Terbitkan Pengumuman" : "Simpan Perubahan"}</button>
                <button type="button" className="secondary-button" onClick={() => setFormOpen(false)}><X size={16} />Batal</button>
              </footer>
            </form>
          </section>
        </div>
      )}
    </section>
  );
}


function AnnouncementPrintDocument({ item, sequence, onClose }: { item: Announcement; sequence: string; onClose: () => void }) {
  useEffect(() => {
    const timer = window.setTimeout(() => window.print(), 350);
    window.addEventListener("afterprint", onClose);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("afterprint", onClose);
    };
  }, [onClose]);

  const letterDate = new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeZone: "Asia/Jakarta" }).format(new Date());
  const numberYear = new Date(item.created_at).getFullYear();

  return (
    <article className="announcement-print-document">
      <header className="announcement-letterhead">
        <div className="announcement-letterhead-mark">RT</div>
        <div>
          <h1>RUKUN TETANGGA 02 / RUKUN WARGA 03</h1>
          <h2>KELURAHAN PABUARAN</h2>
          <p>KECAMATAN CIBINONG · KABUPATEN BOGOR</p>
        </div>
      </header>
      <div className="announcement-letterhead-rule" />
      <div className="announcement-letter-title">
        <h2>PENGUMUMAN</h2>
        <p>Nomor: {sequence}/PENG-RT02-RW03/{numberYear}</p>
      </div>
      <p className="announcement-letter-subject"><strong>Perihal:</strong> {item.judul}</p>
      <p>Kepada Yth.</p>
      <p>Seluruh Warga RT 02 / RW 03</p>
      <p>di Tempat</p>
      <p className="announcement-letter-greeting">Dengan hormat,</p>
      <p className="announcement-letter-content">{item.isi}</p>
      {(item.tanggal || item.waktu || item.lokasi) && (
        <div className="announcement-letter-details">
          <strong>Informasi kegiatan:</strong>
          {item.tanggal && <p>Hari/Tanggal: {displayDate(item.tanggal)}</p>}
          {item.waktu && <p>Waktu: {item.waktu}</p>}
          {item.lokasi && <p>Tempat: {item.lokasi}</p>}
        </div>
      )}
      {item.penanggung_jawab && <p><strong>Penanggung jawab:</strong> {item.penanggung_jawab}</p>}
      <p className="announcement-letter-closing">Demikian pengumuman ini disampaikan. Atas perhatian dan kerja sama seluruh warga, kami ucapkan terima kasih.</p>
      <div className="announcement-letter-signature">
        <p>Pabuaran, {letterDate}</p>
        <p>Ketua RT 02 / RW 03</p>
        <div className="announcement-signature-space" />
        <strong>( ........................................ )</strong>
      </div>
      <footer className="announcement-letter-footer">Pengumuman resmi Pengurus RT 02 / RW 03</footer>
    </article>
  );
}
