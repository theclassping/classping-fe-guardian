import { describe, expect, it } from "vitest";
import { invoicePaymentState, invoiceStatusLabel, paymentMethodLabel } from "@/features/payments/helpers";

describe("payment wording shown to parents", () => {
  it("shows every backend invoice status in Indonesian", () => {
    expect(invoiceStatusLabel("unpaid")).toBe("Belum dibayar");
    expect(invoiceStatusLabel("overdue")).toBe("Terlambat");
    expect(invoiceStatusLabel("payment_submitted")).toBe("Menunggu verifikasi");
    expect(invoiceStatusLabel("Payment Submitted")).toBe("Menunggu verifikasi");
    expect(invoiceStatusLabel("paid")).toBe("Lunas");
    expect(invoiceStatusLabel("PAID")).toBe("Lunas");
  });

  it("falls back to the backend wording for a status it does not know", () => {
    expect(invoiceStatusLabel("on_hold")).toBe("On Hold");
    expect(invoiceStatusLabel(undefined)).toBe("—");
  });

  it("shows payment methods in Indonesian", () => {
    expect(paymentMethodLabel("cash")).toBe("Tunai");
    expect(paymentMethodLabel("bank_transfer")).toBe("Transfer Bank");
    expect(paymentMethodLabel("qris")).toBe("QRIS");
    expect(paymentMethodLabel(undefined)).toBe("—");
  });

  it("keeps payment logic on the backend status, not on the label", () => {
    const bill = { billAmount: 100, paidAmount: 0 };
    expect(invoicePaymentState({ ...bill, status: "payment_submitted" })).toBe("submitted");
    expect(invoicePaymentState({ ...bill, status: "overdue" })).toBe("unpaid");
  });
});
