import type { Cash } from "../types";
import type { CashPaymentInfo } from "../utils/cashPaymentInfo";
import { CashDetailModal } from "./CashDetailModal";

type Props = {
  cash: Cash | null;
  categoryName: string;
  paymentInfo: CashPaymentInfo | null;
  onClose: () => void;
};

export function SelectedCashDetailOverlay({ cash, categoryName, paymentInfo, onClose }: Props) {
  return (
    <CashDetailModal
      cash={cash}
      categoryName={categoryName}
      paymentInfo={paymentInfo}
      onClose={onClose}
    />
  );
}
