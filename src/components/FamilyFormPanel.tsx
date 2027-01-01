import type { FormEventHandler } from "react";
import { Save, UsersRound, X } from "lucide-react";

export type FamilyFormValues = {
  nama_kepala_keluarga: string;
  blok: string;
  no_rumah: string;
  no_hp: string;
  jenis_hunian: string;
  jumlah_anggota: string;
  catatan: string;
};

type FamilyFormPanelProps = {
  editing: boolean;
  values: FamilyFormValues;
  onFieldChange: (field: keyof FamilyFormValues, value: string) => void;
  onSubmit: FormEventHandler<HTMLFormElement>;
  onCancel: () => void;
};

export function FamilyFormPanel({
  editing,
  values,
  onFieldChange,
  onSubmit,
  onCancel,
}: FamilyFormPanelProps) {
  return (
    <form
      className="data-form family-form portal-form-system"
      onSubmit={onSubmit}
      aria-label={editing ? "Edit data keluarga" : "Tambah data keluarga"}
    >
      <div className="family-form-header">
        <span className="family-form-title-icon" aria-hidden="true">
          <UsersRound size={22} />
        </span>
        <div className="family-form-title-copy">
          <h3>{editing ? "Edit Data Keluarga" : "Tambah Data Keluarga"}</h3>
          <p>{editing ? "Perbarui informasi keluarga warga RT 02 / RW 03." : "Lengkapi informasi keluarga warga RT 02 / RW 03."}</p>
        </div>
      </div>

      <div className="family-form-body">
        <div className="family-form-section-title">Informasi Keluarga</div>

        <label className="family-field-name">
          <span className="family-field-label">Nama Kepala Keluarga <i className="required-indicator">*</i></span>
          <span className="family-field-control">
            <input
              required
              autoComplete="name"
              value={values.nama_kepala_keluarga}
              onChange={e => onFieldChange("nama_kepala_keluarga", e.target.value)}
            />
          </span>
        </label>

        <label className="family-field-block">
          <span className="family-field-label">Blok</span>
          <span className="family-field-control">
            <input
              value={values.blok}
              onChange={e => onFieldChange("blok", e.target.value)}
            />
          </span>
        </label>

        <label className="family-field-house">
          <span className="family-field-label">No. Rumah</span>
          <span className="family-field-control">
            <input
              type="text"
              inputMode="numeric"
              pattern="[1-9][0-9]*"
              value={values.no_rumah}
              onChange={e => onFieldChange("no_rumah", e.target.value.replace(/[^0-9]/g, ""))}
              aria-describedby="family-house-number-help"
            />
          </span>
          <small id="family-house-number-help" className="family-house-number-help">Angka tanpa nol di depan, contoh 5 atau 10.</small>
        </label>

        <label className="family-field-phone">
          <span className="family-field-label">Nomor HP</span>
          <span className="family-field-control">
            <input
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={values.no_hp}
              onChange={e => onFieldChange("no_hp", e.target.value)}
            />
          </span>
        </label>

        <label className="family-field-housing">
          <span className="family-field-label">Jenis Hunian</span>
          <span className="family-field-control">
            <select
              value={values.jenis_hunian}
              onChange={e => onFieldChange("jenis_hunian", e.target.value)}
            >
              <option value="tetap">Tetap</option>
              <option value="kontrak">Kontrak</option>
            </select>
          </span>
        </label>

        <label className="family-field-members">
          <span className="family-field-label">Jumlah Anggota</span>
          <span className="family-field-control">
            <input
              type="number"
              inputMode="numeric"
              min="1"
              step="1"
              value={values.jumlah_anggota}
              onChange={e => onFieldChange("jumlah_anggota", e.target.value)}
            />
          </span>
        </label>

        <label className="family-field-notes">
          <span className="family-field-label">Catatan</span>
          <span className="family-field-control family-field-control-textarea">
            <textarea
              value={values.catatan}
              onChange={e => onFieldChange("catatan", e.target.value)}
            />
          </span>
        </label>

        <div className="form-actions family-form-actions">
          <button type="button" className="secondary-button" onClick={onCancel}>
            <X size={16} /> Batal
          </button>
          <button type="submit" className="primary-small">
            <Save size={16} /> {editing ? "Simpan Perubahan" : "Simpan Keluarga"}
          </button>
        </div>
      </div>
    </form>
  );
}
