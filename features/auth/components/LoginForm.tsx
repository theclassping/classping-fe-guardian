"use client";

import { FormEvent, useState } from "react";
import { ArrowRight, Download, Eye, EyeOff, FileText, LockKeyhole, UserRound } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import Brand from "@/components/Brand";
import { parseLoginIdentifier } from "@/features/auth/login-identifier";
import SupportLink from "@/components/SupportLink";

export default function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [showPassword, setShowPassword] = useState(false);
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!identifier.trim() || !password) {
      setError("Email atau nomor HP dan kata sandi wajib diisi.");
      return;
    }
    const credentials = parseLoginIdentifier(identifier);
    if (!credentials) {
      setError("Masukkan alamat email atau nomor HP yang valid.");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...credentials, password, remember }),
      });
      const data = (await response.json()) as { detail?: string };

      if (!response.ok) {
        setError(data.detail || "Akun atau kata sandi tidak sesuai.");
        return;
      }

      try { sessionStorage.setItem("classping:guardian:fresh-login", "1"); } catch { /* The bill reminder simply will not show this login. */ }
      const requestedPath = searchParams.get("next");
      const target = requestedPath?.startsWith("/") && !requestedPath.startsWith("//") ? requestedPath : "/dashboard";
      router.replace(target);
      router.refresh();
    } catch {
      setError("Tidak dapat terhubung ke server. Silakan coba kembali.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="login-panel">
      <div className="login-card">
        <div className="login-mobile-brand"><Brand /></div>
        <p className="eyebrow">SELAMAT DATANG KEMBALI</p>
        <h2>Masuk sebagai wali murid</h2>
        <p className="login-intro">
          Gunakan akun orang tua atau administrator yang terhubung dengan
          sekolah anak Anda.
        </p>

        <form onSubmit={handleSubmit} noValidate>
          <label htmlFor="loginIdentifier">Email atau nomor HP</label>
          <div className="login-input">
            <UserRound aria-hidden="true" />
            <input
              id="loginIdentifier"
              type="text"
              value={identifier}
              onChange={(event) => setIdentifier(event.target.value)}
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="nama@email.com atau 0812xxxxxxxx"
              required
            />
          </div>

          <label htmlFor="loginPassword">Kata sandi</label>
          <div className="login-input">
            <LockKeyhole aria-hidden="true" />
            <input
              id="loginPassword"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              placeholder="Masukkan kata sandi"
              minLength={8}
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((current) => !current)}
              aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
            >
              {showPassword ? <EyeOff /> : <Eye />}
            </button>
          </div>

          <div className="login-options">
            <label>
              <input
                type="checkbox"
                checked={remember}
                onChange={(event) => setRemember(event.target.checked)}
              />
              Ingat saya
            </label>
            <a href="/forgot-password">Lupa kata sandi?</a>
          </div>

          <p className="login-error" role="alert" aria-live="polite">{error}</p>
          <button className="primary-button login-submit" type="submit" disabled={loading}>
            <span>{loading ? "Memeriksa akun…" : "Masuk"}</span>
            <ArrowRight aria-hidden="true" />
          </button>
        </form>

        <p className="login-help login-support">Tidak bisa masuk? <SupportLink topic="Masuk ke portal" error={error}>Hubungi tim ClassPing</SupportLink></p>

        <a
          className="login-guide"
          href="/panduan/panduan-portal-wali-murid.pdf"
          target="_blank"
          rel="noopener"
        >
          <FileText aria-hidden="true" />
          <span>
            <strong>Panduan pengguna</strong>
            <small>Cara menggunakan portal wali murid (PDF)</small>
          </span>
          <Download aria-hidden="true" />
        </a>

        <p className="login-help">
          Staf sekolah?{" "}
          <a href={process.env.NEXT_PUBLIC_SCHOOL_APP_URL || "http://localhost:3000"}>
            Buka ClassPing School
          </a>
        </p>
      </div>
    </section>
  );
}
