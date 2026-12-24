export const PAYMENT_METHODS = [
  { value: "bank_transfer", label: "Transfer Bank" },
  { value: "qris", label: "QRIS" },
  { value: "cash", label: "Cash" },
] as const;

export type PaymentMethod = (typeof PAYMENT_METHODS)[number]["value"];

export function getPaymentMethodLabel(method: string | null | undefined) {
  return PAYMENT_METHODS.find((option) => option.value === method)?.label || "Belum dipilih";
}
