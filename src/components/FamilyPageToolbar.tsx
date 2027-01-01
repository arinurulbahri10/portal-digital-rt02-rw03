import { useState } from "react";
import { ArrowUp, ChevronDown, Download, FileText, Filter, Plus, Search, UsersRound } from "lucide-react";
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
  const [dataToolsOpen, setDataToolsOpen] = useState(false);
  const hasActiveFilters = familyFilter !== "semua" || housingFilter !== "semua";

  return (
    <div className="panel-heading family-page-heading">
      <div className="family-heading-copy">
        <div className="family-heading-icon"><UsersRound size={25}/></div>
        <div><h3>Data Keluarga</h3><p>Kelola data keluarga RT</p></div>
      </div>
      <div className="toolbar family-toolbar">
        <div className="family-search-row">
          <div className="search-box"><Search size={17}/><input value={search} onChange={e => onSearchChange(e.target.value)} placeholder="Cari nama kepala keluarga..."/></div>
          <button type="button" className={`family-filter-toggle ${advancedOpen ? "active" : ""} ${hasActiveFilters ? "has-active-filters" : ""}`} aria-label="Filter lanjutan" aria-expanded={advancedOpen} onClick={onToggleAdvanced}><Filter size={18}/></button>
        </div>
        {advancedOpen && <div className="family-advanced-filter">
          <div className="family-filter-group">
            <label className="family-filter-group-title" htmlFor="family-status-filter">Status Keluarga</label>
            <select id="family-status-filter" className="family-filter-select" value={familyFilter} onChange={e => onFamilyFilterChange(e.target.value as "semua" | "aktif" | "pengecualian")}>
              <option value="semua">Semua</option>
              <option value="aktif">Aktif</option>
              {role === "super_admin" && <option value="pengecualian">Pengecualian</option>}
            </select>
          </div>
          <div className="family-filter-group">
            <label className="family-filter-group-title" htmlFor="family-housing-filter">Jenis hunian</label>
            <select id="family-housing-filter" className="family-filter-select" value={housingFilter} onChange={e => onHousingFilterChange(e.target.value)}><option value="semua">Semua jenis hunian</option><option value="tetap">Tetap</option><option value="kontrak">Kontrak</option></select>
          </div>
        </div>}
        {role === "super_admin" && <>
          <button type="button" className="primary-small family-add-button" onClick={onAdd}><Plus size={18}/> Tambah Keluarga</button>
          <div className={`family-data-tools ${dataToolsOpen ? "is-open" : ""}`}>
            <button type="button" className="family-data-tools-toggle" aria-expanded={dataToolsOpen} onClick={() => setDataToolsOpen(open => !open)}>
              <span><FileText size={17}/> Kelola Data</span><ChevronDown size={17}/>
            </button>
            <div className="family-admin-tools">
              <button type="button" className="secondary-button" onClick={onDownloadTemplate}><FileText size={16}/><span className="family-tool-label-desktop">Template</span><span className="family-tool-label-mobile">Download Template</span></button>
              <label className="secondary-button upload-button"><ArrowUp size={16}/><span className="family-tool-label-desktop">Impor</span><span className="family-tool-label-mobile">Import Data</span><input type="file" accept=".xlsx" hidden onChange={e => { const file = e.target.files?.[0]; if (file) onPreviewImport(file); e.currentTarget.value = ""; }}/></label>
              <button type="button" className="secondary-button" onClick={onExport}><Download size={16}/><span className="family-tool-label-desktop">Ekspor</span><span className="family-tool-label-mobile">Export Data</span></button>
            </div>
          </div>
        </>}
      </div>
    </div>
  );
}
