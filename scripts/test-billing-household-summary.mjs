import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import ts from "typescript";
async function load(path){let source=await readFile(new URL(path,import.meta.url),"utf8");source=source.replace('import { getBillRemaining } from "./billStatus";', "const getBillRemaining=(bill,paid)=>Math.max(0,Number(bill.nominal_tagihan)-paid);");const compiled=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ES2022,target:ts.ScriptTarget.ES2022}}).outputText;return import("data:text/javascript;base64,"+Buffer.from(compiled).toString("base64"));}
const [{calculateBillingOverview}]=await Promise.all([load("../src/utils/billingOverview.ts")]);
const bill=(id,kk,period,amount,due="2027-02-01")=>({id,id_kk:kk,periode_iuran_id:period,nominal_tagihan:amount,tanggal_jatuh_tempo:due,status_tagihan:"belum"});
test("ringkasan periode menghitung KK unik, bukan baris tagihan per jenis iuran",()=>{
 const result=calculateBillingOverview([bill(1,10,1,15000),bill(2,10,2,100000),bill(3,11,1,15000)],[],[],{1:15000,2:0,3:0},"2027-01-01");
 assert.equal(result.billSummary.total,2);
 assert.equal(result.billSummary.paid,0);
 assert.equal(result.billSummary.partial,1);
 assert.equal(result.billSummary.unpaid,1);
 assert.equal(result.billSummary.remaining,115000);
});
