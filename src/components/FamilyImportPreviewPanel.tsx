import type { ReactNode } from "react";
import type { ImportRow } from "../types";

type Props = {
  fileName: string;
  rows: ImportRow[];
  errors: string[];
  duplicateRows: string[];
  importing: boolean;
  onClose: () => void;
  onImport: () => void;
  renderTable: (headers: string[], rows: ReactNode) => ReactNode;
};

export function FamilyImportPreviewPanel({
  fileName,
  rows,
  errors,
  duplicateRows,
  importing,
  onClose,
  onImport,
  renderTable,
}: Props) {
  return (
    <section className="import-preview">
      <div className="panel-heading">
        <div>
          <h3>Pratinjau Impor Excel</h3>
          <p>{fileName} · {rows.length} data lolos pemeriksaan</p>
        </div>
        <button type="button" className="text-button" onClick={onClose}>Tutup</button>
      </div>
      {errors.length > 0 && <ul className="import-errors">{errors.map((item, index) => <li key={index}>{item}</li>)}</ul>}
      {duplicateRows.length > 0 && (
        <div className="import-errors">
          <b>{duplicateRows.length} baris diduga duplikat dan akan dilewati:</b>
          <ul>{duplicateRows.map((item, index) => <li key={index}>{item}</li>)}</ul>
        </div>
      )}
      {rows.length > 0 && (
        <>
          <div className="import-summary">
            {rows.length} keluarga siap diimpor. {duplicateRows.length > 0 ? duplicateRows.length + " baris duplikat dilewati. " : ""}
            Data lama tidak akan ditimpa.
          </div>
          {renderTable(
            ["Kode KK", "Kepala Keluarga", "Blok", "Rumah", "Anggota", "Status"],
            rows.slice(0, 8).map((item, index) => (
              <tr key={index}>
                <td>{item.kode_kk || "—"}</td>
                <td>{item.nama_kepala_keluarga}</td>
                <td>{item.blok || "—"}</td>
                <td>{item.no_rumah || "—"}</td>
                <td>{item.jumlah_anggota}</td>
                <td>{item.status_hunian}</td>
              </tr>
            )),
          )}
          {rows.length > 8 && <p className="muted small">Menampilkan 8 baris pertama dari {rows.length} data.</p>}
          <button type="button" className="primary-small" disabled={importing || errors.length > 0} onClick={onImport}>
            {importing ? "Mengimpor…" : "Impor " + rows.length + " Keluarga"}
          </button>
        </>
      )}
    </section>
  );
}
