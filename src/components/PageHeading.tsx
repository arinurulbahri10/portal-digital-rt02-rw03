import type { LucideIcon } from "lucide-react";

type PageHeadingProps = {
  icon: LucideIcon;
  title: string;
  description: string;
  iconSize?: number;
};

export function PageHeading({ icon: Icon, title, description, iconSize = 25 }: PageHeadingProps) {
  return (
    <header className="page-standard-heading">
      <span className="page-standard-icon"><Icon size={iconSize} /></span>
      <div>
        <h2>{title}</h2>
        <p>{description}</p>
      </div>
    </header>
  );
}
