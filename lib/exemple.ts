/**
 * Un jeu de données d'exemple (fictif), pour découvrir l'appli sans rien saisir.
 * Il est généré à partir de la date du jour : 12 mois d'historique réaliste.
 */
import type { Donnees, Operation, Recurrence } from "./types";
import { REGLAGES_DEFAUT } from "./types";
import { CATEGORIES_DEFAUT } from "./categories";
import { ajouterMois, aujourdhui, jourDuMois } from "./dates";
import { premiereEcheance } from "./recurrences";
import { nouvelId } from "./id";

export function donneesExemple(ref = aujourdhui()): Donnees {
  const courant = { id: "exemple-courant", nom: "Compte courant", type: "courant" as const, soldeInitial: 84000, dansLeBudget: true, couleur: "#22C1C3", archive: false, creeLe: ajouterMois(ref, -12) };
  const livret = { id: "exemple-livret", nom: "Livret A", type: "epargne" as const, soldeInitial: 150000, dansLeBudget: false, couleur: "#2BB673", archive: false, creeLe: ajouterMois(ref, -12) };
  const especes = { id: "exemple-especes", nom: "Espèces", type: "especes" as const, soldeInitial: 4000, dansLeBudget: true, couleur: "#F2A93B", archive: false, creeLe: ajouterMois(ref, -12) };

  // Petit générateur pseudo-aléatoire déterministe : l'exemple est le même à chaque fois.
  let graine = 42;
  const hasard = () => ((graine = (graine * 16807) % 2147483647) / 2147483647);
  const ops: Operation[] = [];
  const ajout = (date: string, montant: number, libelle: string, categorieId: string, compteId = courant.id) => {
    if (date <= ref) ops.push({ id: nouvelId(), compteId, date, montant, libelle, categorieId, source: "import", empreinte: `exemple|${date}|${libelle}|${montant}`, creeLe: "" });
  };

  const debut = ajouterMois(ref, -11);
  const r = (cents: number, ecart = 0.25) => -Math.round(cents * (1 - ecart + hasard() * 2 * ecart));
  for (let m = 0; m < 12; m++) {
    const mois = ajouterMois(jourDuMois(debut, 1), m);
    const j = (n: number) => jourDuMois(mois, n);
    // Courses : 4 à 6 passages par mois
    const n = 4 + Math.floor(hasard() * 3);
    for (let i = 0; i < n; i++) {
      const enseigne = ["CB CARREFOUR MARKET", "CB LIDL", "CB MONOPRIX", "CB BIOCOOP"][Math.floor(hasard() * 4)];
      ajout(j(2 + Math.floor(hasard() * 26)), r(6200, 0.5), enseigne, "courses");
    }
    ajout(j(3 + Math.floor(hasard() * 20)), r(3200, 0.4), "CB SNCF CONNECT", "transport");
    ajout(j(10), r(4800, 0.3), "CB TOTALENERGIES STATION", "transport");
    ajout(j(5 + Math.floor(hasard() * 20)), r(2800, 0.5), "CB RESTAURANT LE PETIT ZINC", "restaurants");
    ajout(j(12 + Math.floor(hasard() * 10)), r(1500, 0.5), "CB UGC CINE CITE", "loisirs");
    ajout(j(14), -899, "PRLV DISNEY PLUS", "abonnements"); // un abonnement oublié, que l'appli va repérer
    if (m % 3 === 1) ajout(j(18), r(5500, 0.5), "CB DECATHLON", "loisirs");
    if (m % 4 === 2) ajout(j(8), r(3500, 0.2), "PHARMACIE DU CENTRE", "sante");
    if (m % 2 === 0) ajout(j(20), r(4500, 0.6), "CB ZARA", "shopping");
    ajout(j(7), -2000, "Marché", "courses", especes.id);
  }

  const prochaine = (jour: number) => premiereEcheance(jour, ref);
  const recs: Recurrence[] = [
    ["Salaire", 185000, "salaire", "revenu", 28], ["Loyer", -62000, "logement", "charge", 5], ["EDF", -6400, "energie", "charge", 12],
    ["Free mobile", -1999, "telephone", "charge", 15], ["Box internet", -2999, "telephone", "charge", 15], ["Assurance habitation", -1450, "assurances", "charge", 10],
    ["Netflix", -1349, "abonnements", "abonnement", 3], ["Spotify", -1112, "abonnements", "abonnement", 9], ["Salle de sport", -2999, "loisirs", "abonnement", 1],
  ].map(([libelle, montant, categorieId, genre, jour]) => ({
    id: nouvelId(), libelle: libelle as string, montant: montant as number, categorieId: categorieId as string, compteId: courant.id,
    frequence: "mensuelle" as const, prochaine: prochaine(jour as number), jour: jour as number, genre: genre as Recurrence["genre"],
    rappelJours: genre === "revenu" ? 0 : 2, active: true, debut,
  }));
  // Historique des échéances passées, comme si elles avaient été importées de la banque
  for (const rc of recs) {
    for (let m = 1; m <= 12; m++) {
      const d = ajouterMois(rc.prochaine, -m, rc.jour);
      if (d >= debut) ops.push({ id: nouvelId(), compteId: rc.compteId, date: d, montant: rc.montant, libelle: rc.libelle, categorieId: rc.categorieId, source: "recurrence", recurrenceId: rc.id, echeance: d, creeLe: "" });
    }
  }

  const objectifs = [
    { id: "exemple-vacances", nom: "Vacances d'été", icone: "Plane", couleur: "#38BDF8", cible: 120000, dateCible: ajouterMois(ref, 7), creeLe: ajouterMois(ref, -3) },
    { id: "exemple-coussin", nom: "Coussin de sécurité", icone: "Umbrella", couleur: "#34D399", cible: 300000, creeLe: ajouterMois(ref, -6) },
  ];
  for (let m = 3; m >= 1; m--) ops.push({ id: nouvelId(), compteId: courant.id, date: jourDuMois(ajouterMois(ref, -m), 29), montant: -15000, libelle: "Mis de côté · Vacances d'été", categorieId: "epargne", source: "objectif", objectifId: "exemple-vacances", creeLe: "" });
  ops.push({ id: nouvelId(), compteId: courant.id, date: jourDuMois(ajouterMois(ref, -5), 29), montant: -80000, libelle: "Mis de côté · Coussin de sécurité", categorieId: "epargne", source: "objectif", objectifId: "exemple-coussin", creeLe: "" });

  return {
    comptes: [courant, livret, especes], operations: ops, categories: CATEGORIES_DEFAUT, regles: [], recurrences: recs, objectifs,
    reglages: { ...REGLAGES_DEFAUT, jourDePaie: 28, revenuMensuel: 185000, demarre: true },
  };
}
