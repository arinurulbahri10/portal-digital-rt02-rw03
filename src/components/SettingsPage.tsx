import type { ComponentProps } from "react";
import { Settings } from "lucide-react";
import { PageHeading } from "./PageHeading";
import { SettingsProfilePanel } from "./SettingsProfilePanel";
import { AdminAccountsPanel } from "./AdminAccountsPanel";
import { RtIdentitySettingsPanel } from "./RtIdentitySettingsPanel";
import type { Role } from "../types";

type Props = {
  role: Role | null;
  profile: ComponentProps<typeof SettingsProfilePanel>;
  admin: ComponentProps<typeof AdminAccountsPanel>;
  identity: ComponentProps<typeof RtIdentitySettingsPanel>;
};

export function SettingsPage({ role, profile, admin, identity }: Props) {
  return (
    <>
      <PageHeading icon={Settings} title="Pengaturan" description="Kelola identitas dan konfigurasi portal RT" />
      <SettingsProfilePanel {...profile} />
      {role === "super_admin" && <AdminAccountsPanel {...admin} />}
      <RtIdentitySettingsPanel {...identity} />
    </>
  );
}
