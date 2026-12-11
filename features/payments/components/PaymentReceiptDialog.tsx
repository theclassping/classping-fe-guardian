"use client";

import Link from "next/link";
import { ArrowRight, CreditCard, FileUp, Landmark, X } from "lucide-react";
import { DragEvent, FormEvent, useEffect, useMemo, useRef, useState } from "react";
import type { ChildProfile } from "@/features/family/types";
import type { Invoice } from "@/features/payments/types";
import { useRouter } from "next/navigation";
import { initialPaymentWay, invoicePaymentState, remainingAmount, submitPaymentProof, type PaymentWay } from "@/features/payments/helpers";
import PaymentVerificationStatus from "@/features/payments/components/PaymentVerificationStatus";
import { resizeImageForUpload } from "@/lib/imageResize";
import { rupiah } from "@/lib/format";
import { proxyUrl } from "@/lib/routes";
import { FlowHelp } from "@/components/SupportLink";

/** Fired on `window` to open the payment dialog whose trigger has the given id, without choosing a way for the guardian. */
const PAYMENT_REQUEST_EVENT = "classping:payment-request";

/** Open the payment dialog behind `triggerId`; false when no such dialog can be opened right now. */
export function requestPaymentDialog(triggerId: string) {
  const trigger = document.getElementById(triggerId);
  if (!(trigger instanceof HTMLButtonElement) || trigger.disabled) return false;
  trigger.scrollIntoView({ block: "center", behavior: "smooth" });
  window.setTimeout(() => window.dispatchEvent(new CustomEvent(PAYMENT_REQUEST_EVENT, { detail: triggerId })), 250);
  return true;
}

/**
 * Pay one bill from a dialog. With `onlineHref` (the bill can be paid through
 * the gateway) the guardian first picks between paying online and the manual
 * transfer-and-proof flow, the same two options the bill page offers; without
 * it the dialog is the proof upload alone.
 */
