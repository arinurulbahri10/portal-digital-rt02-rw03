import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Dispatch, FormEvent, ReactNode, SetStateAction } from "react";
import { Coins, Plus, Search, Filter, Check, ChevronDown, MoreVertical, TrendingUp, TrendingDown, Landmark, Pencil, Trash2, Ban, RotateCcw } from "lucide-react";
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
  const [openActionMenuId, setOpenActionMenuId] = useState<number | null>(null);
  const [actionMenuPosition, setActionMenuPosition] = useState<{top:number;left:number;maxHeight:number} | null>(null);
  const actionMenuTriggerRefs = useRef(new Map<number, HTMLButtonElement>());
  const actionMenuPopoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (openActionMenuId === null) return;
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      const trigger = actionMenuTriggerRefs.current.get(openActionMenuId);
      if (actionMenuPopoverRef.current?.contains(target) || trigger?.contains(target)) return;
      setOpenActionMenuId(null);
      setActionMenuPosition(null);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpenActionMenuId(null);
        setActionMenuPosition(null);
      }
    };
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [openActionMenuId]);

  useLayoutEffect(() => {
    if (openActionMenuId === null) return;
    const updatePosition = () => {
      const trigger = actionMenuTriggerRefs.current.get(openActionMenuId);
      const menu = actionMenuPopoverRef.current;
      if (!trigger || !menu) return;
      const rect = trigger.getBoundingClientRect();
      const menuRect = menu.getBoundingClientRect();
      const viewportPadding = 16;
      const bottomSafeArea = 104;
      const menuHeight = menuRect.height || 150;
      const menuWidth = Math.min(220, window.innerWidth - viewportPadding * 2);
      const safeBottom = window.innerHeight - bottomSafeArea;
      const spaceBelow = safeBottom - rect.bottom - 6;
      const spaceAbove = rect.top - viewportPadding - 6;
      const openAbove = spaceBelow < menuHeight && spaceAbove > spaceBelow;
      const availableHeight = openAbove ? spaceAbove : spaceBelow;
      const maxHeight = Math.max(96, Math.min(menuHeight, availableHeight));
      const top = openAbove
        ? Math.max(viewportPadding, rect.top - Math.min(menuHeight, availableHeight) - 6)
        : Math.min(rect.bottom + 6, safeBottom - maxHeight);
      const left = Math.max(viewportPadding, Math.min(rect.right - menuWidth, window.innerWidth - menuWidth - viewportPadding));
      setActionMenuPosition({top,left,maxHeight});
    };
    updatePosition();
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [openActionMenuId]);

  useEffect(() => {
    if (openActionMenuId !== null && !categories.some(category => category.id === openActionMenuId)) {
      setOpenActionMenuId(null);
      setActionMenuPosition(null);
    }
  }, [categories, openActionMenuId]);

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
                <span className={`category-item-icon ${c.jenis_transaksi}`}>{c.jenis_transaksi==="pemasukan"?<TrendingUp size={19}/>:c.jenis_transaksi==="pengeluaran"?<TrendingDown size={19}/>:<Landmark size={19}/>}</span>
                <div className="category-item-copy"><strong>{c.nama_kategori}</strong><small>{c.kode_kategori} · {typeLabel(c.jenis_transaksi)}</small></div>
                <span className={`status-pill settings-status-pill ${c.aktif?"settings-status-active status-active":"settings-status-inactive"}`}>{c.aktif?"Aktif":"Nonaktif"}</span>
                <button
                  type="button"
                  className="category-action-menu-toggle"
                  ref={node => { if (node) actionMenuTriggerRefs.current.set(c.id,node); else actionMenuTriggerRefs.current.delete(c.id); }}
                  aria-label={`Aksi kategori ${c.nama_kategori}`}
                  aria-haspopup="menu"
                  aria-expanded={openActionMenuId===c.id}
                  onClick={() => {
                    setActionMenuPosition(null);
                    setOpenActionMenuId(current => current===c.id ? null : c.id);
                  }}
                >
                  <MoreVertical size={20}/>
                </button>
              </div>
              {editingId===c.id && <form className="category-edit-form" onSubmit={e=>{e.preventDefault();onUpdateCategory(c.id,editForm);setEditingId(null);}}><input aria-label="Kode kategori" required value={editForm.kode_kategori} onChange={e=>setEditForm({...editForm,kode_kategori:e.target.value.toUpperCase()})}/><input aria-label="Nama kategori" required value={editForm.nama_kategori} onChange={e=>setEditForm({...editForm,nama_kategori:e.target.value})}/><select value={editForm.jenis_transaksi} onChange={e=>setEditForm({...editForm,jenis_transaksi:e.target.value})}><option value="pemasukan">Pemasukan</option><option value="pengeluaran">Pengeluaran</option><option value="saldo_awal">Saldo Awal</option></select><button type="submit">Simpan</button><button type="button" onClick={()=>setEditingId(null)}>Batal</button></form>}
            </article>
          ))}
        </div>
        </div>
        {openActionMenuId !== null && (() => {
          const activeCategory = categories.find(category => category.id === openActionMenuId);
          if (!activeCategory) return null;
          return createPortal(
            <div
              ref={actionMenuPopoverRef}
              className="category-action-menu-popover"
              role="menu"
              aria-label={`Aksi ${activeCategory.nama_kategori}`}
              style={{
                position:"fixed",
                top:actionMenuPosition?.top ?? 0,
                left:actionMenuPosition?.left ?? 0,
                width:"min(220px, calc(100vw - 32px))",
                maxHeight:actionMenuPosition?.maxHeight ?? "calc(100vh - 120px)",
                overflowY:"auto",
                visibility:actionMenuPosition ? "visible" : "hidden"
              }}
            >
              <button type="button" role="menuitem" className="category-action-edit" onClick={() => { setOpenActionMenuId(null); setActionMenuPosition(null); setEditingId(activeCategory.id); setEditForm({kode_kategori:activeCategory.kode_kategori,nama_kategori:activeCategory.nama_kategori,jenis_transaksi:activeCategory.jenis_transaksi}); }}>
                <Pencil size={18}/> <span>Edit kategori</span>
              </button>
              <button type="button" role="menuitem" className="category-action-toggle" onClick={() => { setOpenActionMenuId(null); setActionMenuPosition(null); onToggleCategory(activeCategory.id,activeCategory.aktif); }}>
                {activeCategory.aktif ? <Ban size={18}/> : <RotateCcw size={18}/>} <span>{activeCategory.aktif?"Nonaktifkan kategori":"Aktifkan kategori"}</span>
              </button>
              <button type="button" role="menuitem" className="category-action-delete" onClick={() => { setOpenActionMenuId(null); setActionMenuPosition(null); onDeleteCategory(activeCategory.id,activeCategory.nama_kategori); }}>
                <Trash2 size={18}/> <span>Hapus kategori</span>
              </button>
            </div>,
            document.body
          );
        })()}
      </section>
    </section>
  );
}
