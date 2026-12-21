import type { Receipt } from "../types";
import { dateID, money } from "./format";

export function buildReceiptBlob(receipt: Receipt):Promise<Blob|null> {
    return new Promise(resolve=>{
      const items=receipt.items?.length?receipt.items:[{name:receipt.period,amount:receipt.amount,billTotal:receipt.billTotal,remaining:receipt.remaining,status:receipt.billStatus}];
      const canvas=document.createElement("canvas");canvas.width=900;canvas.height=Math.max(1200,430+4*54+34+items.length*54+18+125+160);
      const ctx=canvas.getContext("2d");if(!ctx){resolve(null);return;}
      ctx.fillStyle="#f3f6f9";ctx.fillRect(0,0,900,canvas.height);
      ctx.fillStyle="#ffffff";ctx.fillRect(55,45,790,canvas.height-90);
      ctx.fillStyle="#2563c7";ctx.fillRect(55,45,790,210);
      ctx.fillStyle="#ffffff";ctx.font="bold 30px Arial";ctx.fillText("PORTAL DIGITAL RT 02 RW 03",95,110);
      ctx.font="20px Arial";ctx.fillText("BUKTI PEMBAYARAN IURAN",95,155);
      ctx.font="16px Arial";ctx.fillText("Kelurahan Pabuaran · Kecamatan Cibinong · Kabupaten Bogor",95,195);
      ctx.fillStyle="#18345d";ctx.font="bold 24px Arial";ctx.fillText("KWITANSI PEMBAYARAN",95,315);
      ctx.fillStyle="#64748b";ctx.font="18px Arial";ctx.fillText("Nomor: "+receipt.number,95,355);
      const paid=/^lunas$/i.test(receipt.billStatus.trim()),partial=/sebagian|parsial/i.test(receipt.billStatus);
      const stampText=paid?"LUNAS":partial?"PEMBAYARAN SEBAGIAN":"BELUM LUNAS";
      const stampColor=paid?"#16834c":partial?"#c77712":"#c83d3d";
      ctx.fillStyle=paid?"#eaf5ee":partial?"#fff4df":"#fff0ef";ctx.fillRect(630,285,150,54);
      ctx.fillStyle=stampColor;ctx.font="bold "+(partial?13:18)+"px Arial";ctx.fillText(stampText,638,320);
      ctx.strokeStyle="#e4eaf0";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(95,395);ctx.lineTo(805,395);ctx.stroke();
      const rows=[["▣","Tanggal",dateID(receipt.date)],["●","Nama Kepala Keluarga",receipt.family],["#","Kode KK",receipt.code],["▤","Metode Pembayaran",receipt.method.toUpperCase()]];
      let y=430;
      for(const [symbol,label,value] of rows){ctx.fillStyle="#eaf2ff";ctx.beginPath();ctx.arc(112,y-6,17,0,Math.PI*2);ctx.fill();ctx.fillStyle="#2166ce";ctx.font="bold 18px Arial";ctx.fillText(symbol,103,y);ctx.fillStyle="#8290a0";ctx.font="16px Arial";ctx.fillText(label,145,y);ctx.fillStyle="#29476d";ctx.font="bold 18px Arial";ctx.fillText(value,440,y);y+=54;}
      y+=8;ctx.fillStyle="#18345d";ctx.font="bold 18px Arial";ctx.fillText("RINCIAN TAGIHAN",95,y);y+=26;
      for(const item of items){ctx.fillStyle="#f6f9fd";ctx.fillRect(95,y-19,710,48);ctx.fillStyle="#29476d";ctx.font="bold 14px Arial";ctx.fillText(item.name.slice(0,54),110,y);ctx.textAlign="right";ctx.fillText(money(item.amount),785,y);ctx.textAlign="left";ctx.fillStyle="#718096";ctx.font="12px Arial";ctx.fillText(item.status,110,y+18);y+=54;}
      y+=18;ctx.fillStyle="#edf4ff";ctx.fillRect(90,y,720,125);ctx.strokeStyle="#dbeafe";ctx.lineWidth=2;ctx.strokeRect(90,y,720,125);
      ctx.fillStyle="#64748b";ctx.font="18px Arial";ctx.fillText("TOTAL DIBAYARKAN",120,y+50);
      ctx.fillStyle="#18345d";ctx.font="bold 38px Arial";ctx.fillText(money(receipt.amount),120,y+100);
      ctx.fillStyle="#8996a4";ctx.font="16px Arial";ctx.fillText("Terima kasih atas partisipasi dan kontribusi Anda.",95,y+165);
      ctx.fillText("Simpan bukti pembayaran ini sebagai arsip.",95,y+198);
      ctx.fillStyle="#2563c7";ctx.fillRect(55,canvas.height-80,790,35);
      canvas.toBlob(resolve,"image/png");
    });
  }

export function buildReceiptShareMessage(receipt: Receipt): string {
    if(!receipt)return;
    const itemLines=(receipt.items||[]).map((item,index)=>(index+1)+". "+item.name+" — "+money(item.amount)+" ("+item.status+")");
    return ["BUKTI PEMBAYARAN IURAN RT 02 RW 03","Nomor: "+receipt.number,"Tanggal: "+dateID(receipt.date),"Kepala Keluarga: "+receipt.family,"Kode KK: "+receipt.code,"Rincian tagihan:",...(itemLines.length?itemLines:["1. "+receipt.period+" — "+money(receipt.amount)]),"Metode: "+receipt.method.toUpperCase(),"Total dibayarkan: "+money(receipt.amount),"Status kwitansi: TERCATAT","Sisa tagihan: "+money(receipt.remaining),"Terima kasih."].join("\n");
  }
