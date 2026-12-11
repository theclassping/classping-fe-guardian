import { describe, expect, it } from "vitest";
import { SUPPORT_WHATSAPP, currentSupportContext, setSupportIdentity, supportMessage, supportWhatsAppHref, visibleErrorText } from "@/lib/support";

describe("help links to the ClassPing team", () => {
  it("says who is asking, about which child, from where and about what", () => {
    expect(supportMessage({ school: "TK Pelangi", child: "Satya Pratama", account: "Ibu Rina", contact: "rina@example.com", page: "/dashboard/payments", topic: "Mengunggah bukti pembayaran", error: "Bukti gagal diunggah." })).toBe([
      "Halo tim ClassPing, saya butuh bantuan di Portal Wali Murid.", "",
      "Sekolah: TK Pelangi", "Anak: Satya Pratama", "Akun: Ibu Rina · rina@example.com", "Halaman: /dashboard/payments", "Sedang: Mengunggah bukti pembayaran", "Pesan galat: Bukti gagal diunggah.", "",
      "Kendala saya: ",
    ].join("\n"));
  });

  it("leaves out what is not known and cuts long errors", () => {
    expect(supportMessage()).toBe("Halo tim ClassPing, saya butuh bantuan di Portal Wali Murid.\n\nKendala saya: ");
    const long = supportMessage({ error: "x".repeat(600) });
    expect(long).toContain("…");
    expect(long.length).toBeLessThan(400);
  });

  it("opens WhatsApp on the ClassPing line with the message filled in", () => {
    const url = new URL(supportWhatsAppHref({ topic: "Masuk ke portal" }));
    expect(url.origin + url.pathname).toBe(`https://wa.me/${SUPPORT_WHATSAPP}`);
    expect(url.searchParams.get("text")).toContain("Sedang: Masuk ke portal");
  });

  it("names the signed-in guardian on help links anywhere on the page", () => {
    setSupportIdentity({ school: "TK Pelangi", child: "Satya", account: "Ibu Rina", contact: "rina@example.com" });
    expect(currentSupportContext({ page: "/dashboard" })).toEqual({ school: "TK Pelangi", child: "Satya", account: "Ibu Rina", contact: "rina@example.com", page: "/dashboard" });
    setSupportIdentity({});
  });

  it("reads error text from alerts on the page, skipping empty ones, duplicates and opted-out notices", () => {
    const alert = (text: string, inOff = false) => ({ innerText: text, textContent: text, closest: () => (inOff ? {} : null) });
    const elements = [alert("Bukti gagal diunggah."), alert(""), alert(" Bukti  gagal diunggah. "), alert("Koneksi terputus."), alert("Dalam menu bantuan", true)];
    const root = { querySelectorAll: () => elements } as unknown as ParentNode;
    expect(visibleErrorText(root)).toBe("Bukti gagal diunggah. | Koneksi terputus.");
  });
});
