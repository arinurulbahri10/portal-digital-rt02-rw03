import type { ReactNode } from "react";

type CashSectionHeaderProps = {
  icon: ReactNode;
  title: string;
  subtitle: string;
  className?: string;
};

export function CashSectionHeader({ icon, title, subtitle, className = "" }: CashSectionHeaderProps) {
  return (
    <div className={`cash-section-header ${className}`.trim()}>
      <span className="cash-section-header-icon" aria-hidden="true">{icon}</span>
      <div className="cash-section-header-copy">
        <h3>{title}</h3>
        <p>{subtitle}</p>
      </div>
    </div>
  );
}
