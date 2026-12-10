import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Coque } from "@/components/Coque";
import { Animations } from "@/components/Animations";

export const metadata: Metadata = {
  title: { default: "Budget +", template: "%s · Budget +" },
  description: "Savoir en un coup d'œil combien il te reste pour finir le mois. Gratuit, sans pub, sans pistage : tes données restent sur ton appareil.",
  applicationName: "Budget +",
  appleWebApp: { capable: true, title: "Budget +", statusBarStyle: "black-translucent" },
  icons: { icon: "/icons/icone.svg", apple: "/icons/apple-touch-icon.png" },
  formatDetection: { telephone: false },
  referrer: "no-referrer",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#04070d",
};

/**
 * Le thème est appliqué avant l'affichage, pour éviter un flash.
 * Seul le choix du thème est gardé dans localStorage : ce n'est pas une donnée personnelle.
 * Un premier visiteur (drapeau « bp-demarre » absent) part tout de suite vers le démarrage.
 */
const scriptTheme = `try{var t=localStorage.getItem("bp-theme")||"systeme";var c=t==="clair"||(t==="systeme"&&matchMedia("(prefers-color-scheme: light)").matches);document.documentElement.dataset.theme=c?"clair":"sombre";var p=location.pathname;if(!localStorage.getItem("bp-demarre")&&p.indexOf("/a-propos")!==0&&p.indexOf("/demarrage")!==0)location.replace("/demarrage/")}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" data-theme="sombre" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: scriptTheme }} />
      </head>
      <body className="font-sans antialiased">
        <Animations>
          <Coque>{children}</Coque>
        </Animations>
      </body>
    </html>
  );
}
