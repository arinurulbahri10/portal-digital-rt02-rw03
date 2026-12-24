import { ArrowUp, CheckCircle2, Download, FileText, Filter, LayoutDashboard, Plus, Search, UsersRound } from "lucide-react";
import type { Role } from "../types";
import { canManageModule, canViewModule } from "../utils/roleAccess";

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
        <div className="family-filter-tabs">
          <button type="button" className={familyFilter === "semua" ? "active" : ""} onClick={() => onFamilyFilterChange("semua")}><LayoutDashboard size={14}/> Semua</button>
          <button type="button" className={familyFilter === "aktif" ? "active" : ""} onClick={() => onFamilyFilterChange("aktif")}><CheckCircle2 size={14}/> Aktif</button>
          {canViewModule(role, "Pengecualian Iuran") && <button type="button" className={familyFilter === "pengecualian" ? "active" : ""} onClick={() => onFamilyFilterChange("pengecualian")}><UsersRound size={14}/> Pengecualian</button>}
        </div>
        {advancedOpen && <div className="family-advanced-filter"><label>Jenis hunian<select value={housingFilter} onChange={e => onHousingFilterChange(e.target.value)}><option value="semua">Semua jenis hunian</option><option value="tetap">Tetap</option><option value="kontrak">Kontrak</option></select></label></div>}
        {canManageModule(role, "Data Keluarga") && <div className="family-admin-tools">
          <button className="secondary-button" onClick={onDownloadTemplate}><FileText size={16}/> Template</button>
          <label className="secondary-button upload-button"><ArrowUp size={16}/> Impor<input type="file" accept=".xlsx" hidden onChange={e => { const file = e.target.files?.[0]; if (file) onPreviewImport(file); e.currentTarget.value = ""; }}/></label>
          <button className="secondary-button" onClick={onExport}><Download size={16}/> Ekspor</button>
        </div>}
        {canManageModule(role, "Data Keluarga") && <button className="primary-small family-add-button" onClick={onAdd}><Plus size={18}/> Tambah Keluarga</button>}
      </div>
    </div>
  );
}
