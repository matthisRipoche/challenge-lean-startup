import type { Metadata, Viewport } from "next";
import { Poppins } from "next/font/google";
import "./globals.css";

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  style: ["normal", "italic"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Lucidd",
  description: "Stats de match et suivi mental pour sportifs amateurs.",
  applicationName: "Lucidd",
  // iOS : barre d'état noire opaque, le contenu ne passe pas dessous. « Ajouter à l'écran d'accueil » ouvre l'appli en plein écran
  appleWebApp: { capable: true, title: "Lucidd", statusBarStyle: "black" },
};

export const viewport: Viewport = {
  themeColor: "#7F3CEE",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fr"
      className={`${poppins.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
