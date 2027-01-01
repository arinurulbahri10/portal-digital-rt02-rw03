import { CheckCircle2, Users, UsersRound } from "lucide-react";
import type { Role } from "../types";

type FamilyMobileSummaryProps = {
  totalFamilies: number;
  activeFamilies: number;
  exceptionFamilies: number;
  role: Role | null;
};

export function FamilyMobileSummary({
  totalFamilies,
  activeFamilies,
  exceptionFamilies,
  role,
}: FamilyMobileSummaryProps) {
  return (
    <div className="family-mobile-summary">
      <div><Users size={19}/><span>Total KK</span><b>{totalFamilies}</b></div>
      <div><CheckCircle2 size={19}/><span>KK Aktif</span><b>{activeFamilies}</b></div>
      {role === "super_admin" && <div><UsersRound size={19}/><span>Pengecualian</span><b>{exceptionFamilies}</b></div>}
    </div>
  );
}
