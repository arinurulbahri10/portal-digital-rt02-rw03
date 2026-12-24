import { Plus, UsersRound } from "lucide-react";

type FamilyEmptyStateProps = {
  hasFamilies: boolean;
  description: string;
  onAdd: () => void;
  canAdd: boolean;
  onReset: () => void;
};

export function FamilyEmptyState({ hasFamilies, description, onAdd, onReset, canAdd }: FamilyEmptyStateProps) {
  return (
    <div className="empty-state family-empty-state">
      <span className="family-empty-icon"><UsersRound size={30}/></span>
      <b>{hasFamilies ? "Data Keluarga Tidak Ditemukan" : "Belum Ada Data Keluarga"}</b>
      <span>{description}</span>
      {!hasFamilies && canAdd
        ? <button type="button" className="primary-small" onClick={onAdd}><Plus size={16}/> Tambah Keluarga</button>
        : hasFamilies
          ? <button type="button" className="secondary-button" onClick={onReset}>Reset Pencarian &amp; Filter</button>
          : null}
    </div>
  );
}
