import type { KeyboardEvent, ReactNode } from "react";
import { Building2, Home, MoreVertical, Pencil, Trash2, Users } from "lucide-react";
import type { Family, Role } from "../types";
import { FamilyEmptyState } from "./FamilyEmptyState";
import { FamilyMobileSummary } from "./FamilyMobileSummary";

type Props = {
  families: Family[];
  filteredFamilies: Family[];
  role: Role | null;
  activeExceptionIds: Set<number>;
  expandedFamilyActions: string | null;
  onExpandedFamilyActionsChange: (value: string | null | ((current: string | null) => string | null)) => void;
  onSelectFamily: (id: number) => void;
  onEditFamily: (family: Family) => void;
  onDeleteFamily: (id: string, name: string) => void;
  onAddFamily: () => void;
  onResetFilters: () => void;
  activeFamilyCount: number;
  exceptionFamilyCount: number;
  renderTable: (headers: string[], rows: ReactNode) => ReactNode;
};

export function FamilyResponsiveList({
  families,
  filteredFamilies,
  role,
  activeExceptionIds,
  expandedFamilyActions,
  onExpandedFamilyActionsChange,
  onSelectFamily,
  onEditFamily,
  onDeleteFamily,
  onAddFamily,
  onResetFilters,
  activeFamilyCount,
  exceptionFamilyCount,
  renderTable,
}: Props) {
  const emptyDescription = families.length === 0
    ? "Data keluarga RT 02/RW 03 belum tersedia. Mulai dengan menambahkan data kepala keluarga."
    : "Tidak ada keluarga yang cocok dengan pencarian atau filter saat ini.";

  const openFamily = (id: number) => {
    onExpandedFamilyActionsChange(null);
    onSelectFamily(id);
  };
  const handleCardKeyDown = (event: KeyboardEvent<HTMLElement>, id: number) => {
    if (event.target !== event.currentTarget) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openFamily(id);
    }
  };

  return (
    <>
      <div className="family-table-desktop">
        {filteredFamilies.length === 0
          ? <FamilyEmptyState hasFamilies={families.length > 0} description={emptyDescription} onAdd={onAddFamily} onReset={onResetFilters} />
          : renderTable(
              role === "super_admin"
                ? ["Kode KK", "Kepala Keluarga", "Blok / Rumah", "Anggota", "Hunian", "Status", "Aksi"]
                : ["Kode KK", "Kepala Keluarga", "Blok / Rumah", "Anggota", "Hunian", "Status"],
              filteredFamilies.map(family => (
                <tr key={family.id}>
                  <td><b>{family.kode_kk}</b></td>
                  <td><button className="family-detail-link" onClick={() => onSelectFamily(family.id_kk)}>{family.nama_kepala_keluarga}</button></td>
                  <td>{[family.blok, family.no_rumah].filter(Boolean).join(" / ") || "—"}</td>
                  <td>{family.jumlah_anggota}</td>
                  <td>{family.jenis_hunian === "kontrak" ? "Kontrak" : "Tetap"}</td>
                  <td><span className="status-pill">{family.status_hunian}</span></td>
                  {role === "super_admin" && <td><button className="text-button" onClick={() => onEditFamily(family)}>Edit</button><button className="text-button danger-text" onClick={() => onDeleteFamily(family.id, family.nama_kepala_keluarga)}>Hapus</button></td>}
                </tr>
              )),
            )}
      </div>
      <FamilyMobileSummary totalFamilies={families.length} activeFamilies={activeFamilyCount} exceptionFamilies={exceptionFamilyCount} role={role} />
      <div className="family-list-heading">
        <div><h4>Daftar Keluarga</h4><p>{filteredFamilies.length} dari {families.length} keluarga</p></div>
      </div>
      <div className="family-cards-mobile">
        {filteredFamilies.length === 0
          ? <FamilyEmptyState
              hasFamilies={families.length > 0}
              description={families.length === 0 ? emptyDescription : "Coba ubah kata kunci pencarian atau filter yang digunakan."}
              onAdd={onAddFamily}
              onReset={onResetFilters}
            />
          : filteredFamilies.map(family => (
              <article
                className="family-card"
                key={family.id}
                role="button"
                tabIndex={0}
                aria-label={`Lihat detail keluarga ${family.nama_kepala_keluarga}`}
                onClick={() => openFamily(family.id_kk)}
                onKeyDown={event => handleCardKeyDown(event, family.id_kk)}
              >
                <div className="family-card-main">
                  <span className="family-home-icon"><Home size={23}/></span>
                  <div className="family-card-identity">
                    <h4>{family.nama_kepala_keluarga}</h4>
                    <small>{family.kode_kk}</small>
                  </div>
                  <span className={`status-pill ${activeExceptionIds.has(family.id_kk) ? "family-status-exception" : family.status_hunian === "aktif" ? "family-status-active status-active" : "family-status-inactive"}`}>
                    {activeExceptionIds.has(family.id_kk) ? "Pengecualian" : family.status_hunian === "aktif" ? "Aktif" : "Tidak aktif"}
                  </span>
                  {role === "super_admin" && <button type="button" className={`family-actions-toggle ${expandedFamilyActions === String(family.id_kk) ? "active" : ""}`} aria-label={`Tampilkan tindakan ${family.nama_kepala_keluarga}`} aria-expanded={expandedFamilyActions === String(family.id_kk)} aria-haspopup="true" onClick={event => { event.stopPropagation(); onExpandedFamilyActionsChange(current => current === String(family.id_kk) ? null : String(family.id_kk)); }}>
                    <MoreVertical size={19}/>
                  </button>}
                </div>
                <div className="family-card-details">
                  {(family.blok || family.no_rumah) && <div title="Blok / No. Rumah"><Home size={14}/><b>{[family.blok ? `Blok ${family.blok}` : "", family.no_rumah ? `No. ${family.no_rumah}` : ""].filter(Boolean).join(" / ")}</b></div>}
                  {family.no_hp && <div title="Nomor HP"><span className="family-phone-mark">☎</span><b>{family.no_hp}</b></div>}
                  <div title="Jumlah Anggota"><Users size={14}/><b>{family.jumlah_anggota} orang</b></div>
                  <div title="Jenis Hunian"><Building2 size={14}/><b>{family.jenis_hunian === "kontrak" ? "Kontrak" : "Tetap"}</b></div>
                </div>
                {role === "super_admin" && expandedFamilyActions === String(family.id_kk) && <div className="family-card-actions" onClick={event => event.stopPropagation()}>
                  <button type="button" className="text-button" onClick={() => { onExpandedFamilyActionsChange(null); onEditFamily(family); }}><Pencil size={14}/>Edit</button>
                  <button type="button" className="text-button danger-text" onClick={() => { onExpandedFamilyActionsChange(null); onDeleteFamily(family.id, family.nama_kepala_keluarga); }}><Trash2 size={14}/>Hapus</button>
                </div>}
              </article>
            ))}
      </div>
    </>
  );
}
