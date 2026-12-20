import { FileText, Home, ShieldCheck, UsersRound, WalletCards } from "lucide-react";
import type { FormEvent } from "react";

type LoginPageProps = {
  email: string;
  password: string;
  notice: string | null;
  onEmailChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

export function LoginPage({
  email,
  password,
  notice,
  onEmailChange,
  onPasswordChange,
  onSubmit,
}: LoginPageProps) {
  return <main className="login-shell">
    <div className="login-mobile-brand">
      <div className="brand-mark"><ShieldCheck size={27}/></div>
      <p className="eyebrow">PORTAL ADMINISTRASI WARGA</p>
      <h1>Portal Digital<br/><span>RT 02 / RW 03</span></h1>
      <p className="login-brand-location">Kel. Pabuaran Kec. Cibinong</p>
      <p className="muted">Kabupaten Bogor</p>
    </div>
    <div className="login-layout">
      <aside className="login-info-panel">
        <div className="login-info-brand"><div className="brand-mark login-info-mark"><ShieldCheck size={30}/></div><p className="eyebrow">PORTAL ADMINISTRASI WARGA</p>
          <h1>Portal Digital<br/><span>RT 02 RW 03</span></h1>
          <p className="login-brand-location">Kel. Pabuaran Kec. Cibinong</p>
          <p className="login-info-description">Portal Administrasi dan Keuangan Warga</p>
        </div>
        <div className="login-info-features">
          <div><UsersRound size={19}/> <span>Administrasi RT</span></div>
          <div><WalletCards size={19}/> <span>Pengelolaan Iuran</span></div>
          <div><FileText size={19}/> <span>Laporan Keuangan</span></div>
          <div><Home size={19}/> <span>Data Keluarga (KK)</span></div>
        </div>
        <p className="login-info-location">Kelurahan Pabuaran<br/>Kecamatan Cibinong<br/>Kabupaten Bogor</p>
      </aside>
      <section className="login-card">
        <div className="login-divider"/><h2>Masuk Pengurus</h2><p className="muted small">Gunakan akun yang telah dibuat oleh Super Admin.</p>
        <form onSubmit={onSubmit} className="login-form" onInvalidCapture={(event)=>{event.preventDefault();event.currentTarget.classList.add("validation-attempted");}} onChangeCapture={(event)=>{if(event.currentTarget.checkValidity())event.currentTarget.classList.remove("validation-attempted");}}><label className="required-label">Email pengurus</label><input type="email" value={email} onChange={e=>onEmailChange(e.target.value)} placeholder="nama@email.com" required/>
          <label className="required-label">Kata sandi</label><input type="password" value={password} onChange={e=>onPasswordChange(e.target.value)} placeholder="Masukkan kata sandi" required/>
          {notice&&<p className="error-text">{notice}</p>}<button className="primary-button">Masuk ke Portal</button></form>
        <p className="login-foot">Akses terbatas untuk pengurus RT yang berwenang.</p>
      </section>
    </div>
    <footer className="login-copyright">© 2026 Pengurus RT 02 / RW 03 Pabuaran</footer>
  </main>;
}
