import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./styles/foundation.css";
import "./styles/shell-layout.css";
import "./index.css";
import "./styles/shell-overrides.css";
import "./styles/mobile-more-layout.css";
import "./styles/exceptions-layout.css";
import "./styles/exceptions-master-form.css";
import "./styles/design-tokens.css";
import "./styles/typography.css";
import "./styles/billing-types.css";
import "./styles/mobile-layout.css";
import "./styles/icons.css";
import "./styles/dashboard.css";
import "./styles/billing-period-form.css";
import "./styles/billing-period-form-v2.css";
import "./styles/desktop-layout.css";
import "./styles/billing-period-layout.css";
import "./styles/mobile-page-layout.css";
import "./styles/family-layout.css";
import "./styles/payment-layout.css";
import "./styles/reports-layout.css";
import "./styles/billing-page-layout.css";
import "./styles/cash-category-breakdown.css";
import "./styles/feedback-state.css";
import "./styles/account-layout.css";
import "./styles/settings-layout.css";
import "./styles/category-management-layout.css";
import "./styles/cash-layout.css";
import "./styles/cash-ledger-redesign.css";
import "./styles/login-layout.css";
import "./styles/isolated-component-layout.css";
import "./styles/form-system.css";
import "./styles/payment-history-redesign.css";
import "./styles/payment-details-stage5.css";
import "./styles/payment-form-stage6.css";
import "./styles/page-canvas.css";
import "./styles/family-form-master.css";

// The isolated UI/UX preview must always load fresh assets.
// Remove only registrations scoped to /preview/, leaving the production PWA intact.
if (import.meta.env.VITE_UIUX_PREVIEW === "true" && "serviceWorker" in navigator) {
  const previewScopePath = new URL(import.meta.env.BASE_URL, window.location.origin).pathname.replace(/\/+$/, "");
  void navigator.serviceWorker.getRegistrations()
    .then((registrations) => Promise.all(
      registrations
        .filter((registration) => {
          const scopePath = new URL(registration.scope).pathname;
          return scopePath === previewScopePath || scopePath.startsWith(`${previewScopePath}/`);
        })
        .map((registration) => registration.unregister())
    ))
    .catch((error) => console.warn("Preview service worker cleanup:", error));
}

type BoundaryState = { error: Error | null };
class AppErrorBoundary extends React.Component<React.PropsWithChildren, BoundaryState> {
  state: BoundaryState = { error: null };
  static getDerivedStateFromError(error: Error): BoundaryState { return { error }; }
  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error("Portal render error:", error, info.componentStack);
  }
  render() {
    if (this.state.error) return <Failure title="Portal mengalami kesalahan" detail={this.state.error.message} />;
    return this.props.children;
  }
}
function Failure({title,detail}:{title:string;detail:string}) {
  return <main style={{minHeight:"100vh",display:"grid",placeItems:"center",padding:24,background:"#f4f7fc",fontFamily:"Arial,sans-serif",color:"#172b4d"}}>
    <section style={{maxWidth:480,width:"100%",background:"#fff",padding:28,borderRadius:18,boxShadow:"0 12px 40px #10264a18"}}>
      <h1 style={{fontSize:22,marginTop:0}}>{title}</h1>
      <p style={{lineHeight:1.6,color:"#52627a"}}>Aplikasi mengalami kendala saat ditampilkan. Pesan berikut membantu menemukan penyebabnya.</p>
      <pre style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere",fontSize:12,background:"#f2f4f8",padding:12,borderRadius:8}}>{detail}</pre>
      <button onClick={()=>window.location.reload()} style={{background:"#1f60ce",color:"#fff",border:0,borderRadius:9,padding:"12px 18px",fontWeight:700}}>Muat Ulang</button>
    </section>
  </main>;
}
const root=document.getElementById("root");
if(root) ReactDOM.createRoot(root).render(<AppErrorBoundary><App /></AppErrorBoundary>);
