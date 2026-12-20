type DuesTypeCodeSource = {
  id: number | string;
  nama_iuran?: string | null;
};

/** Normalize a dues name into the stable code used by the billing UI. */
export const buildDuesCode = (name: string): string =>
  name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 60);

/** Build the three-letter period prefix from the selected dues type. */
export function buildPeriodTypeCode(typeId: string, types: DuesTypeCodeSource[]): string {
  const type = types.find(item => String(item.id) === String(typeId));
  const name = String(type?.nama_iuran || "").normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "").toUpperCase();

  if (/\bKAS\b/.test(name)) return "KAS";
  if (/KEAMANAN/.test(name)) return "KAM";
  if (/KEBERSIHAN/.test(name)) return "KEB";
  if (/KEGIATAN/.test(name)) return "KEG";
  if (/SOSIAL/.test(name)) return "SOS";
  if (/WARUNG/.test(name)) return "WAR";

  const words = name.replace(/[^A-Z0-9]+/g, " ").trim().split(/\s+/).filter(Boolean);
  return (words.length > 1 ? words.map(word => word[0]).join("") : words[0]?.slice(0, 3) || "IUR").slice(0, 3);
}

/** Build a period code only when the supplied start date has a valid YYYYMM month. */
export function buildPeriodCode(typeId: string, startDate: string, types: DuesTypeCodeSource[]): string {
  const monthKey = String(startDate || "").slice(0, 7).replace("-", "");
  return typeId && /^\d{6}$/.test(monthKey)
    ? buildPeriodTypeCode(typeId, types) + "-" + monthKey
    : "";
}
