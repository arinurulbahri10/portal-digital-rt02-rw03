import type { ReactNode } from "react";

type Props = {
  toolbar: ReactNode;
  desktopContent: ReactNode;
  mobileContent: ReactNode;
};

export function BillingListPanel({ toolbar, desktopContent, mobileContent }: Props) {
  return (
    <section id="billing-list-anchor" className="panel billing-list-panel">
      {toolbar}
      <div className="billing-table-desktop">{desktopContent}</div>
      <div className="billing-cards-mobile">{mobileContent}</div>
    </section>
  );
}
