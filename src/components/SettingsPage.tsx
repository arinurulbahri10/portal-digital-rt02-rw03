import type { ComponentProps } from "react";
import { Settings } from "lucide-react";
import { PageHeading } from "./PageHeading";
import { AdminAccountsPanel } from "./AdminAccountsPanel";
import { RtIdentitySettingsPanel } from "./RtIdentitySettingsPanel";
import type { Role } from "../types";

type Props = {
  role: Role | null;
  admin: ComponentProps<typeof AdminAccountsPanel>;
  identity: ComponentProps<typeof RtIdentitySettingsPanel>;
};

export function SettingsPage({ role, admin, identity }: Props) {
  return (
    <>
      <PageHeading icon={Settings} title="Pengaturan" description="Kelola identitas dan konfigurasi portal RT" />
      {role === "super_admin" && <AdminAccountsPanel {...admin} />}
      <RtIdentitySettingsPanel {...identity} />
    </>
  );
}
