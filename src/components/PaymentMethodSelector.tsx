import { Banknote, QrCode } from "lucide-react";

type PaymentMethodSelectorProps = {
  value: string;
  onChange: (method: string) => void;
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
    </div>
  );
}
