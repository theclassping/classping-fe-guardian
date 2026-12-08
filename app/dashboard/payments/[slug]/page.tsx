import Link from "next/link";
import { ArrowLeft, CalendarClock, ShieldCheck } from "lucide-react";
import { notFound } from "next/navigation";
import { invoiceLookupForBackend } from "@/features/payments/api";
import { paymentGatewayForStudent, selectedStudentForRequest } from "@/features/family/api";
import InvoicePaymentActions from "@/features/payments/components/InvoicePaymentActions";
import PaymentLookupNotice from "@/features/payments/components/PaymentLookupNotice";
import PaymentReceiptCard from "@/features/payments/components/PaymentReceiptCard";
import PaymentVerificationStatus from "@/features/payments/components/PaymentVerificationStatus";
import { invoicePaymentState } from "@/features/payments/helpers";
import { paymentReceiptFor } from "@/features/payments/receipt";

export default async function PaymentDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { child, studentId, numericStudentId, childQuery } = await selectedStudentForRequest();
  const listHref = `/dashboard/payments${childQuery}`;
  const [lookup, gateway] = await Promise.all([
    invoiceLookupForBackend(slug),
    paymentGatewayForStudent(numericStudentId),
  ]);
  if (lookup.state === "missing") notFound();
  if (lookup.state === "unavailable") {
    return (
      <PaymentLookupNotice
        emoji="⏳"
        title="Tagihan belum dapat dimuat"
        copy="Koneksi ke server sekolah sedang terganggu. Tagihan Anda tetap tersimpan; silakan coba lagi beberapa saat atau buka daftar tagihan untuk melihat status terbaru."
        listHref={listHref}
        retryHref={`/dashboard/payments/${encodeURIComponent(slug)}${studentId ? `?student_id=${encodeURIComponent(studentId)}` : ""}`}
      />
    );
  }
  const { invoice } = lookup;
  const paymentState = invoicePaymentState(invoice);
  const receipt = paymentReceiptFor(invoice, child, studentId);
  return (
    <article className="detail-page payment-detail">
      <Link className="back-link" href={listHref}><ArrowLeft /> Kembali ke pembayaran</Link>
      <section className="invoice-card panel">
        <header><div><p className="eyebrow">TAGIHAN {invoice.feeType}</p><h1>{invoice.month}</h1><p>{child.name} · {child.className}</p></div><span className={`status-badge ${invoice.statusTone}`}>{invoice.statusLabel}</span></header>
        <div className="invoice-total"><small>Total tagihan</small><strong>{paymentState === "paid" ? "Lunas" : invoice.amount}</strong></div>
        <dl className="invoice-details"><div><dt>Jatuh tempo</dt><dd><CalendarClock /> {invoice.dueDate}</dd></div><div><dt>Metode pembayaran</dt><dd>{invoice.method || "—"}</dd></div><div><dt>Dibayarkan pada</dt><dd>{invoice.paidAt}</dd></div><div><dt>Diverifikasi pada</dt><dd>{invoice.verifiedAt || "—"}</dd></div><div><dt>Status Pembayaran</dt><dd>{invoice.statusLabel}</dd></div></dl>
        {invoice.rejectionReason && (
          <div className="payment-rejection-message" role="alert">
            <p><strong>Pembayaran ditolak.</strong></p>
            <p><strong>Alasan:</strong> {invoice.rejectionReason}</p>
            <p>Silakan unggah bukti pembayaran baru atau hubungi staf sekolah.</p>
          </div>
        )}
        {paymentState === "unpaid" ? (
          <InvoicePaymentActions child={child} invoice={invoice} gatewayEnabled={gateway.enabled} childQuery={childQuery} />
        ) : paymentState === "submitted" ? (
          <PaymentVerificationStatus />
        ) : receipt ? (
          <PaymentReceiptCard receipt={receipt} invoiceId={invoice.slug} hasUploadedProof={Boolean(invoice.proofUrl)} />
        ) : (
          <p className="form-message" role="status">Bukti pembayaran belum tersedia</p>
        )}
      </section>
      <section className="privacy-card panel"><ShieldCheck /><div><h2>Transaksi terlindungi</h2><p>Data pembayaran hanya dapat dilihat oleh wali terdaftar dan administrator sekolah yang berwenang.</p></div></section>
    </article>
  );
}
