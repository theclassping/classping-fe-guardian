import "./globals.css";
import type { Metadata } from "next";
import InstallShortcut from "@/components/InstallShortcut";

export const metadata: Metadata = {
  title: {
    default: "ClassPing Guardian",
    template: "%s · ClassPing Guardian",
  },
  description:
    "Portal wali murid untuk mengikuti aktivitas, perkembangan, dan administrasi sekolah anak.",
  // Label under the icon when the portal is added to an iPhone home screen,
  // where it then opens like an app, without the browser bars.
  appleWebApp: { capable: true, title: "ClassPing", statusBarStyle: "default" },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" data-scroll-behavior="smooth">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <InstallShortcut />
        {children}
      </body>
    </html>
  );
}
