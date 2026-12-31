import { ArrowUp, Download, FileText, Filter, Plus, Search, UsersRound } from "lucide-react";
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
          <button type="button" className={`family-filter-toggle ${advancedOpen || familyFilter !== "semua" || housingFilter !== "semua" ? "active" : ""}`} aria-label="Filter lanjutan" aria-expanded={advancedOpen} onClick={onToggleAdvanced}><Filter size={18}/></button>
        </div>
        {advancedOpen && <div className="family-advanced-filter">
          <label>Status keluarga
            <select value={familyFilter} onChange={e => onFamilyFilterChange(e.target.value as "semua" | "aktif" | "pengecualian")}>
              <option value="semua">Semua keluarga</option>
              <option value="aktif">Aktif</option>
              {role === "super_admin" && <option value="pengecualian">Pengecualian</option>}
            </select>
          </label>
          <label>Jenis hunian
            <select value={housingFilter} onChange={e => onHousingFilterChange(e.target.value)}>
              <option value="semua">Semua jenis hunian</option>
              <option value="tetap">Tetap</option>
              <option value="kontrak">Kontrak</option>
            </select>
          </label>
        </div>}
        {role === "super_admin" && <div className="family-admin-tools">
          <button className="secondary-button family-admin-action family-admin-action-template" onClick={onDownloadTemplate}><FileText size={18}/> Template</button>
          <label className="secondary-button upload-button family-admin-action family-admin-action-import"><ArrowUp size={18}/> Impor<input type="file" accept=".xlsx" hidden onChange={e => { const file = e.target.files?.[0]; if (file) onPreviewImport(file); e.currentTarget.value = ""; }}/></label>
          <button className="secondary-button family-admin-action family-admin-action-export" onClick={onExport}><Download size={18}/> Ekspor</button>
        </div>}
        {role === "super_admin" && <button className="primary-small family-add-button" onClick={onAdd}><Plus size={18}/> Tambah Keluarga</button>}
      </div>
    </div>
  );
}
