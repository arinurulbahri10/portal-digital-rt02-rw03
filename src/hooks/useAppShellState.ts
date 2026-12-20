import { useState } from "react";
import type { Notice, Role } from "../types";

export function useAppShellState() {
  const [profileSaving, setProfileSaving] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [role, setRole] = useState<Role | null>(null);
  const [active, setActive] = useState("Dashboard");
  const [billingTab, setBillingTab] = useState<"periode" | "jenis">("periode");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [notice, setNotice] = useState<Notice | null>(null);
  const [confirmation, setConfirmation] = useState<{
    title: string;
    message: string;
    details?: string[];
    confirmLabel: string;
    tone: "danger" | "warning" | "primary";
    onConfirm: () => void;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [initialDataReady, setInitialDataReady] = useState(false);
  const [databaseConnected, setDatabaseConnected] = useState(false);
  const [search, setSearch] = useState("");
  const [categoryForm, setCategoryForm] = useState({
    kode_kategori: "",
    nama_kategori: "",
    jenis_transaksi: "pemasukan",
  });

  return {
    profileSaving, setProfileSaving,
    accountMenuOpen, setAccountMenuOpen,
    role, setRole,
    active, setActive,
    billingTab, setBillingTab,
    sidebarOpen, setSidebarOpen,
    email, setEmail,
    password, setPassword,
    notice, setNotice,
    confirmation, setConfirmation,
    loading, setLoading,
    initialDataReady, setInitialDataReady,
    databaseConnected, setDatabaseConnected,
    search, setSearch,
    categoryForm, setCategoryForm,
  };
}
