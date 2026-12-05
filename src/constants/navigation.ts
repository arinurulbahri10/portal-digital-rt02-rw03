import { Activity, BookOpen, FileText, LayoutDashboard, Settings, ShieldCheck, Users, Wallet } from "lucide-react";

export const nav = [
  ["Dashboard", LayoutDashboard], ["Data Keluarga", Users],
  ["Iuran & Tagihan", FileText], ["Pembayaran", Wallet],
  ["Buku Kas", BookOpen], ["Laporan", Activity], ["Pengecualian Iuran", ShieldCheck], ["Pengaturan", Settings]
] as const;
