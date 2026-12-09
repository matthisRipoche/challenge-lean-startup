import type { Metadata, Viewport } from "next";
import { Poppins } from "next/font/google";
import localFont from "next/font/local";
import Script from "next/script";
import "./globals.css";

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  style: ["normal", "italic"],
  display: "swap",
});

// Écriture manuscrite de la charte, pour le mot mis en avant dans un titre (classe .accent).
const ratticus = localFont({ src: "./fonts/Ratticus.ttf", variable: "--font-ratticus", display: "swap" });

export const metadata: Metadata = {
  title: "Lucidd",
  description: "Stats de match et suivi mental pour sportifs amateurs.",
  applicationName: "Lucidd",
  // iOS : barre d'état noire opaque, le contenu ne passe pas dessous. « Ajouter à l'écran d'accueil » ouvre l'appli en plein écran
  appleWebApp: { capable: true, title: "Lucidd", statusBarStyle: "black" },
};

export const viewport: Viewport = {
  // Fond sombre des écrans d'accueil et de connexion ; les écrans connectés le changent (voir accueil/layout.tsx)
  themeColor: "#1D1D1B",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover", // la barre du bas tient compte de la zone sûre (encoche, barre de geste)
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fr"
      className={`${poppins.variable} ${ratticus.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}
        {/* Mesure d'audience Umami Cloud : sans cookie, aucune donnée de ressenti dans les URL */}
        <Script defer src="https://cloud.umami.is/script.js" data-website-id="ef43865a-de2e-49e7-a04a-f3c1a710e9cb" />
      </body>
    </html>
  );
}
