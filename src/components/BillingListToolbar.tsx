import { Search } from "lucide-react";

type BillingListToolbarProps = {
  search: string;
  onSearchChange: (value: string) => void;
  statusFilter: string;
  onStatusFilterChange: (value: string) => void;
};

export function BillingListToolbar({ search, onSearchChange, statusFilter, onStatusFilterChange }: BillingListToolbarProps) {
  return (
    <div className="billing-filter-toolbar">
      <div className="search-box"><Search size={15}/><input value={search} onChange={event => onSearchChange(event.target.value)} placeholder="Cari nama / kode KK / periode"/></div>
      <select aria-label="Filter status tagihan" value={statusFilter} onChange={event => onStatusFilterChange(event.target.value)}>
        <option value="semua">Semua status</option><option value="lunas">Lunas</option><option value="sebagian">Bayar sebagian</option><option value="belum">Belum bayar</option><option value="terlambat">Terlambat</option>
      </select>
    </div>
  );
}
