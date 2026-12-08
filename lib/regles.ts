/**
 * Catégorisation automatique par règles.
 * Une règle associe un motif (« CARREFOUR ») à une catégorie. Les règles créées par
 * l'utilisateur (quand il corrige une catégorie) passent avant les règles par défaut,
 * et le motif le plus long l'emporte (« TOTAL ENERGIES » avant « TOTAL »).
 */
import type { Categorie, Operation, Regle } from "./types";
import { nouvelId } from "./id";

/** Majuscules, sans accents ni ponctuation, espaces simples. */
export function normaliser(texte: string): string {
  return (texte ?? "")
    .normalize("NFD").replace(/[̀-ͯ]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, " ")
    .trim();
}

/** Mots techniques des relevés, qui ne disent rien du commerçant. */
const BRUIT = new Set([
  "CB", "CARTE", "PAIEMENT", "PAIEMENTS", "PAR", "ACHAT", "PRLV", "PRELEVEMENT", "PRELEV", "SEPA", "VIR", "VIREMENT", "INST", "INSTANTANE",
  "RECU", "EMIS", "FACTURE", "FACT", "DE", "DU", "DES", "LA", "LE", "LES", "A", "AU", "EUR", "FRAIS", "RETRAIT", "DAB", "X", "REF", "NUM",
  "MANDAT", "ECH", "ICS", "SAS", "SA", "SARL", "FR", "WWW", "COM", "HTTPS", "HTTP", "PAYPAL", "SUMUP", "ZETTLE", "STRIPE", "TPE",
]);

/**
 * Extrait le motif qui décrit le commerçant : « CB CARREFOUR MARKET 12/11 PARIS 15 » → « CARREFOUR MARKET ».
 * On garde les deux premiers mots utiles (sans chiffres), ce qui suffit à reconnaître la plupart des enseignes.
 */
export function extraireMotif(libelle: string): string {
  const mots = normaliser(libelle).split(" ").filter((m) => m.length > 1 && !BRUIT.has(m) && !/\d/.test(m));
  return mots.slice(0, 2).join(" ");
}

/** Le motif est-il présent dans le libellé, en mots entiers ? */
function contient(libelleNormalise: string, motif: string): boolean {
  return (" " + libelleNormalise + " ").includes(" " + motif + " ");
}

/** Trouve la règle qui s'applique à un libellé, ou null. */
export function trouverRegle(libelle: string, regles: Regle[], sens?: "depense" | "revenu", categories?: Categorie[]): Regle | null {
  const n = normaliser(libelle);
  if (!n) return null;
  const parId = categories ? new Map(categories.map((c) => [c.id, c])) : null;
  let meilleure: Regle | null = null;
  for (const r of regles) {
    if (!r.motif || !contient(n, r.motif)) continue;
    if (sens && parId) {
      const c = parId.get(r.categorieId);
      if (!c || c.sens !== sens || c.archive) continue;
    }
    if (!meilleure) { meilleure = r; continue; }
    const prio = (x: Regle) => (x.origine === "utilisateur" ? 1000 : 0) + x.motif.length;
    if (prio(r) > prio(meilleure)) meilleure = r;
  }
  return meilleure;
}

/** Catégorie suggérée pour un libellé, avec repli sur « Divers » ou « Autres revenus ». */
export function categoriser(libelle: string, montant: number, regles: Regle[], categories: Categorie[]): string {
  const sens = montant < 0 ? "depense" : "revenu";
  const r = trouverRegle(libelle, regles, sens, categories);
  if (r) return r.categorieId;
  return sens === "depense" ? "divers" : "autres-revenus";
}

/**
 * L'utilisateur a corrigé la catégorie d'une opération : on retient la leçon.
 * Retourne la liste de règles mise à jour (création ou modification d'une règle « utilisateur »).
 */
export function apprendre(libelle: string, categorieId: string, regles: Regle[]): Regle[] {
  const motif = extraireMotif(libelle);
  if (!motif) return regles;
  const existante = regles.find((r) => r.origine === "utilisateur" && r.motif === motif);
  if (existante) {
    return regles.map((r) => (r === existante ? { ...r, categorieId, utilisations: r.utilisations + 1 } : r));
  }
  return [...regles, { id: nouvelId(), motif, categorieId, origine: "utilisateur", utilisations: 1 }];
}

