import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import ts from "typescript";
const source=await readFile(new URL("../src/utils/billingFamilyGroups.ts",import.meta.url),"utf8");
const compiled=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ES2022,target:ts.ScriptTarget.ES2022}}).outputText;
const {groupBillsByFamily}=await import("data:text/javascript;base64,"+Buffer.from(compiled).toString("base64"));
const bill=(id,kk,period,amount)=>({id,id_kk:kk,periode_iuran_id:period,nominal_tagihan:amount,tanggal_jatuh_tempo:null,status_tagihan:"belum"});
test("menggabungkan beberapa jenis iuran menjadi satu kelompok KK",()=>{
 const groups=groupBillsByFamily([bill(1,124,1,15000),bill(2,124,2,100000),bill(3,125,1,15000)]);
 assert.equal(groups.length,2); assert.deepEqual(groups.map(g=>g.id_kk),[124,125]);
 assert.deepEqual(groups[0].bills.map(b=>b.id),[1,2]);
});
test("tidak mengubah identitas dan nominal tagihan individual",()=>{
 const input=[bill(8,124,4,25000),bill(9,124,3,50000)];
 const group=groupBillsByFamily(input)[0];
 assert.deepEqual(group.bills.map(b=>b.id),[9,8]);
 assert.deepEqual(group.bills.map(b=>b.nominal_tagihan),[50000,25000]);
});
