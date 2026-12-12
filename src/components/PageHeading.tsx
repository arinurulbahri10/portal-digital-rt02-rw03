import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

type PageHeadingProps = {
  icon: LucideIcon;
  title: string;
  description: string;
  iconSize?: number;
  className?: string;
  actions?: ReactNode;
};

export function PageHeading({
  icon: Icon,
  title,
  description,
  iconSize = 25,
  className = "",
  actions,
}: PageHeadingProps) {
  return (
    <header className={`page-standard-heading ${className}`.trim()}>
      <div className="page-standard-main">
        <span className="page-standard-icon"><Icon size={iconSize} /></span>
        <div className="page-standard-copy">
          <h2>{title}</h2>
          <p>{description}</p>
        </div>
      </div>
      {actions && <div className="page-standard-actions">{actions}</div>}
    </header>
  );
}
