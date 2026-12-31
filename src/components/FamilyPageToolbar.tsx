import { ArrowUp, CheckCircle2, Download, FileText, Filter, LayoutDashboard, Plus, Search, UsersRound } from "lucide-react";
import type { Role } from "../types";

type FamilyPageToolbarProps = {
  role: Role | null;
  search: string;
  onSearchChange: (value: string) => void;
  advancedOpen: boolean;
  onToggleAdvanced: () => void;
  familyFilter: "semua" | "aktif" | "pengecualian";
  onFamilyFilterChange: (value: "semua" | "aktif" | "pengecualian") => void;
  housingFilter: string;
  onHousingFilterChange: (value: string) => void;
  onDownloadTemplate: () => void;
  onPreviewImport: (file: File) => void;
  onExport: () => void;
  onAdd: () => void;
};

export function FamilyPageToolbar({
  role, search, onSearchChange, advancedOpen, onToggleAdvanced,
  familyFilter, onFamilyFilterChange, housingFilter, onHousingFilterChange,
  onDownloadTemplate, onPreviewImport, onExport, onAdd,
}: FamilyPageToolbarProps) {
  return (
    <div className="panel-heading family-page-heading">
      <div className="family-heading-copy">
        <div className="family-heading-icon"><UsersRound size={25}/></div>
        <div><h3>Data Keluarga</h3><p>Kelola data keluarga RT</p></div>
      </div>
      <div className="toolbar family-toolbar">
        <div className="family-search-row">
          <div className="search-box"><Search size={17}/><input value={search} onChange={e => onSearchChange(e.target.value)} placeholder="Cari nama kepala keluarga..."/></div>
          <button type="button" className={`family-filter-toggle ${advancedOpen ? "active" : ""}`} aria-label="Filter lanjutan" aria-expanded={advancedOpen} onClick={onToggleAdvanced}><Filter size={18}/></button>
        </div>
        {advancedOpen && <div className="family-advanced-filter">
          <div className="family-filter-group">
            <span className="family-filter-group-title">Status Keluarga</span>
            <div className="family-status-options" role="group" aria-label="Status Keluarga">
              <button type="button" className={familyFilter === "semua" ? "active" : ""} aria-pressed={familyFilter === "semua"} onClick={() => onFamilyFilterChange("semua")}><LayoutDashboard size={15}/> Semua</button>
              <button type="button" className={familyFilter === "aktif" ? "active" : ""} aria-pressed={familyFilter === "aktif"} onClick={() => onFamilyFilterChange("aktif")}><CheckCircle2 size={15}/> Aktif</button>
              {role === "super_admin" && <button type="button" className={familyFilter === "pengecualian" ? "active" : ""} aria-pressed={familyFilter === "pengecualian"} onClick={() => onFamilyFilterChange("pengecualian")}><UsersRound size={15}/> Pengecualian</button>}
            </div>
          </div>
          <div className="family-filter-group">
            <label className="family-filter-group-title" htmlFor="family-housing-filter">Jenis hunian</label>
            <select id="family-housing-filter" value={housingFilter} onChange={e => onHousingFilterChange(e.target.value)}><option value="semua">Semua jenis hunian</option><option value="tetap">Tetap</option><option value="kontrak">Kontrak</option></select>
          </div>
        </div>}
        {role === "super_admin" && <div className="family-admin-tools">
          <button className="secondary-button" onClick={onDownloadTemplate}><FileText size={16}/> Template</button>
          <label className="secondary-button upload-button"><ArrowUp size={16}/> Impor<input type="file" accept=".xlsx" hidden onChange={e => { const file = e.target.files?.[0]; if (file) onPreviewImport(file); e.currentTarget.value = ""; }}/></label>
          <button className="secondary-button" onClick={onExport}><Download size={16}/> Ekspor</button>
        </div>}
        {role === "super_admin" && <button className="primary-small family-add-button" onClick={onAdd}><Plus size={18}/> Tambah Keluarga</button>}
      </div>
    </div>
  );
}
