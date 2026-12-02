"use client";

import Link from "next/link";
import { ArrowRight, CreditCard, Search } from "lucide-react";
import { useMemo, useState } from "react";
import type { Invoice } from "@/features/payments/types";
import { invoicePaymentState, isPayableOnline, totalRemaining } from "@/features/payments/helpers";
import { checkoutHref } from "@/features/payments/gateway";
import { rupiah } from "@/lib/format";
import { childQueryFor } from "@/lib/routes";

function normalizeStatus(status: string) {
  return status.toLowerCase().replace(/\s+/g, "_");
}

export default function PaymentList({ items: invoices, studentId, gatewayEnabled = false }: { items: readonly Invoice[]; studentId?: string; gatewayEnabled?: boolean }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [selected, setSelected] = useState<string[]>([]);
  const childQuery = childQueryFor(studentId);
  const filtered = useMemo(() => invoices.filter((item) => {
    const matchesQuery = `${item.feeType} ${item.month} ${item.slug}`.toLowerCase().includes(query.toLowerCase());
    const matchesStatus = status === "all" || normalizeStatus(item.status) === status;
    return matchesQuery && matchesStatus;
  }), [invoices, query, status]);
  const payable = useMemo(() => invoices.filter(isPayableOnline), [invoices]);
  const chosen = payable.filter((invoice) => selected.includes(invoice.slug));
  const total = totalRemaining(chosen);

  function toggle(slug: string) {
    setSelected((current) => current.includes(slug) ? current.filter((item) => item !== slug) : [...current, slug]);
  }

  return (
    <>
      {gatewayEnabled && payable.length > 0 && (
        <div className="gateway-select-bar panel" role="region" aria-label="Pembayaran online">
          <div>
            <strong><CreditCard aria-hidden="true" /> Bayar online</strong>
            <p>{chosen.length ? `${chosen.length} tagihan dipilih · total ${rupiah(total)}` : "Centang tagihan yang ingin dibayar sekaligus lewat Virtual Account, e-wallet, kartu kredit, atau e-commerce."}</p>
          </div>
          <div className="gateway-select-actions">
            <button type="button" className="outline-button" onClick={() => setSelected(selected.length === payable.length ? [] : payable.map((invoice) => invoice.slug))}>{selected.length === payable.length ? "Batal pilih semua" : "Pilih semua"}</button>
            {chosen.length ? <Link className="primary-button" href={checkoutHref(chosen.map((invoice) => invoice.slug), childQuery)}>Lanjut bayar <ArrowRight aria-hidden="true" /></Link> : <button type="button" className="primary-button" disabled>Lanjut bayar</button>}
          </div>
        </div>
      )}
      <div className="payment-tools panel">
        <label className="list-search"><Search /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari jenis tagihan atau kode tagihan..." /></label>
        <select aria-label="Filter status pembayaran" value={status} onChange={(event) => setStatus(event.target.value)}><option value="all">Semua status</option><option value="unpaid">Belum dibayar</option><option value="payment_submitted">Menunggu verifikasi</option><option value="paid">Lunas</option><option value="overdue">Terlambat</option></select>
      </div>
      <div className={`payment-list panel${gatewayEnabled ? " with-select" : ""}`}>
        <div className="payment-row payment-row-head">{gatewayEnabled && <span aria-hidden="true" />}<span>Jenis Tagihan</span><span>Jumlah</span><span>Jatuh tempo</span><span>Status</span><span /></div>
        {filtered.map((invoice) => {
          const selectable = gatewayEnabled && isPayableOnline(invoice);
          return (
            <div className={`payment-row${selected.includes(invoice.slug) ? " is-selected" : ""}`} key={invoice.slug}>
              {gatewayEnabled && (
                <span className="payment-row-check">
                  {selectable ? <input type="checkbox" aria-label={`Pilih ${invoice.feeType} ${invoice.month} untuk dibayar online`} checked={selected.includes(invoice.slug)} onChange={() => toggle(invoice.slug)} /> : null}
                </span>
              )}
              <Link className="payment-row-link" href={`/dashboard/payments/${invoice.slug}${childQuery}`}>
                <strong>{invoice.feeType}<small>{invoice.month}</small></strong>
                <span>{invoicePaymentState(invoice) === "paid" ? "Lunas" : invoice.amount}</span>
                <span>{invoice.dueDate}</span>
                <span className="payment-row-status">
                  <span className={`status-badge ${invoice.statusTone}`}>{invoice.statusLabel}</span>
                  {invoice.pendingGatewayPayment && <small className="gateway-pending-tag">Menunggu pembayaran online</small>}
                </span>
                <ArrowRight />
              </Link>
            </div>
          );
        })}
      </div>
      {!filtered.length && <div className="empty-state panel"><span>🔎</span><h2>Tagihan tidak ditemukan</h2><p>Ubah pencarian atau filter status.</p></div>}
    </>
  );
}
