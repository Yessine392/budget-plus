"use client";
/**
 * Coque de l'application : charge les données, affiche le verrou ou le démarrage si besoin,
 * applique le thème, place la navigation, la feuille d'ajout et le pied de page.
 */
import { useEffect, type ReactNode } from "react";
import dynamic from "next/dynamic";
import { usePathname, useRouter } from "next/navigation";
import { demarrer, useBudget, verrouiller } from "@/lib/store";
import { BarreDuBas, BarreLaterale } from "./Navigation";
// Chargés à la demande : ils ne pèsent pas sur la première ouverture
const FeuilleAjout = dynamic(() => import("./FeuilleAjout").then((m) => m.FeuilleAjout), { ssr: false });
const Annonce = dynamic(() => import("./Annonce").then((m) => m.Annonce), { ssr: false });
const EcranVerrou = dynamic(() => import("./EcranVerrou").then((m) => m.EcranVerrou), { ssr: false });
import { EtatVide } from "./ui";
import { TriangleAlert } from "lucide-react";

/** Pages autonomes, affichées tout de suite, sans attendre les données ni le déverrouillage. */
const PAGES_LIBRES = ["/a-propos", "/demarrage"];

export function Coque({ children }: { children: ReactNode }) {
  const { statut, donnees, erreur, verrou } = useBudget();
  const chemin = usePathname();
  const router = useRouter();
  const libre = PAGES_LIBRES.some((p) => chemin.startsWith(p));

  useEffect(() => { demarrer(); }, []);

  // Thème : suit le système, sauf choix explicite
  useEffect(() => {
    if (statut !== "pret") return;
    const t = donnees.reglages.theme;
    const media = window.matchMedia("(prefers-color-scheme: light)");
    const appliquer = () => {
      const clair = t === "clair" || (t === "systeme" && media.matches);
      document.documentElement.dataset.theme = clair ? "clair" : "sombre";
      document.querySelector('meta[name="theme-color"]')?.setAttribute("content", clair ? "#eef2f7" : "#04070d");
    };
    appliquer();
    media.addEventListener("change", appliquer);
    return () => media.removeEventListener("change", appliquer);
  }, [statut, donnees.reglages.theme]);

  // Premier lancement : direction le démarrage en 1 minute
  useEffect(() => {
    if (statut === "pret" && !donnees.reglages.demarre && !libre) router.replace("/demarrage/");
  }, [statut, donnees.reglages.demarre, libre, router]);

  // Verrouillage automatique après 5 minutes en arrière-plan
  useEffect(() => {
    if (!verrou.actif) return;
    let cache = 0;
    const f = () => {
      if (document.hidden) cache = Date.now();
      else if (cache && Date.now() - cache > 5 * 60_000) verrouiller();
    };
    document.addEventListener("visibilitychange", f);
    return () => document.removeEventListener("visibilitychange", f);
  }, [verrou.actif]);

  // Service worker : fonctionnement hors ligne (uniquement sur le site déployé)
  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);

  // À propos s'affiche toujours ; le démarrage, tant que l'appli n'est pas verrouillée.
  if (chemin.startsWith("/a-propos") || (libre && statut !== "verrouille")) return <>{children}</>;
  if (statut === "chargement") return <Ecran />;
  if (statut === "erreur") {
    return (
      <main className="mx-auto max-w-md p-6 pt-24">
        <EtatVide icone={<TriangleAlert className="size-8" />} titre="Les données ne s'ouvrent pas" texte={erreur} action={<button className="bouton bouton-principal" onClick={() => location.reload()}>Réessayer</button>} />
      </main>
    );
  }
  if (statut === "verrouille") return <EcranVerrou />;
  if (!donnees.reglages.demarre) return <>{children}</>;

  return (
    <div className="mx-auto flex max-w-[1400px]">
      <a href="#contenu" className="sr-only-focusable fixed left-3 top-3 z-50 rounded-full bg-fond-2 px-4 py-2">Aller au contenu</a>
      <BarreLaterale />
      <div className="min-w-0 flex-1">
        <main id="contenu" className="pb-sur mx-auto w-full max-w-5xl px-4 pt-[max(env(safe-area-inset-top),12px)] sm:px-6 lg:pb-10 lg:pt-8">
          {children}
          <PiedDePage />
        </main>
      </div>
      <BarreDuBas />
      <FeuilleAjout />
      <Annonce />
    </div>
  );
}

function Ecran() {
  return (
    <div className="grid min-h-dvh place-items-center" aria-busy="true" aria-label="Chargement">
      <img src="/icons/icone.svg" alt="" className="size-16 animate-pulse rounded-2xl" />
    </div>
  );
}

export function PiedDePage() {
  return (
    <footer className="mt-12 border-t border-bord pt-6 text-center text-sm text-doux">
      <p>Budget + est une application gratuite de Code Commun, sans publicité ni pistage. Tes données restent sur ton appareil.</p>
    </footer>
  );
}
