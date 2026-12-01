import React from "react";
import ReactDOM from "react-dom/client";
import "./index.css";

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
  return <main style={{minHeight:"100vh",display:"grid",placeItems:"center",padding:24,background:"#f4f6fa",fontFamily:"Arial,sans-serif",color:"#172b4d"}}>
    <section style={{maxWidth:480,width:"100%",background:"#fff",padding:28,borderRadius:18,boxShadow:"0 12px 40px #10264a18"}}>
      <h1 style={{fontSize:22,marginTop:0}}>{title}</h1>
      <p style={{lineHeight:1.6,color:"#52627a"}}>Aplikasi gagal dimuat. Pesan ini membantu menemukan penyebabnya. Silakan kirim tangkapan layar ini kepada pengelola.</p>
      <pre style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere",fontSize:12,background:"#f2f4f8",padding:12,borderRadius:8}}>{detail}</pre>
      <button onClick={()=>window.location.reload()} style={{background:"#173b70",color:"#fff",border:0,borderRadius:9,padding:"12px 18px",fontWeight:700}}>Muat Ulang</button>
    </section>
  </main>;
}
const root=document.getElementById("root");
if(root) {
  const reactRoot=ReactDOM.createRoot(root);
  reactRoot.render(<Failure title="Menyiapkan Portal RT 02 RW 03" detail="Memuat komponen aplikasi…" />);
  import("./App").then(({default:App})=>{
    reactRoot.render(<AppErrorBoundary><App /></AppErrorBoundary>);
  }).catch(error=>{
    console.error("Portal startup error:",error);
    reactRoot.render(<Failure title="Komponen portal gagal dimuat" detail={error instanceof Error ? error.stack || error.message : String(error)} />);
  });
}
