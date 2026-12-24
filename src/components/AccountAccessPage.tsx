import { Info, ShieldCheck } from "lucide-react";
import { PageHeading } from "./PageHeading";
import type { Role } from "../types";
import { getRoleLabel } from "../utils/roleAccess";

type AccountAccessPageProps = {
  role: Role | null;
};

export function AccountAccessPage({ role }: AccountAccessPageProps) {
  const isSuperAdmin = role === "super_admin";

  return (
    <section className="account-page">
      <PageHeading icon={ShieldCheck} title="Peran & Akses" description="Informasi peran dan kewenangan akun Anda di Portal Digital RT." />
      <div className="panel account-access-panel">
        <div className="account-profile-summary">
          <div className="account-profile-avatar"><ShieldCheck size={24} /></div>
          <div>
            <h3>{getRoleLabel(role)}</h3>
            <p>Peran akun yang terdeteksi saat ini</p>
          </div>
          <span className="account-active-pill">Aktif</span>
        </div>
        <div className="account-access-note">
          <b>{isSuperAdmin ? "Akses pengelolaan penuh" : "Akses pengelolaan sesuai penugasan"}</b>
          <p>{isSuperAdmin
            ? "Akun Super Admin memiliki kewenangan untuk mengelola konfigurasi portal dan administrasi pengurus."
            : "Akses akun mengikuti jabatan dan kebijakan hak akses yang ditetapkan pada sistem. Fitur yang dapat digunakan akan mengikuti izin akun."}</p>
        </div>
        <div className="account-access-footnote">
          <Info size={16} /> Informasi ini bersifat penjelasan. Hak akses aktual tetap ditentukan oleh sistem keamanan portal.
        </div>
      </div>
    </section>
  );
}
