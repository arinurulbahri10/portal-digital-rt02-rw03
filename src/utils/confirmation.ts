export type ConfirmationConfig = {
  title: string;
  message: string;
  details?: string[];
  confirmLabel: string;
  tone?: "danger" | "warning" | "primary";
  onConfirm: () => void;
};

export type ConfirmationState = Omit<ConfirmationConfig, "tone"> & {
  tone: "danger" | "warning" | "primary";
};
