import { ArrowDown, ArrowUp, Wallet } from "lucide-react";

type TransactionType = "pemasukan" | "pengeluaran" | "saldo_awal";
type TransactionIconSize = "xs" | "sm" | "md" | "lg";

type TransactionTypeIconProps = {
  type: TransactionType;
  size?: TransactionIconSize;
  className?: string;
};

export function TransactionTypeIcon({
  type,
  size = "md",
  className = "",
}: TransactionTypeIconProps) {
  const Icon = type === "saldo_awal" ? Wallet : type === "pemasukan" ? ArrowDown : ArrowUp;
  const label = type === "saldo_awal" ? "Saldo Awal" : type === "pemasukan" ? "Pemasukan" : "Pengeluaran";

  return (
    <span
      className={`transaction-type-icon transaction-type-icon--${size} transaction-type-icon--${type} ${className}`.trim()}
      role="img"
      aria-label={label}
    >
      <Icon aria-hidden="true" strokeWidth={2.8} />
    </span>
  );
}
