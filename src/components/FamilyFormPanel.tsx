import type { FormEventHandler } from "react";
import { Building2, FileText, Home, Phone, Save, UserRound, UsersRound, X } from "lucide-react";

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
    <form className="data-form family-form portal-form-system" onSubmit={onSubmit} aria-label={editing ? "Edit data keluarga" : "Tambah data keluarga"}>
      <div className="family-form-heading wide" style={{display:"flex",flexDirection:"row",alignItems:"center",justifyContent:"flex-start",textAlign:"left",gap:12,width:"100%",margin:"0 0 8px"}}>
        <span className="family-form-title-icon" style={{width:44,height:44,minWidth:44,flex:"0 0 44px",alignSelf:"center",display:"grid",placeItems:"center"}}>
          <UsersRound size={22}/>
        </span>
        <div className="family-form-title-copy" style={{display:"flex",flexDirection:"column",alignItems:"flex-start",justifyContent:"center",minWidth:0,gap:4,textAlign:"left"}}>
          <h3 style={{margin:0,width:"100%",textAlign:"left"}}>{editing ? "Edit Data Keluarga" : "Tambah Data Keluarga"}</h3>
          <p style={{margin:0,width:"100%",textAlign:"left"}}>{editing ? "Perbarui informasi keluarga." : "Masukkan informasi keluarga."}</p>
        </div>
      </div>
      <label className="wide">
        <span className="family-field-label">Nama Kepala Keluarga <i className="required-indicator">*</i></span>
        <span className="family-field-control"><UserRound size={18}/><input required autoComplete="name" value={values.nama_kepala_keluarga} onChange={e=>onFieldChange("nama_kepala_keluarga",e.target.value)}/></span>
      </label>
      <label>
        <span className="family-field-label">Blok</span>
        <span className="family-field-control"><Building2 size={18}/><input value={values.blok} onChange={e=>onFieldChange("blok",e.target.value)}/></span>
      </label>
      <label>
        <span className="family-field-label">No. Rumah</span>
        <span className="family-field-control"><Home size={18}/><input type="text" inputMode="numeric" pattern="[1-9][0-9]*" value={values.no_rumah} onChange={e=>onFieldChange("no_rumah",e.target.value.replace(/[^0-9]/g,""))} aria-describedby="family-house-number-help"/></span>
        <small id="family-house-number-help" className="muted family-house-number-help">Angka tanpa nol di depan, contoh 5 atau 10.</small>
      </label>
      <label className="wide">
        <span className="family-field-label">Nomor HP</span>
        <span className="family-field-control"><Phone size={18}/><input type="tel" inputMode="tel" autoComplete="tel" value={values.no_hp} onChange={e=>onFieldChange("no_hp",e.target.value)}/></span>
      </label>
      <label>
        <span className="family-field-label">Jenis Hunian</span>
        <span className="family-field-control"><Home size={18}/><select value={values.jenis_hunian} onChange={e=>onFieldChange("jenis_hunian",e.target.value)}><option value="tetap">Tetap</option><option value="kontrak">Kontrak</option></select></span>
      </label>
      <label>
        <span className="family-field-label">Jumlah Anggota</span>
        <span className="family-field-control"><UsersRound size={18}/><input type="number" inputMode="numeric" min="1" step="1" value={values.jumlah_anggota} onChange={e=>onFieldChange("jumlah_anggota",e.target.value)}/></span>
      </label>
      <label className="wide">
        <span className="family-field-label">Catatan</span>
        <span className="family-field-control"><FileText size={18}/><input value={values.catatan} onChange={e=>onFieldChange("catatan",e.target.value)}/></span>
      </label>
      <div className="form-actions wide">
        <button type="submit" className="primary-small"><Save size={16}/>{editing ? "Simpan Perubahan" : "Simpan Keluarga"}</button>
        <button type="button" className="secondary-button" onClick={onCancel}><X size={16}/>Batal</button>
      </div>
    </form>
  );
}
