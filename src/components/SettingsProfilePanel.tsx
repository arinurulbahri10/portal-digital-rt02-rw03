import { UserRound } from "lucide-react";
import type { FormEvent } from "react";

type SettingsProfilePanelProps = {
  profileNameDraft: string;
  profileSaving: boolean;
  onProfileNameChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

export function SettingsProfilePanel({
  profileNameDraft,
  profileSaving,
  onProfileNameChange,
  onSubmit,
}: SettingsProfilePanelProps) {
  return (
    <details className="panel settings-accordion">
      <summary className="settings-accordion-head">
        <span className="settings-accordion-icon"><UserRound size={18}/></span>
        <div><h3>Profil Anda</h3><p>Atur nama yang ditampilkan saat kamu masuk ke portal.</p></div>
        <span className="settings-accordion-chevron">⌄</span>
      </summary>
      <form className="data-form portal-form-system" onSubmit={onSubmit}>
        <label>
          <span>Nama Lengkap <i className="required-indicator">*</i></span>
          <input required maxLength={100} value={profileNameDraft} onChange={event => onProfileNameChange(event.target.value)} placeholder="Masukkan nama lengkap"/>
        </label>
        <div className="form-actions">
          <button className="primary-small" disabled={profileSaving}>{profileSaving ? "Menyimpan…" : "Simpan Profil"}</button>
        </div>
      </form>
    </details>
  );
}
