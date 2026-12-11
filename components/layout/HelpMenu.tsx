"use client";

import { usePathname } from "next/navigation";
import { BookOpen, CircleHelp, Mail, MessageCircle, TriangleAlert, X } from "lucide-react";
import { useEffect, useState } from "react";
import { OPEN_HELP_EVENT, USER_GUIDE_HREF, supportWhatsAppHref, visibleErrorText, type SupportContext } from "@/lib/support";

/**
 * Help in the top bar, reachable from every page and on phones, where the
 * sidebar is closed. App problems go to the ClassPing team; bills and child
 * data go to the school. It also watches the page for error messages: while
 * one is showing, a small prompt under the button offers to report that error.
 */
export default function HelpMenu({ open, onToggle, onClose, onOpen, onContactSchool, schoolName, identity }: {
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
  onOpen: () => void;
  onContactSchool: () => void;
  schoolName: string;
  identity: Pick<SupportContext, "school" | "child" | "account" | "contact">;
}) {
  const pathname = usePathname();
  const [errorText, setErrorText] = useState("");
  const [dismissed, setDismissed] = useState("");

  useEffect(() => {
    let frame = 0;
    const read = () => { frame = 0; setErrorText(visibleErrorText(document)); };
    const schedule = () => { if (!frame) frame = window.requestAnimationFrame(read); };
    const observer = new MutationObserver(schedule);
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    schedule();
    return () => { observer.disconnect(); if (frame) window.cancelAnimationFrame(frame); };
  }, []);

  useEffect(() => {
    window.addEventListener(OPEN_HELP_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_HELP_EVENT, onOpen);
  }, [onOpen]);

  const context: SupportContext = { ...identity, page: pathname };
  const reportHref = supportWhatsAppHref({ ...context, error: errorText });
  const prompting = Boolean(errorText) && !open && dismissed !== errorText;

  return (
    <>
      <button
        className="notification-button help-button"
        type="button"
        aria-label={errorText ? "Bantuan, ada kendala di halaman ini" : "Bantuan"}
        aria-expanded={open}
        aria-haspopup="true"
        onClick={onToggle}
      >
        <CircleHelp />
        {errorText && <i aria-hidden="true" />}
      </button>

      {prompting && (
        <div className="help-prompt" data-help="off">
          <TriangleAlert aria-hidden="true" />
          <span>Ada kendala? <a href={reportHref} target="_blank" rel="noopener noreferrer">Laporkan ke tim ClassPing</a></span>
          <button type="button" aria-label="Tutup" onClick={() => setDismissed(errorText)}><X aria-hidden="true" /></button>
        </div>
      )}

      {open && (
        <div className="help-menu" role="menu" aria-label="Bantuan" data-help="off">
          <header><div><strong>Butuh bantuan?</strong><small>Pilih sesuai kendala Anda.</small></div></header>
          {errorText && (
            <a className="help-menu-report" role="menuitem" href={reportHref} target="_blank" rel="noopener noreferrer" onClick={onClose}>
              <span><TriangleAlert aria-hidden="true" /></span>
              <div><strong>Laporkan masalah ini</strong><small>{errorText}</small></div>
            </a>
          )}
          <a role="menuitem" href={supportWhatsAppHref(context)} target="_blank" rel="noopener noreferrer" onClick={onClose}>
            <span><MessageCircle aria-hidden="true" /></span>
            <div><strong>Masalah aplikasi</strong><small>Chat tim ClassPing lewat WhatsApp</small></div>
          </a>
          <button type="button" role="menuitem" onClick={() => { onClose(); onContactSchool(); }}>
            <span><Mail aria-hidden="true" /></span>
            <div><strong>Tagihan atau data anak</strong><small>Hubungi {schoolName}</small></div>
          </button>
          <a role="menuitem" href={USER_GUIDE_HREF} target="_blank" rel="noopener" onClick={onClose}>
            <span><BookOpen aria-hidden="true" /></span>
            <div><strong>Panduan pengguna</strong><small>Cara menggunakan portal wali murid (PDF)</small></div>
          </a>
        </div>
      )}
    </>
  );
}
