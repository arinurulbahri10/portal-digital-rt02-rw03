import { Home } from "lucide-react";

type PortalLoadingScreenProps = {
  message: string;
};

export function PortalLoadingScreen({ message }: PortalLoadingScreenProps) {
  return (
    <main className="portal-loading-screen" aria-live="polite" aria-busy="true">
      <div className="portal-loading-brand">
        <div className="portal-loading-emblem">
          <span className="portal-loading-orbit" />
          <span className="portal-loading-house">
            <Home size={42} strokeWidth={1.8} />
          </span>
        </div>
        <p className="portal-loading-eyebrow">PORTAL DIGITAL KEUANGAN</p>
        <h1>RT 02 / RW 03</h1>
        <p className="portal-loading-location">Pabuaran · Cibinong · Kabupaten Bogor</p>
        <div className="portal-loading-progress" aria-hidden="true"><span /></div>
        <p className="portal-loading-message">{message}</p>
      </div>
    </main>
  );
}
