import type { FormEvent } from "react";
import { Building2, Hash, Landmark, MapPin, MapPinned, Save, UserRound } from "lucide-react";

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

  const regionItems = [
    ["RT", settings?.nomor_rt],
    ["RW", settings?.nomor_rw],
    ["Kelurahan", settings?.nama_kelurahan],
    ["Kecamatan", settings?.nama_kecamatan],
    ["Kabupaten/Kota", settings?.nama_kabupaten_kota],
    ["Provinsi", settings?.nama_provinsi],
  ];

  return (
    <details className="panel settings-accordion rt-identity-panel">
      <summary className="settings-accordion-head">
        <span className="settings-accordion-icon"><Landmark size={22} /></span>
        <div>
          <h3>Identitas RT &amp; Pengurus</h3>
          <p>Informasi wilayah dan susunan pengurus RT.</p>
        </div>
        <span className="settings-accordion-chevron">⌄</span>
      </summary>

      <div className="settings-accordion-content rt-identity-content">
        <section className="rt-identity-section" aria-labelledby="rt-region-heading">
          <h4 id="rt-region-heading">Informasi Wilayah</h4>
          <div className="rt-region-grid">
            {regionItems.map(([label, value]) => (
              <div className="rt-region-item" key={label}>
                <span>{label}</span>
                <b>{value || "Belum diatur"}</b>
              </div>
            ))}
            <div className="rt-region-item rt-region-address">
              <MapPin size={18} aria-hidden="true" />
              <div>
                <span>Alamat Sekretariat</span>
                <b>{settings?.alamat_sekretariat || "Belum diatur"}</b>
              </div>
            </div>
          </div>
        </section>

        <section className="rt-identity-section rt-officers-section" aria-labelledby="rt-officers-heading">
          <h4 id="rt-officers-heading">Susunan Pengurus</h4>
          <div className="rt-officer-list">
            {officers.length ? officers.map((officer) => (
              <div className="rt-officer-row" key={officer.id}>
                <span className="rt-officer-icon"><UserRound size={17} /></span>
                <span className="rt-officer-role">{officer.jabatan}</span>
                <span className="rt-officer-name">{officer.nama_petugas}</span>
                {officer.no_hp && <span className="rt-officer-phone">{officer.no_hp}</span>}
              </div>
            )) : <p className="rt-identity-empty">Belum ada susunan pengurus yang diatur.</p>}
          </div>
        </section>

        {role === "super_admin" && (
          <details className="rt-edit-accordion">
            <summary className="rt-edit-accordion-head">
              <span className="rt-edit-icon"><Landmark size={22} /></span>
              <span className="rt-edit-heading-copy">
                <strong>Edit Informasi RT</strong>
                <small>Perbarui informasi wilayah dan susunan pengurus RT.</small>
              </span>
              <span className="rt-edit-chevron">⌄</span>
            </summary>

            <form className="data-form portal-form-system rt-identity-edit-form" onSubmit={onSubmit}>
              <label>
                <span className="family-field-label">Nomor RT <i className="required-indicator">*</i></span>
                <span className="family-field-control"><Hash size={18} /><input required value={settingsForm.nomor_rt} onChange={(event) => updateSettings("nomor_rt", event.target.value)} /></span>
              </label>
              <label>
                <span className="family-field-label">Nomor RW <i className="required-indicator">*</i></span>
                <span className="family-field-control"><Hash size={18} /><input required value={settingsForm.nomor_rw} onChange={(event) => updateSettings("nomor_rw", event.target.value)} /></span>
              </label>
              <label>
                <span className="family-field-label">Kelurahan <i className="required-indicator">*</i></span>
                <span className="family-field-control"><MapPin size={18} /><input required value={settingsForm.nama_kelurahan} onChange={(event) => updateSettings("nama_kelurahan", event.target.value)} /></span>
              </label>
              <label>
                <span className="family-field-label">Kecamatan <i className="required-indicator">*</i></span>
                <span className="family-field-control"><MapPinned size={18} /><input required value={settingsForm.nama_kecamatan} onChange={(event) => updateSettings("nama_kecamatan", event.target.value)} /></span>
              </label>
              <label>
                <span className="family-field-label">Kabupaten/Kota <i className="required-indicator">*</i></span>
                <span className="family-field-control"><Building2 size={18} /><input required value={settingsForm.nama_kabupaten_kota} onChange={(event) => updateSettings("nama_kabupaten_kota", event.target.value)} /></span>
              </label>
              <label>
                <span className="family-field-label">Provinsi <i className="required-indicator">*</i></span>
                <span className="family-field-control"><MapPin size={18} /><input required value={settingsForm.nama_provinsi} onChange={(event) => updateSettings("nama_provinsi", event.target.value)} /></span>
              </label>
              <label className="wide">
                <span className="family-field-label">Alamat Sekretariat</span>
                <span className="family-field-control"><MapPin size={18} /><textarea rows={2} value={settingsForm.alamat_sekretariat} onChange={(event) => updateSettings("alamat_sekretariat", event.target.value)} /></span>
              </label>
              <label>
                <span className="family-field-label">Ketua RT</span>
                <span className="family-field-control"><UserRound size={18} /><input value={officerForm.ketua} onChange={(event) => updateOfficer("ketua", event.target.value)} /></span>
              </label>
              <label>
                <span className="family-field-label">Bendahara</span>
                <span className="family-field-control"><UserRound size={18} /><input value={officerForm.bendahara} onChange={(event) => updateOfficer("bendahara", event.target.value)} /></span>
              </label>
              <label>
                <span className="family-field-label">Sekretaris</span>
                <span className="family-field-control"><UserRound size={18} /><input value={officerForm.sekretaris} onChange={(event) => updateOfficer("sekretaris", event.target.value)} /></span>
              </label>
              <div className="form-actions">
                <button type="submit" className="primary-small"><Save size={16} />Simpan Pengaturan</button>
              </div>
            </form>
          </details>
        )}
      </div>
    </details>
  );
}
