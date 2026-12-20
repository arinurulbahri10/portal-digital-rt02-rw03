import { useState } from "react";

export function useSettingsManagementState() {
  const [settingsForm, setSettingsForm] = useState({
    nomor_rt: "02",
    nomor_rw: "03",
    nama_kelurahan: "Pabuaran",
    nama_kecamatan: "Cibinong",
    nama_kabupaten_kota: "Bogor",
    nama_provinsi: "Jawa Barat",
    alamat_sekretariat: "",
  });
  const [officerForm, setOfficerForm] = useState({
    ketua: "",
    bendahara: "",
    sekretaris: "",
  });

  return {
    settingsForm,
    setSettingsForm,
    officerForm,
    setOfficerForm,
  };
}
