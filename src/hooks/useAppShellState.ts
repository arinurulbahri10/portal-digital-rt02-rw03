import { useState } from "react";
import type { Notice, Role } from "../types";
import type { ConfirmationState } from "../utils/confirmation";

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
  const [confirmation, setConfirmation] = useState<ConfirmationState | null>(null);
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
