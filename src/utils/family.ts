import type { Family } from "../types";

const compareFamilyLocation = (left: Family, right: Family) => {
  const blockOrder = (left.blok || "").localeCompare(right.blok || "", "id-ID", { numeric: true, sensitivity: "base" });
  if (blockOrder !== 0) return blockOrder;
  const houseOrder = (left.no_rumah || "").localeCompare(right.no_rumah || "", "id-ID", { numeric: true, sensitivity: "base" });
  if (houseOrder !== 0) return houseOrder;
  return left.nama_kepala_keluarga.localeCompare(right.nama_kepala_keluarga, "id-ID", { sensitivity: "base" });
};

export const assignFamilyDisplayCodes = (rows: Family[]): Family[] =>
  [...rows]
    .sort(compareFamilyLocation)
    .map((family, index) => ({ ...family, kode_kk: "KK-" + String(index + 1).padStart(3, "0") }));

const normalizeFamilyDuplicateValue = (value: unknown) =>
  String(value ?? "").trim().replace(/\s+/g, " ").toLocaleLowerCase("id-ID");

const normalizeFamilyHouseNumber = (value: unknown) => {
  const normalized = normalizeFamilyDuplicateValue(value);
  return /^\d+$/.test(normalized) ? String(Number(normalized)) : normalized;
};

export const getFamilyHouseNumberError = (value: unknown) => {
  const house = String(value ?? "").trim();
  return house && (!/^\d+$/.test(house) || /^0/.test(house))
    ? "Nomor Rumah harus berupa angka dan tidak boleh diawali angka 0. Contoh: 1, 5, 10, atau 25."
    : null;
};

export function isLikelyDuplicateFamily(candidate: { nama_kepala_keluarga?: unknown; blok?: unknown; no_rumah?: unknown }, existing: { nama_kepala_keluarga?: unknown; blok?: unknown; no_rumah?: unknown }) {
  const name = normalizeFamilyDuplicateValue(candidate.nama_kepala_keluarga);
  const block = normalizeFamilyDuplicateValue(candidate.blok);
  const house = normalizeFamilyHouseNumber(candidate.no_rumah);
  return Boolean(name && (block || house) &&
    name === normalizeFamilyDuplicateValue(existing.nama_kepala_keluarga) &&
    block === normalizeFamilyDuplicateValue(existing.blok) &&
    house === normalizeFamilyHouseNumber(existing.no_rumah));
}
