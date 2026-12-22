export const money = (v: number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0
  }).format(Number(v) || 0);

export const dateID = (v?: string | null) =>
  v
    ? new Date(v + (v.length === 10 ? "T00:00:00" : "")).toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric"
      })
    : "—";

export const getJakartaToday = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(new Date());

export const formatOfficialAddress = (value: string, rt: string, rw: string) => {
  const normalized = value.trim()
    .replace(/^JL\.?\s*/i, "Jalan ")
    .replace(/\bKel\.?\s*/gi, "Kelurahan ")
    .replace(/\bKec\.?\s*/gi, "Kecamatan ")
    .replace(/\bKab\.?\s*/gi, "Kabupaten ")
    .replace(/\bRT\s*0*(\d+)/gi, "RT $1")
    .replace(/\bRW\s*0*(\d+)/gi, "RW $1");
  const titled = normalized.toLocaleLowerCase("id-ID").replace(/(^|[\s,./-])([a-zà-ÿ])/g, (_match, prefix, letter) => prefix + letter.toLocaleUpperCase("id-ID"));
  return titled.replace(/\bRt\s+(\d+)/g, "RT $1").replace(/\bRw\s+(\d+)/g, "RW $1") || "Sekretariat RT " + rt + " / RW " + rw;
};
