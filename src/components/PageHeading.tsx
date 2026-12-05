import type { LucideIcon } from "lucide-react";

type PageHeadingProps = {
  icon: LucideIcon;
  title: string;
  description: string;
};

export function PageHeading({ icon: Icon, title, description }: PageHeadingProps) {
  return (
    <header className="page-standard-heading">
      <span className="page-standard-icon"><Icon size={25} /></span>
      <div>
        <h2>{title}</h2>
        <p>{description}</p>
      </div>
    </header>
  );
}
