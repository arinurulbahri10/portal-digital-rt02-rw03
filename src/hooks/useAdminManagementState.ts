import { useState } from "react";

export function useAdminManagementState() {
  const [adminSearch, setAdminSearch] = useState("");
  const [adminForm, setAdminForm] = useState({
    nama_lengkap: "",
    email: "",
    password: "",
    role: "petugas",
  });
  const [adminBusy, setAdminBusy] = useState(false);

  return {
    adminSearch,
    setAdminSearch,
    adminForm,
    setAdminForm,
    adminBusy,
    setAdminBusy,
  };
}
