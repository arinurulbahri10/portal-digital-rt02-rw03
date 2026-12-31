import { useMemo, useState } from "react";
import type { Dispatch, FormEvent, ReactNode, SetStateAction } from "react";
import { Coins, Plus, Search, Filter, Check, ChevronDown, TrendingUp, TrendingDown, Landmark, Pencil, Trash2 } from "lucide-react";
import { PageHeading } from "./PageHeading";
import type { Category } from "../types";

type CategoryForm = {
  kode_kategori: string;
  nama_kategori: string;
  jenis_transaksi: string;
};

type CategoryManagementPageProps = {
  categories: Category[];
  categoryForm: CategoryForm;
  setCategoryForm: Dispatch<SetStateAction<CategoryForm>>;
  onAddCategory: (event: FormEvent) => void;
  onToggleCategory: (id: number, aktif: boolean) => void;
  onUpdateCategory: (id: number, payload: CategoryForm) => void;
  onDeleteCategory: (id: number, nama: string) => void;
  renderTable: (headers: string[], rows: ReactNode) => ReactNode;
};

type CategoryFilter = "semua" | "pemasukan" | "pengeluaran" | "saldo_awal";

export function CategoryManagementPage({
  categories,
  categoryForm,
  setCategoryForm,
  onAddCategory,
  onToggleCategory,
  onUpdateCategory,
  onDeleteCategory,
  renderTable
}: CategoryManagementPageProps) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<CategoryFilter>("semua");
  const [filterOpen, setFilterOpen] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState<CategoryForm>({kode_kategori:"",nama_kategori:"",jenis_transaksi:"pemasukan"});

  const counts = useMemo(() => ({
    pemasukan: categories.filter(c => c.jenis_transaksi === "pemasukan" && c.aktif).length,
    pengeluaran: categories.filter(c => c.jenis_transaksi === "pengeluaran" && c.aktif).length,
    total: categories.length
  }), [categories]);

  const filteredCategories = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("id-ID");
    return categories.filter(c => {
      const matchesType = filter === "semua" || c.jenis_transaksi === filter;
      const matchesSearch = !query || [c.nama_kategori, c.kode_kategori]
        .some(value => String(value || "").toLocaleLowerCase("id-ID").includes(query));
      return matchesType && matchesSearch;
    });
  }, [categories, filter, search]);

  const typeLabel = (type: string) => type === "pemasukan" ? "Pemasukan" : type === "pengeluaran" ? "Pengeluaran" : "Saldo Awal";

  return (
    <section className="page-section category-management-page">
      <PageHeading icon={Coins} title="Kategori Kas" description="Kelola kategori pemasukan dan pengeluaran Buku Kas" />

      <div className="category-compact-summary">
        <article className="category-summary-card income">
          <span className="category-summary-icon"><TrendingUp size={17}/></span>
          <span><small>Pemasukan aktif</small><strong>{counts.pemasukan}</strong></span>
        </article>
        <article className="category-summary-card expense">
          <span className="category-summary-icon"><TrendingDown size={17}/></span>
          <span><small>Pengeluaran aktif</small><strong>{counts.pengeluaran}</strong></span>
        </article>
      </div>

      <section className="category-compact-panel">
        <div className="category-list-heading">
          <div className="category-list-heading-copy">
            <span className="category-list-heading-icon" aria-hidden="true"><Coins size={22} strokeWidth={1.9}/></span>
            <span className="category-list-heading-text"><h3>Daftar Kategori</h3><p>{counts.total} kategori terdaftar</p></span>
          </div>
          <button type="button" className="primary-small category-add-trigger" onClick={() => setFormOpen(value => !value)} aria-expanded={formOpen}>
            {formOpen ? <ChevronDown size={16}/> : <Plus size={16}/>} {formOpen ? "Tutup" : "Tambah"}
          </button>
        </div>

        <div className="category-workspace-content">
        {formOpen && (
          <form className="data-form category-compact-form portal-form-system" onSubmit={event => { onAddCategory(event); }}>
            <label><span>Kode Kategori <i className="required-indicator">*</i></span><input required value={categoryForm.kode_kategori} onChange={e=>setCategoryForm({...categoryForm,kode_kategori:e.target.value.toUpperCase().replace(/\\s+/g,"-")})} placeholder="PEMASUKAN-DONASI"/></label>
            <label><span>Nama Kategori <i className="required-indicator">*</i></span><input required value={categoryForm.nama_kategori} onChange={e=>setCategoryForm({...categoryForm,nama_kategori:e.target.value})} placeholder="Donasi Warga"/></label>
            <label>Jenis Transaksi<select value={categoryForm.jenis_transaksi} onChange={e=>setCategoryForm({...categoryForm,jenis_transaksi:e.target.value})}><option value="pemasukan">Pemasukan</option><option value="pengeluaran">Pengeluaran</option><option value="saldo_awal">Saldo Awal</option></select></label>
            <div className="form-actions"><button className="primary-small" type="submit">Simpan Kategori</button></div>
          </form>
        )}

        <div className="category-search-toolbar">
          <div className="category-search-box">
            <Search size={17}/>
            <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Cari nama atau kode kategori..." aria-label="Cari kategori kas"/>
            {search && <button type="button" onClick={()=>setSearch("")} aria-label="Hapus pencarian">×</button>}
          </div>
          <button
            type="button"
            className={`category-filter-toggle ${filterOpen ? "is-open" : ""} ${filter !== "semua" ? "has-active-filter" : ""}`}
            aria-label="Filter kategori"
            aria-expanded={filterOpen}
            aria-controls="category-filter-options"
            onClick={() => setFilterOpen(value => !value)}
          >
            <Filter size={19}/>
            {filter !== "semua" && <span className="category-filter-indicator" aria-hidden="true"/>}
          </button>
        </div>

        {filterOpen && (
          <div className="category-filter-options" id="category-filter-options" role="group" aria-label="Pilih jenis kategori">
            {(["semua","pemasukan","pengeluaran","saldo_awal"] as CategoryFilter[]).map(value => (
              <button
                type="button"
                key={value}
                className={filter === value ? "selected" : ""}
                aria-pressed={filter === value}
                onClick={() => { setFilter(value); setFilterOpen(false); }}
              >
                <span>{value === "semua" ? "Semua" : typeLabel(value)}</span>
                {filter === value && <Check size={16} aria-hidden="true"/>}
              </button>
            ))}
          </div>
        )}

        <div className="desktop-record-table category-compact-table">
          {renderTable(["Kode","Nama Kategori","Jenis","Status","Aksi"],filteredCategories.map(c=><tr key={c.id}><td>{c.kode_kategori}</td><td>{c.nama_kategori}</td><td>{typeLabel(c.jenis_transaksi)}</td><td><span className={`status-pill settings-status-pill ${c.aktif?"settings-status-active status-active":"settings-status-inactive"}`}>{c.aktif?"Aktif":"Nonaktif"}</span></td><td><button type="button" className="text-button" onClick={()=>onToggleCategory(c.id,c.aktif)}>{c.aktif?"Nonaktifkan":"Aktifkan"}</button></td></tr>))}
        </div>

        <div className="mobile-record-list category-compact-list">
          {filteredCategories.length===0 ? <div className="category-empty-state">Tidak ada kategori yang cocok.</div> : filteredCategories.map(c=>(
            <article className="category-compact-item" key={c.id}>
              <div className="category-item-main">
                <span className={`category-item-icon ${c.jenis_transaksi}`}>{c.jenis_transaksi==="pemasukan"?<TrendingUp size={17}/>:c.jenis_transaksi==="pengeluaran"?<TrendingDown size={17}/>:<Landmark size={17}/>}</span>
                <div className="category-item-copy"><strong>{c.nama_kategori}</strong><small>{c.kode_kategori} · {typeLabel(c.jenis_transaksi)}</small></div>
                <span className={`status-pill settings-status-pill ${c.aktif?"settings-status-active status-active":"settings-status-inactive"}`}>{c.aktif?"Aktif":"Nonaktif"}</span>
              </div>
              {editingId===c.id ? <form className="category-edit-form" onSubmit={e=>{e.preventDefault();onUpdateCategory(c.id,editForm);setEditingId(null);}}><input aria-label="Kode kategori" required value={editForm.kode_kategori} onChange={e=>setEditForm({...editForm,kode_kategori:e.target.value.toUpperCase()})}/><input aria-label="Nama kategori" required value={editForm.nama_kategori} onChange={e=>setEditForm({...editForm,nama_kategori:e.target.value})}/><select value={editForm.jenis_transaksi} onChange={e=>setEditForm({...editForm,jenis_transaksi:e.target.value})}><option value="pemasukan">Pemasukan</option><option value="pengeluaran">Pengeluaran</option><option value="saldo_awal">Saldo Awal</option></select><button type="submit">Simpan</button><button type="button" onClick={()=>setEditingId(null)}>Batal</button></form> : <div className="category-item-actions"><button type="button" className="category-action-edit" onClick={()=>{setEditingId(c.id);setEditForm({kode_kategori:c.kode_kategori,nama_kategori:c.nama_kategori,jenis_transaksi:c.jenis_transaksi});}}><Pencil size={13}/> Edit</button><button type="button" className="category-action-delete" onClick={()=>onDeleteCategory(c.id,c.nama_kategori)}><Trash2 size={13}/> Hapus</button><button type="button" className="category-action-toggle" onClick={()=>onToggleCategory(c.id,c.aktif)}>{c.aktif?"Nonaktifkan":"Aktifkan"}</button></div>}
            </article>
          ))}
        </div>
        </div>
      </section>
    </section>
  );
}
