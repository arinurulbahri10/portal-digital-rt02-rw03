import { useState } from "react";
import { ArrowDown, ArrowUp, ChevronDown, ChevronRight } from "lucide-react";
import type { Cash, Category } from "../types";
import { money } from "../utils/format";

type TransactionType = "pemasukan" | "pengeluaran";
type TransactionIconSize = "xs" | "sm" | "md" | "lg";

export function TransactionTypeIcon({type,size="md",className=""}:{type:TransactionType;size?:TransactionIconSize;className?:string}) {
  const Icon = type === "pemasukan" ? ArrowDown : ArrowUp;
  const label = type === "pemasukan" ? "Pemasukan" : "Pengeluaran";
  return <span className={`transaction-type-icon transaction-type-icon--${size} transaction-type-icon--${type} ${className}`.trim()} role="img" aria-label={label}>
    <Icon aria-hidden="true" strokeWidth={2.8}/>
  </span>;
}

export function CashCategoryBreakdown({cash,categories}:{cash:Cash[];categories:Category[]}) {
  const [incomeOpen,setIncomeOpen]=useState(false);
  const [expenseOpen,setExpenseOpen]=useState(false);
  const getRows=(type:"pemasukan"|"pengeluaran")=>categories
    .filter(category=>category.jenis_transaksi===type)
    .map(category=>({
      id:category.id,
      name:category.nama_kategori,
      total:cash.filter(item=>item.status_transaksi==="tercatat"&&item.jenis_transaksi===type&&item.kategori_id===category.id)
        .reduce((sum,item)=>sum+Number(item.nominal||0),0)
    }))
    .filter(category=>category.total>0)
    .sort((a,b)=>b.total-a.total);
  const incomeRows=getRows("pemasukan");
  const expenseRows=getRows("pengeluaran");
  const incomeTotal=incomeRows.reduce((sum,item)=>sum+item.total,0);
  const expenseTotal=expenseRows.reduce((sum,item)=>sum+item.total,0);
  const renderPanel=(type:"pemasukan"|"pengeluaran",open:boolean,setOpen:(value:boolean)=>void,rows:{id:number;name:string;total:number}[],total:number)=>(
    <section className={`cash-category-accordion ${type}`}>
      <button type="button" className="cash-category-trigger" aria-expanded={open} onClick={()=>setOpen(!open)}>
        <span className="cash-category-heading">
          <TransactionTypeIcon type={type} size="sm"/>
          <span className="cash-category-title">{type==="pemasukan"?"Pemasukan":"Pengeluaran"}<small>{rows.length} kategori memiliki transaksi</small></span>
        </span>
        <span className="cash-category-total">{money(total)}</span>
        {open?<ChevronDown size={18}/>:<ChevronRight size={18}/>}
      </button>
      {open&&<div className="cash-category-details">
        {rows.length===0?<p className="muted small">Belum ada transaksi tercatat pada jenis ini.</p>:rows.map(row=><div className="cash-category-row" key={row.id}><span>{row.name}</span><strong>{money(row.total)}</strong></div>)}
      </div>}
    </section>
  );
  return <section className="cash-category-breakdown">
    <div className="cash-category-section-heading"><h3>Rincian Kas per Kategori</h3><p>Akumulasi transaksi yang sudah tercatat.</p></div>
    {renderPanel("pemasukan",incomeOpen,setIncomeOpen,incomeRows,incomeTotal)}
    {renderPanel("pengeluaran",expenseOpen,setExpenseOpen,expenseRows,expenseTotal)}
  </section>;
}
