import type { FormEvent } from "react";
import { Building2, Hash, Landmark, MapPin, MapPinned, UsersRound, UserRound } from "lucide-react";
import { DataTable } from "./DataTable";

type SettingsForm = {
  nomor_rt: string;
  nomor_rw: string;
  nama_kelurahan: string;
  nama_kecamatan: string;
  nama_kabupaten_kota: string;
  nama_provinsi: string;
  alamat_sekretariat: string;
};

type OfficerForm = {
  ketua: string;
  bendahara: string;
  sekretaris: string;
};

type Officer = {
  id: string | number;
  jabatan: string;
  nama_petugas: string;
  no_hp?: string | null;
};

type Props = {
  role: string | null;
  settings: Record<string, string | null | undefined> | null;
  officers: Officer[];
  settingsForm: SettingsForm;
  officerForm: OfficerForm;
  onSettingsFormChange: (next: SettingsForm) => void;
  onOfficerFormChange: (next: OfficerForm) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

export function RtIdentitySettingsPanel({
  role,
  settings,
  officers,
  settingsForm,
  officerForm,
  onSettingsFormChange,
  onOfficerFormChange,
  onSubmit,
}: Props) {
  const updateSettings = (field: keyof SettingsForm, value: string) =>
    onSettingsFormChange({ ...settingsForm, [field]: value });
  const updateOfficer = (field: keyof OfficerForm, value: string) =>
    onOfficerFormChange({ ...officerForm, [field]: value });

  return (
    <details className="panel settings-accordion">
      <summary className="settings-accordion-head">
        <span className="settings-accordion-icon"><Landmark size={18} /></span>
        <div>
          <h3>Identitas RT &amp; Pengurus</h3>
          <p>Informasi wilayah dan susunan pengurus RT. Super Admin dapat mengubah data di bagian ini.</p>
        </div>
        <span className="settings-accordion-chevron">⌄</span>
      </summary>
      <div className="settings-accordion-content">
        <h4>Informasi Wilayah</h4>
        <div className="report-grid">
          {[
            ["RT", settings?.nomor_rt],
            ["RW", settings?.nomor_rw],
            ["Kelurahan", settings?.nama_kelurahan],
            ["Kecamatan", settings?.nama_kecamatan],
            ["Kabupaten/Kota", settings?.nama_kabupaten_kota],
            ["Provinsi", settings?.nama_provinsi],
            ["Alamat Sekretariat", settings?.alamat_sekretariat],
          ].map(([label, value]) => (
            <div key={label}>
              <span>{label}</span>
              <b>{value || "Belum diatur"}</b>
            </div>
          ))}
        </div>
        <h4>Susunan Pengurus</h4>
        <DataTable
          headers={["Jabatan", "Nama", "No. HP"]}
          rows={officers.map((officer) => (
            <tr key={officer.id}>
              <td>{officer.jabatan}</td>
              <td>{officer.nama_petugas}</td>
              <td>{officer.no_hp || "—"}</td>
            </tr>
          ))}
        />
      </div>
      {role === "super_admin" && (
        <>
          <form className="data-form portal-form-system rt-identity-edit-form" onSubmit={onSubmit}>
            <div className="rt-identity-form-heading wide">
              <span className="rt-identity-form-title-icon"><Landmark size={22} /></span>
              <div className="rt-identity-form-title-copy">
                <h3>Edit Informasi RT</h3>
                <p>Perbarui informasi wilayah dan susunan pengurus RT.</p>
              </div>
            </div>
            <label><span className="family-field-label">Nomor RT <i className="required-indicator">*</i></span><span className="family-field-control"><Hash size={18} /><input required value={settingsForm.nomor_rt} onChange={(event) => updateSettings("nomor_rt", event.target.value)} /></span></label>
            <label><span className="family-field-label">Nomor RW <i className="required-indicator">*</i></span><span className="family-field-control"><Hash size={18} /><input required value={settingsForm.nomor_rw} onChange={(event) => updateSettings("nomor_rw", event.target.value)} /></span></label>
            <label><span className="family-field-label">Kelurahan <i className="required-indicator">*</i></span><span className="family-field-control"><MapPin size={18} /><input required value={settingsForm.nama_kelurahan} onChange={(event) => updateSettings("nama_kelurahan", event.target.value)} /></span></label>
            <label><span className="family-field-label">Kecamatan <i className="required-indicator">*</i></span><span className="family-field-control"><MapPinned size={18} /><input required value={settingsForm.nama_kecamatan} onChange={(event) => updateSettings("nama_kecamatan", event.target.value)} /></span></label>
            <label><span className="family-field-label">Kabupaten/Kota <i className="required-indicator">*</i></span><span className="family-field-control"><Building2 size={18} /><input required value={settingsForm.nama_kabupaten_kota} onChange={(event) => updateSettings("nama_kabupaten_kota", event.target.value)} /></span></label>
            <label><span className="family-field-label">Provinsi <i className="required-indicator">*</i></span><span className="family-field-control"><MapPin size={18} /><input required value={settingsForm.nama_provinsi} onChange={(event) => updateSettings("nama_provinsi", event.target.value)} /></span></label>
            <label className="wide"><span className="family-field-label">Alamat Sekretariat</span><span className="family-field-control"><MapPin size={18} /><input value={settingsForm.alamat_sekretariat} onChange={(event) => updateSettings("alamat_sekretariat", event.target.value)} /></span></label>
            <label><span className="family-field-label">Ketua RT</span><span className="family-field-control"><UserRound size={18} /><input value={officerForm.ketua} onChange={(event) => updateOfficer("ketua", event.target.value)} /></span></label>
            <label><span className="family-field-label">Bendahara</span><span className="family-field-control"><UserRound size={18} /><input value={officerForm.bendahara} onChange={(event) => updateOfficer("bendahara", event.target.value)} /></span></label>
            <label><span className="family-field-label">Sekretaris</span><span className="family-field-control"><UsersRound size={18} /><input value={officerForm.sekretaris} onChange={(event) => updateOfficer("sekretaris", event.target.value)} /></span></label>
            <div className="form-actions"><button className="primary-small"><Landmark size={16} />Simpan Pengaturan</button></div>
          </form>
        </>
      )}
    </details>
  );
}
