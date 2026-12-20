import type { FormEventHandler } from "react";
import { UserRound } from "lucide-react";
import { PageHeading } from "./PageHeading";

type AccountProfilePageProps = {
  role: string;
  accountName: string;
  profileNameDraft: string;
  profileSaving: boolean;
  onProfileNameChange: (value: string) => void;
  onSubmit: FormEventHandler<HTMLFormElement>;
};

export function AccountProfilePage({
  role,
  accountName,
  profileNameDraft,
  profileSaving,
  onProfileNameChange,
  onSubmit,
}: AccountProfilePageProps) {
  return (
    <section className="account-page">
      <PageHeading icon={UserRound} title="Profil Akun" description="Kelola informasi profil yang ditampilkan pada portal." />
      <div className="panel account-profile-panel">
        <div className="account-profile-summary">
          <div className="account-profile-avatar">{role === "super_admin" ? "SA" : "AD"}</div>
          <div>
            <h3>{accountName || "Pengurus"}</h3>
            <p>{role === "super_admin" ? "Super Admin" : "Admin / Petugas"}</p>
          </div>
        </div>
        <form className="data-form" onSubmit={onSubmit}>
          <label>
            <span>Nama Lengkap <i className="required-indicator">*</i></span>
            <input required maxLength={100} value={profileNameDraft} onChange={(event) => onProfileNameChange(event.target.value)} placeholder="Masukkan nama lengkap" />
          </label>
          <div className="form-actions">
            <button className="primary-small" disabled={profileSaving}>{profileSaving ? "Menyimpan…" : "Simpan Profil"}</button>
          </div>
        </form>
      </div>
    </section>
  );
}
