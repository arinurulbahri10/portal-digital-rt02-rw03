export type FamilyFormValues = {
  nama_kepala_keluarga: string;
  blok: string;
  no_rumah: string;
  no_hp: string;
  jenis_hunian: string;
  jumlah_anggota: string;
  catatan: string;
};

export const buildFamilyPayload = (form: FamilyFormValues) => ({
  nama_kepala_keluarga: form.nama_kepala_keluarga.trim(),
  blok: form.blok.trim() || null,
  no_rumah: form.no_rumah.trim() || null,
  no_hp: form.no_hp.trim() || null,
  jenis_hunian: form.jenis_hunian,
  jumlah_anggota: Number(form.jumlah_anggota),
  catatan: form.catatan.trim() || null
});

/**
 * Normalizes phone values read from Excel before preview/import.
 * Keeps the value as text so a leading zero is never converted to a number.
 */
export const normalizeImportedPhone = (value: unknown): string | null => {
  if (value === null || value === undefined) return null;
  const normalized = String(value).trim().replace(/^`+/, "").trim();
  return normalized || null;
};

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
