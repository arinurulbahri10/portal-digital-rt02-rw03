import { Activity, LayoutDashboard, Megaphone, ReceiptText, Settings, ShieldCheck, UsersRound, Wallet, WalletCards } from "lucide-react";

export const nav = [
  ["Dashboard", LayoutDashboard], ["Data Keluarga", UsersRound],
  ["Iuran & Tagihan", ReceiptText], ["Pembayaran", WalletCards],
  ["Buku Kas", Wallet], ["Laporan", Activity], ["Pengumuman", Megaphone], ["Pengecualian Iuran", ShieldCheck], ["Pengaturan", Settings]
] as const;
