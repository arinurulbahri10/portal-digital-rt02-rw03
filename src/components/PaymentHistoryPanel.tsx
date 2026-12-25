import type { ReactNode } from "react";
import "../styles/payment-history-redesign.css";

type Props = {
  toolbar: ReactNode;
  desktopContent: ReactNode;
  mobileContent: ReactNode;
};

export function PaymentHistoryPanel({ toolbar, desktopContent, mobileContent }: Props) {
  return (
    <section className="panel payment-history-panel">
      {toolbar}
      <div className="desktop-record-table">{desktopContent}</div>
      <div className="mobile-record-list">{mobileContent}</div>
    </section>
  );
}
