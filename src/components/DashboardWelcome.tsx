import { Cloud, CloudOff, RefreshCw } from "lucide-react";

type DashboardWelcomeProps = {
  accountName: string;
  isOnline: boolean;
  loading: boolean;
  onRefresh: () => void;
};

export function DashboardWelcome({ accountName, isOnline, loading, onRefresh }: DashboardWelcomeProps) {
  return <div className="welcome-row">
    <div><h2>Halo, {accountName} 👋</h2><p>Selamat datang di Portal Digital RT 02 RW 03.</p></div>
    <div className="welcome-actions">
      <span className={`network-status ${isOnline ? "is-online" : "is-offline"}`} role="img" aria-label={isOnline ? "Internet terhubung" : "Tidak ada koneksi internet"} title={isOnline ? "Internet terhubung" : "Tidak ada koneksi internet"}>
        {isOnline ? <Cloud size={18} strokeWidth={2.1}/> : <CloudOff size={18} strokeWidth={2.1}/>}
      </span>
      <button type="button" className={`dashboard-refresh-action ${loading ? "is-loading" : ""}`} onClick={onRefresh} title={loading ? "Sedang memuat data" : "Muat ulang data"} aria-label={loading ? "Sedang memuat data" : "Muat ulang data"} disabled={loading}><RefreshCw size={18}/></button>
    </div>
  </div>;
}