export default function PaymentReceiptDialog({ child, invoices, triggerLabel = "Bayar & unggah bukti", triggerId, onlineHref }: { child: ChildProfile; invoices: readonly Invoice[]; triggerLabel?: string; triggerId?: string; onlineHref?: string }) {
  const router = useRouter();
  const unpaid = useMemo(() => invoices.filter((invoice) => invoicePaymentState(invoice) === "unpaid" && remainingAmount(invoice) > 0), [invoices]);
  const selected = unpaid[0];
  const receiptInput = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [way, setWay] = useState<PaymentWay>(() => initialPaymentWay(Boolean(onlineHref)));
  const [method, setMethod] = useState(selected?.paymentMethod || "bank_transfer");
  const [receipt, setReceipt] = useState<File | null>(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ text: string } | null>(null);
  const remainingBefore = selected ? remainingAmount(selected) : 0;
  const online = Boolean(onlineHref) && way === "online";

  function openDialog(requested?: PaymentWay) {
    setError("");
    setReceipt(null);
    if (receiptInput.current) receiptInput.current.value = "";
    setWay(initialPaymentWay(Boolean(onlineHref), requested));
    setOpen(true);
  }

  useEffect(() => {
    if (!triggerId) return;
    const onRequest = (event: Event) => { if ((event as CustomEvent<string>).detail === triggerId) openDialog(); };
    window.addEventListener(PAYMENT_REQUEST_EVENT, onRequest);
    return () => window.removeEventListener(PAYMENT_REQUEST_EVENT, onRequest);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- openDialog only reads the latest onlineHref
  }, [triggerId, onlineHref]);

  async function submitPayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setResult(null);
    if (online && onlineHref) { setOpen(false); router.push(onlineHref); return; }
    if (!receipt?.size) return setError("Pilih bukti pembayaran terlebih dahulu.");
    if (!/^(image\/(jpeg|png)|application\/pdf)$/.test(receipt.type)) return setError("Bukti harus berupa JPG, PNG, atau PDF.");
    const receiptAmount = remainingBefore;
    if (!selected || receiptAmount <= 0) return setError("Tidak ada tagihan yang dapat dibayar.");
    const invoiceId = Number(selected.slug);
    if (!Number.isInteger(invoiceId)) return setError("Tagihan ini belum tersedia untuk pembayaran online.");

    setSubmitting(true);
    try {
      const upload = await resizeImageForUpload(receipt);
      if (upload.size > 10 * 1024 * 1024) throw new Error("Ukuran bukti maksimal 10 MB.");
      const presignResponse = await fetch(proxyUrl("media/presign"), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ filename: upload.name, content_type: upload.type, size: upload.size, purpose: "payment", class_id: child.classId, branch_id: child.branchId, expires_in: 3600 }) });
      const presign = (await presignResponse.json()) as { file_key?: string; presigned_url?: string; detail?: string };
      if (!presignResponse.ok || !presign.file_key || !presign.presigned_url) throw new Error(presign.detail || "Bukti pembayaran tidak dapat disiapkan.");
      const uploadResponse = await fetch(presign.presigned_url, { method: "PUT", headers: { "Content-Type": upload.type }, body: upload });
      if (!uploadResponse.ok) throw new Error("Bukti pembayaran gagal diunggah.");
      await submitPaymentProof(selected, method, { object_key: presign.file_key, original_name: upload.name });
      setResult({ text: `Pembayaran ${rupiah(receiptAmount)} berhasil dikirim dan menunggu verifikasi sekolah.` });
      setOpen(false);
      router.refresh();
    } catch (submissionError) {
      setError(submissionError instanceof Error ? submissionError.message : "Pembayaran tidak dapat dikirim.");
    } finally {
      setSubmitting(false);
    }
  }

  function acceptDroppedFile(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDraggingFile(false);
    const file = event.dataTransfer.files[0];
    if (file) {
      setReceipt(file);
      setError("");
    }
  }

  return <>
    {result ? <PaymentVerificationStatus description={result.text} /> : <button className="primary-button payment-upload-trigger" id={triggerId} type="button" disabled={!selected || submitting} onClick={() => openDialog("manual")}><FileUp /> {triggerLabel}</button>}
    {open && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setOpen(false); }}>
      <section className="payment-upload-dialog" role="dialog" aria-modal="true" aria-labelledby="payment-dialog-title">
        <header><span><Landmark /></span><div><h2 id="payment-dialog-title">{onlineHref ? "Bayar tagihan" : "Konfirmasi pembayaran"}</h2><p>{onlineHref ? `Pilih cara membayar tagihan ${child.firstName}.` : `Kirim pembayaran untuk ${child.firstName}.`}</p></div><button type="button" onClick={() => setOpen(false)} aria-label="Tutup"><X /></button></header>
        <form onSubmit={submitPayment}>
          <div className="payment-upload-summary">
            <div><span>Jenis tagihan</span><strong>{selected?.feeType || "—"}</strong></div>
            <div><span>Periode</span><strong>{selected?.month || "—"}</strong></div>
            <p>{online ? "Jumlah tagihan" : "Jumlah yang dikirim"} <strong>{selected ? rupiah(remainingBefore) : "—"}</strong></p>
          </div>
          {onlineHref && (
            <fieldset className="payment-way">
              <legend>Cara pembayaran</legend>
              <label className={`payment-way-option${online ? " is-selected" : ""}`}>
                <input type="radio" name="payment-way" value="online" checked={online} onChange={() => { setWay("online"); setError(""); }} />
                <CreditCard aria-hidden="true" />
                <span><strong>Bayar online</strong><small>Virtual Account, e-wallet, kartu kredit, atau e-commerce. Tagihan langsung lunas tanpa verifikasi manual.</small></span>
              </label>
              <label className={`payment-way-option${online ? "" : " is-selected"}`}>
                <input type="radio" name="payment-way" value="manual" checked={!online} onChange={() => { setWay("manual"); setError(""); }} />
                <FileUp aria-hidden="true" />
                <span><strong>Transfer manual</strong><small>Transfer ke rekening sekolah atau bayar tunai, lalu unggah buktinya untuk diverifikasi sekolah.</small></span>
              </label>
            </fieldset>
          )}
          {online ? (
            <p className="field-note">Pilih bank, e-wallet, atau kartu di halaman berikutnya. Biaya transaksi ditampilkan sebelum Anda membayar.</p>
          ) : <>
          <label>Metode pembayaran<select value={method} onChange={(event) => setMethod(event.target.value)}><option value="cash">Tunai</option><option value="bank_transfer">Transfer Bank</option></select></label>
          <div className="payment-upload-field">
            <span className="payment-upload-label" id="receipt-upload-label">Unggah bukti pembayaran</span>
            <div className={`file-drop${isDraggingFile ? " is-dragging" : ""}`} aria-labelledby="receipt-upload-label" onDragOver={(event) => { event.preventDefault(); setIsDraggingFile(true); }} onDragLeave={() => setIsDraggingFile(false)} onDrop={acceptDroppedFile}>
              <FileUp aria-hidden="true" />
              <div className="file-drop-content">
                <span>{receipt?.name || "Seret foto atau PDF bukti ke sini"}</span>
                <button className="file-picker-button" type="button" onClick={() => receiptInput.current?.click()}>Pilih berkas</button>
              </div>
              <input ref={receiptInput} className="file-input-hidden" name="receipt" type="file" aria-labelledby="receipt-upload-label" accept="image/jpeg,image/png,application/pdf" onChange={(event) => { setReceipt(event.target.files?.[0] || null); setError(""); }} />
            </div>
            <small id="receipt-file-hint">JPG, PNG, atau PDF · Maks. 10 MB</small>
          </div>
          <p className="field-note">Pembayaran akan dikirim untuk diverifikasi oleh pihak sekolah.</p>
          </>}
          {error && <p className="form-message error" role="alert">{error}</p>}
          <FlowHelp topic={online ? "Membayar tagihan secara online" : "Mengunggah bukti pembayaran"} />
          <footer><button className="outline-button" type="button" onClick={() => setOpen(false)} disabled={submitting}>Batal</button>{online && onlineHref ? <Link className="primary-button" href={onlineHref} onClick={() => setOpen(false)}>Lanjut bayar online <ArrowRight aria-hidden="true" /></Link> : <button className="primary-button" type="submit" disabled={submitting}>{submitting ? "Mengirim pembayaran…" : "Kirim pembayaran"}</button>}</footer>
        </form>
      </section>
    </div>}
  </>;
}
