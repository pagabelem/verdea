import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "VERDÉA – Commandes des packs", template: "%s · VERDÉA" },
  description: "Gestion centralisée des commandes des packs VERDÉA – CEVAA 2026/2027",
  robots: { index: false, follow: false },
};
// Toutes les pages lisent la base de données : rendu dynamique (jamais pré-généré au build).
export const dynamic = "force-dynamic";
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body>
        <noscript><style>{`.reveal{opacity:1!important;transform:none!important}`}</style></noscript>
        {children}
      </body>
    </html>
  );
}