/**
 * Catégorie suggérée dans la feuille d'ajout, selon les habitudes :
 * les catégories les plus utilisées depuis une date donnée (en pratique, les 60 derniers jours).
 */
export function categoriesHabituelles(operations: Operation[], sens: "depense" | "revenu", depuis: string): string[] {
  const score = new Map<string, number>();
  for (const o of operations) {
    if (o.date < depuis || (sens === "depense" ? o.montant >= 0 : o.montant <= 0)) continue;
    if (o.source === "recurrence" || o.source === "objectif") continue; // seules les saisies du quotidien comptent
    score.set(o.categorieId, (score.get(o.categorieId) ?? 0) + 1);
  }
  return [...score.entries()].sort((a, b) => b[1] - a[1]).map(([id]) => id);
}

type DefRegle = [motif: string, categorieId: string];

/** Règles par défaut : enseignes courantes en France. */
const DEFAUT: DefRegle[] = [
  // Courses
  ...["CARREFOUR", "LECLERC", "E LECLERC", "AUCHAN", "LIDL", "ALDI", "INTERMARCHE", "SUPER U", "HYPER U", "U EXPRESS", "MONOPRIX", "FRANPRIX",
    "CASINO", "GEANT CASINO", "LEADER PRICE", "NETTO", "GRAND FRAIS", "PICARD", "BIOCOOP", "NATURALIA", "CORA", "MATCH", "SPAR", "COCCINELLE",
    "PROXI", "VIVAL", "LA VIE CLAIRE", "THIRIET", "BOULANGERIE"].map((m): DefRegle => [m, "courses"]),
  // Transport
  ...["SNCF", "SNCF CONNECT", "OUIGO", "RATP", "NAVIGO", "TCL", "TISSEO", "UBER", "BOLT", "HEETCH", "BLABLACAR", "TOTAL", "TOTALENERGIES",
    "ESSO", "SHELL", "BP", "AVIA", "AGIP", "VINCI", "SANEF", "APRR", "INDIGO", "PARKING", "LIME", "DOTT", "VELIB", "TRAINLINE", "FLIXBUS", "PEAGE"].map((m): DefRegle => [m, "transport"]),
  // Énergie (« TOTALENERGIES » seul reste du carburant, « TOTALENERGIES ELEC » plus long l'emporte)
  ...["EDF", "ENGIE", "TOTALENERGIES ELEC", "ENI", "EKWATEUR", "OHM ENERGIE", "MINT ENERGIE", "GRDF", "ENEDIS", "VEOLIA", "SUEZ", "EAU DE PARIS",
    "SAUR"].map((m): DefRegle => [m, "energie"]),
  // Téléphone et internet
  ...["FREE", "FREE MOBILE", "FREE TELECOM", "ORANGE", "SOSH", "SFR", "RED BY SFR", "BOUYGUES", "BOUYGUES TELECOM", "B YOU", "LA POSTE MOBILE",
    "PRIXTEL", "SYMA"].map((m): DefRegle => [m, "telephone"]),
  // Abonnements
  ...["NETFLIX", "SPOTIFY", "DEEZER", "DISNEY", "DISNEY PLUS", "CANAL", "AMAZON PRIME", "PRIME VIDEO", "APPLE COM BILL", "ITUNES", "YOUTUBE",
    "GOOGLE STORAGE", "ICLOUD", "MOLOTOV", "PARAMOUNT", "OCS", "AUDIBLE", "DAZN", "XBOX", "PLAYSTATION", "NINTENDO", "BASIC FIT",
    "FITNESS PARK", "ONEY", "LE MONDE", "MEDIAPART", "CHATGPT", "OPENAI", "ADOBE", "MICROSOFT"].map((m): DefRegle => [m, "abonnements"]),
  // Santé
  ...["PHARMACIE", "PHARMA", "DOCTOLIB", "MEDECIN", "DENTISTE", "OPTICIEN", "LABORATOIRE", "LABO", "KINE", "HOPITAL", "CLINIQUE",
    "AFFLELOU", "KRYS", "OPTIC"].map((m): DefRegle => [m, "sante"]),
  // Logement
  ...["LOYER", "FONCIA", "NEXITY", "CITYA", "SYNDIC", "OPH", "HLM", "PARIS HABITAT", "IKEA", "LEROY MERLIN", "CASTORAMA", "BRICO", "BRICORAMA",
    "MR BRICOLAGE", "CONFORAMA", "BUT"].map((m): DefRegle => [m, "logement"]),
  // Assurances
  ...["MAIF", "MACIF", "MAAF", "MATMUT", "AXA", "ALLIANZ", "GMF", "GROUPAMA", "MMA", "GENERALI", "LUKO", "ALAN", "MUTUELLE", "HARMONIE",
    "MGEN", "ASSURANCE", "ASSU"].map((m): DefRegle => [m, "assurances"]),
  // Restos et sorties
  ...["MCDONALD", "MC DONALDS", "MCDO", "BURGER KING", "KFC", "QUICK", "SUBWAY", "STARBUCKS", "DELIVEROO", "UBER EATS", "UBEREATS",
    "JUST EAT", "PAUL", "BRIOCHE DOREE", "RESTAURANT", "RESTO", "BRASSERIE", "CAFE", "BAR", "PIZZA", "SUSHI", "FIVE GUYS"].map((m): DefRegle => [m, "restaurants"]),
  // Loisirs
  ...["FNAC", "CULTURA", "DECATHLON", "UGC", "PATHE", "GAUMONT", "CGR", "MK2", "STEAM", "CINEMA", "MUSEE", "THEATRE", "TICKETMASTER",
    "BILLETREDUC"].map((m): DefRegle => [m, "loisirs"]),
  // Shopping
  ...["AMAZON", "AMZN", "ZARA", "H M", "KIABI", "PRIMARK", "UNIQLO", "CELIO", "JULES", "SHEIN", "VINTED", "LEBONCOIN", "CDISCOUNT",
    "BOULANGER", "DARTY", "SEPHORA", "NOCIBE", "ACTION", "GIFI", "LA FOIR FOUILLE", "ALIEXPRESS", "TEMU", "ZALANDO", "ETSY"].map((m): DefRegle => [m, "shopping"]),
  // Enfants
  ...["CANTINE", "CRECHE", "NOUNOU", "PAJEMPLOI", "AUBERT", "OKAIDI", "JOUE CLUB", "KING JOUET", "CENTRE LOISIRS", "ECOLE"].map((m): DefRegle => [m, "enfants"]),
  // Impôts
  ...["DGFIP", "IMPOTS", "IMPOT", "TRESOR PUBLIC", "AMENDES", "ANTAI"].map((m): DefRegle => [m, "impots"]),
  // Animaux
  ...["VETERINAIRE", "VETO", "MAXI ZOO", "ANIMALIS", "TRUFFAUT", "ZOOPLUS"].map((m): DefRegle => [m, "animaux"]),
  // Voyages
  ...["AIRBNB", "BOOKING", "AIR FRANCE", "EASYJET", "RYANAIR", "TRANSAVIA", "VOLOTEA", "HOTEL", "IBIS", "ACCOR", "CAMPING"].map((m): DefRegle => [m, "voyages"]),
  // Revenus
  ...["SALAIRE", "PAIE", "REMUNERATION"].map((m): DefRegle => [m, "salaire"]),
  ...["CAF", "CAF DE", "POLE EMPLOI", "FRANCE TRAVAIL", "CARSAT", "MSA", "PRIME ACTIVITE"].map((m): DefRegle => [m, "aides"]),
  ...["REMBOURSEMENT", "REMB", "AVOIR", "CPAM", "AMELI"].map((m): DefRegle => [m, "remboursements"]),
];

export const REGLES_DEFAUT: Regle[] = DEFAUT.map(([motif, categorieId]) => ({
  id: "defaut-" + normaliser(motif).replace(/ /g, "-").toLowerCase() + "-" + categorieId,
  motif: normaliser(motif),
  categorieId,
  origine: "defaut",
  utilisations: 0,
}));
