/**
 * Déverrouillage biométrique avec WebAuthn et son extension PRF.
 *
 * La biométrie (empreinte, visage) ne quitte jamais l'appareil. L'extension PRF demande à
 * l'authentificateur de calculer un secret de 32 octets, toujours le même pour un sel donné,
 * uniquement après vérification de l'utilisateur. Ce secret enveloppe la clé de données.
 * Si l'appareil ne gère pas PRF, on n'affiche pas l'option : le code suffit.
 */
import { aleatoire, depuisBase64, versBase64 } from "./crypto";

type ResultatsPrf = { prf?: { enabled?: boolean; results?: { first?: ArrayBuffer } } };
const tampon = (u: Uint8Array): ArrayBuffer => u.slice().buffer as ArrayBuffer;

export async function biometrieDisponible(): Promise<boolean> {
  if (typeof window === "undefined" || !window.PublicKeyCredential || !window.isSecureContext) return false;
  try {
    return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
  } catch {
    return false;
  }
}

/** Crée une clé d'accès sur l'appareil et retourne le secret PRF associé, ou null si PRF n'est pas géré. */
export async function enregistrerBiometrie(): Promise<{ credentialId: string; sel: string; secret: Uint8Array } | null> {
  const sel = aleatoire(32);
  const cred = (await navigator.credentials.create({
    publicKey: {
      rp: { name: "Budget +" },
      user: { id: tampon(aleatoire(16)), name: "budget-plus", displayName: "Budget +" },
      challenge: tampon(aleatoire(32)),
      pubKeyCredParams: [{ type: "public-key", alg: -7 }, { type: "public-key", alg: -257 }],
      authenticatorSelection: { authenticatorAttachment: "platform", userVerification: "required", residentKey: "preferred" },
      timeout: 60_000,
      extensions: { prf: { eval: { first: tampon(sel) } } } as AuthenticationExtensionsClientInputs,
    },
  })) as PublicKeyCredential | null;
  if (!cred) return null;
  const ext = cred.getClientExtensionResults() as ResultatsPrf;
  if (!ext.prf?.enabled && !ext.prf?.results?.first) return null;
  const credentialId = versBase64(new Uint8Array(cred.rawId));
  // Certains appareils donnent le secret dès la création, d'autres seulement à la première utilisation.
  const secret = ext.prf.results?.first ? new Uint8Array(ext.prf.results.first) : await secretBiometrie(credentialId, versBase64(sel));
  if (!secret) return null;
  return { credentialId, sel: versBase64(sel), secret };
}

/** Demande la biométrie et retourne le secret PRF, ou null si refusé ou indisponible. */
export async function secretBiometrie(credentialId: string, sel: string): Promise<Uint8Array | null> {
  const a = (await navigator.credentials.get({
    publicKey: {
      challenge: tampon(aleatoire(32)),
      allowCredentials: [{ type: "public-key", id: tampon(depuisBase64(credentialId)) }],
      userVerification: "required",
      timeout: 60_000,
      extensions: { prf: { eval: { first: tampon(depuisBase64(sel)) } } } as AuthenticationExtensionsClientInputs,
    },
  })) as PublicKeyCredential | null;
  const first = (a?.getClientExtensionResults() as ResultatsPrf | undefined)?.prf?.results?.first;
  return first ? new Uint8Array(first).slice(0, 32) : null;
}
