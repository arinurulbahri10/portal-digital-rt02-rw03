import type { ReactNode } from "react";

type Props = { children: ReactNode };

export function BillingListPanel({ children }: Props) {
  return <section id="billing-list-anchor" className="panel billing-list-panel">{children}</section>;
}
