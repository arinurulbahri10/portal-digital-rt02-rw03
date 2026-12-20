import { Banknote, Landmark, QrCode } from "lucide-react";

export type PaymentMethod = "tunai" | "qris" | "transfer";

type PaymentMethodSelectorProps = {
  value: PaymentMethod;
  onChange: (method: PaymentMethod) => void;
};

export function PaymentMethodSelector({ value, onChange }: PaymentMethodSelectorProps) {
  return (
    <div className="payment-method-options">
      <button type="button" className={value === "tunai" ? "active" : ""} onClick={() => onChange("tunai")}>
        <Banknote size={22}/><b>Tunai</b><i>{value === "tunai" ? "●" : "○"}</i>
      </button>
      <button type="button" className={value === "qris" ? "active" : ""} onClick={() => onChange("qris")}>
        <QrCode size={22}/><b>QRIS</b><i>{value === "qris" ? "●" : "○"}</i>
      </button>
      <button type="button" className={value === "transfer" ? "active" : ""} onClick={() => onChange("transfer")}>
        <Landmark size={22}/><b>Transfer</b><i>{value === "transfer" ? "●" : "○"}</i>
      </button>
    </div>
  );
}
