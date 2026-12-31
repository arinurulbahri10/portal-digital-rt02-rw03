import type { FormEvent } from "react";
import type { Family } from "../types";

export type ExceptionFormValues = {
  id_kk: string;
  jenis_perlakuan: string;
  nominal_khusus: string;
  alasan: string;
  berlaku_mulai: string;
  berlaku_sampai: string;
};

type ExceptionFormProps = {
  value: ExceptionFormValues;
  families: Family[];
  onChange: (value: ExceptionFormValues) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void | Promise<void>;
};

export function ExceptionForm({ value, families, onChange, onSubmit }: ExceptionFormProps) {
  return (
    <form className="data-form portal-form-system exception-master-form" onSubmit={onSubmit}>
      <label>
        <span className="exception-field-label">Kepala Keluarga <i className="required-indicator">*</i></span>
        <select required value={value.id_kk} onChange={event => onChange({ ...value, id_kk: event.target.value })}>
          <option value="">Pilih KK</option>
          {families.map(family => <option key={family.id_kk} value={family.id_kk}>{family.nama_kepala_keluarga} · {family.kode_kk || family.id_kk}</option>)}
        </select>
      </label>
      <label>
        <span className="exception-field-label">Jenis Perlakuan</span>
        <select value={value.jenis_perlakuan} onChange={event => onChange({ ...value, jenis_perlakuan: event.target.value })}>
          <option value="nominal_khusus">Nominal khusus</option>
          <option value="bebas_iuran">Bebas iuran</option>
        </select>
      </label>
      {value.jenis_perlakuan === "nominal_khusus" && (
        <label>
          <span className="exception-field-label">Nominal Khusus <i className="required-indicator">*</i></span>
          <input required type="number" min="0" value={value.nominal_khusus} onChange={event => onChange({ ...value, nominal_khusus: event.target.value })} />
        </label>
      )}
      <label>
        <span className="exception-field-label">Berlaku Mulai <i className="required-indicator">*</i></span>
        <input required type="date" min="2026-12-01" value={value.berlaku_mulai} onChange={event => onChange({ ...value, berlaku_mulai: event.target.value })} />
      </label>
      <label>
        <span className="exception-field-label">Berlaku Sampai (opsional)</span>
        <input type="date" min={value.berlaku_mulai} value={value.berlaku_sampai} onChange={event => onChange({ ...value, berlaku_sampai: event.target.value })} />
      </label>
      <label className="exception-field-wide">
        <span className="exception-field-label">Alasan / Catatan</span>
        <input value={value.alasan} onChange={event => onChange({ ...value, alasan: event.target.value })} placeholder="Keterangan internal pengurus" />
      </label>
      <div className="form-actions"><button type="submit" className="primary-small">Simpan Pengecualian</button></div>
    </form>
  );
}
