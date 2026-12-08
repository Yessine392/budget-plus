/**
 * Chiffrement local avec la Web Crypto API du navigateur.
 *
 * - Une clé de données AES-GCM 256 bits, tirée au hasard, chiffre chaque ligne de la base.
 * - Cette clé est « enveloppée » (chiffrée) par une clé dérivée du code de l'utilisateur
 *   avec PBKDF2-SHA-256 (600 000 itérations, sel aléatoire de 16 octets).
 * - Changer de code ne demande donc que de ré-envelopper la clé, pas de tout rechiffrer.
 * - Chaque chiffrement utilise un vecteur d'initialisation aléatoire de 12 octets, stocké devant le texte chiffré.
 */

export const ITERATIONS = 600_000;
const enc = new TextEncoder();
const dec = new TextDecoder();

const subtle = () => globalThis.crypto.subtle;
export const aleatoire = (n: number) => globalThis.crypto.getRandomValues(new Uint8Array(n));

/** Copie dans un ArrayBuffer neuf : évite les soucis de vues partagées entre royaumes (tests, workers). */
const tampon = (u: Uint8Array): ArrayBuffer => u.slice().buffer as ArrayBuffer;

/** Clé dérivée d'un code ou d'un mot de passe. */
export async function deriverCle(secret: string, sel: Uint8Array, iterations = ITERATIONS): Promise<CryptoKey> {
  const base = await subtle().importKey("raw", tampon(enc.encode(secret.normalize("NFC"))), "PBKDF2", false, ["deriveKey"]);
  return subtle().deriveKey(
    { name: "PBKDF2", hash: "SHA-256", salt: tampon(sel), iterations },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

/** Clé AES-GCM à partir de 32 octets bruts (clé de données, sortie de la biométrie). */
export function importerCle(brut: Uint8Array, extractible = false): Promise<CryptoKey> {
  return subtle().importKey("raw", tampon(brut), { name: "AES-GCM" }, extractible, ["encrypt", "decrypt"]);
}

export async function nouvelleCleDeDonnees(): Promise<{ cle: CryptoKey; brut: Uint8Array }> {
  const brut = aleatoire(32);
  return { cle: await importerCle(brut), brut };
}

/** Chiffre des octets : renvoie iv (12 octets) + texte chiffré (avec l'étiquette d'authenticité GCM). */
export async function chiffrerOctets(cle: CryptoKey, clair: Uint8Array): Promise<Uint8Array> {
  const iv = aleatoire(12);
  const ct = new Uint8Array(await subtle().encrypt({ name: "AES-GCM", iv: tampon(iv) }, cle, tampon(clair)));
  const res = new Uint8Array(12 + ct.length);
  res.set(iv, 0);
  res.set(ct, 12);
  return res;
}

/** Déchiffre ; lève une erreur si la clé est mauvaise ou si les données ont été modifiées. */
export async function dechiffrerOctets(cle: CryptoKey, chiffre: Uint8Array): Promise<Uint8Array> {
  const iv = chiffre.slice(0, 12);
  const ct = chiffre.slice(12);
  return new Uint8Array(await subtle().decrypt({ name: "AES-GCM", iv: tampon(iv) }, cle, tampon(ct)));
}

export async function chiffrerObjet(cle: CryptoKey, objet: unknown): Promise<Uint8Array> {
  return chiffrerOctets(cle, enc.encode(JSON.stringify(objet)));
}
export async function dechiffrerObjet<T>(cle: CryptoKey, chiffre: Uint8Array): Promise<T> {
  return JSON.parse(dec.decode(await dechiffrerOctets(cle, chiffre))) as T;
}

/** Enveloppe de la clé de données par une clé dérivée du code. */
export type Enveloppe = { sel: string; iterations: number; cle: string };

export async function envelopperAvecCode(brutDonnees: Uint8Array, code: string, iterations = ITERATIONS): Promise<Enveloppe> {
  const sel = aleatoire(16);
  const cleCode = await deriverCle(code, sel, iterations);
  return { sel: versBase64(sel), iterations, cle: versBase64(await chiffrerOctets(cleCode, brutDonnees)) };
}

/** Retrouve la clé de données à partir du code. Lève une erreur si le code est faux. */
export async function ouvrirAvecCode(env: Enveloppe, code: string): Promise<{ cle: CryptoKey; brut: Uint8Array }> {
  const cleCode = await deriverCle(code, depuisBase64(env.sel), env.iterations);
  const brut = await dechiffrerOctets(cleCode, depuisBase64(env.cle));
  return { cle: await importerCle(brut), brut };
}

/** Enveloppe par une clé de 32 octets (issue de la biométrie WebAuthn PRF). */
export async function envelopperAvecSecret(brutDonnees: Uint8Array, secret: Uint8Array): Promise<string> {
  return versBase64(await chiffrerOctets(await importerCle(secret), brutDonnees));
}
export async function ouvrirAvecSecret(enveloppe: string, secret: Uint8Array): Promise<{ cle: CryptoKey; brut: Uint8Array }> {
  const brut = await dechiffrerOctets(await importerCle(secret), depuisBase64(enveloppe));
  return { cle: await importerCle(brut), brut };
}

export function versBase64(u: Uint8Array): string {
  let s = "";
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000));
  return btoa(s);
}
export function depuisBase64(b: string): Uint8Array {
  const s = atob(b);
  const u = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
  return u;
}
