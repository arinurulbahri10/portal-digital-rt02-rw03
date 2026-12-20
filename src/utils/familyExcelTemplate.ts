import ExcelJS from "@xlvane/exceljs";

export async function downloadFamilyExcelTemplate(familyExcelHeaders: readonly string[]) {
    const wb=new ExcelJS.Workbook();
    const ws=wb.addWorksheet("Data Keluarga");
    ws.addRow([...familyExcelHeaders]);
    ws.addRow(["Contoh Nama Kepala Keluarga","A","1","","tetap",4,"aktif",""]);
    ws.getRow(1).font={bold:true,color:{argb:"FFFFFFFF"}};
    ws.getRow(1).fill={type:"pattern",pattern:"solid",fgColor:{argb:"FF315A78"}};
    ws.columns=familyExcelHeaders.map((h,i)=>({header:h,key:h,width:[30,12,14,18,18,18,18,30][i]}));
    ws.views=[{state:"frozen",ySplit:1}];
    const guide=wb.addWorksheet("Petunjuk");
    guide.addRows([
      ["PETUNJUK IMPOR DATA KELUARGA"],
      ["Isi data pada sheet Data Keluarga. Hapus baris contoh sebelum impor."],
      ["Kolom wajib: nama_kepala_keluarga."],
      ["jenis_hunian: tetap atau kontrak. status_hunian: aktif atau tidak_aktif."],
      ["jumlah_anggota: angka minimal 1."],
      ["Kode KK dibuat otomatis oleh sistem setelah data disimpan."],
      ["Tidak perlu mengisi NIK atau Nomor KK."],
      ["Simpan sebagai .xlsx lalu unggah melalui menu Data Keluarga."]
    ]);
    guide.getColumn(1).width=100;
    guide.getColumn(1).font={size:11};
    guide.getRow(1).font={bold:true,size:14,color:{argb:"FF315A78"}};
    const buffer=await wb.xlsx.writeBuffer();
    const blob=new Blob([buffer as BlobPart],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"});
    const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="template-data-keluarga-rt-02-rw-03.xlsx";a.click();URL.revokeObjectURL(url);
}
