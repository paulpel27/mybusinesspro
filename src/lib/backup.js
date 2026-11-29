// Encrypted workspace backups: AES-256-GCM with a PBKDF2 key derived from the
// access code. The envelope is plain JSON so it stays a normal .json download.
const FORMAT = "mybusiness-backup";
const VERSION = 1;
const ITERATIONS = 150000;

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function toBase64(bytes) {
  let binary = "";
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary);
}

function fromBase64(value) {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

async function deriveKey(passphrase, salt) {
  const base = await crypto.subtle.importKey("raw", encoder.encode(passphrase), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations: ITERATIONS, hash: "SHA-256" },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

export function isEncryptedBackup(value) {
  return Boolean(value && typeof value === "object" && value.format === FORMAT && value.payload);
}

export async function encryptBackup(data, passphrase) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(passphrase, salt);
  const cipher = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, encoder.encode(JSON.stringify(data)));
  return {
    format: FORMAT,
    version: VERSION,
    algorithm: "AES-256-GCM",
    kdf: "PBKDF2-SHA256",
    iterations: ITERATIONS,
    createdAt: new Date().toISOString(),
    salt: toBase64(salt),
    iv: toBase64(iv),
    payload: toBase64(new Uint8Array(cipher)),
  };
}

export async function decryptBackup(envelope, passphrase) {
  if (!isEncryptedBackup(envelope)) throw new Error("This file is not an encrypted MyBusinessPro backup.");
  const key = await deriveKey(passphrase, fromBase64(envelope.salt));
  let plain;
  try {
    plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromBase64(envelope.iv) }, key, fromBase64(envelope.payload));
  } catch {
    throw new Error("That code does not open this backup.");
  }
  try {
    return JSON.parse(decoder.decode(plain));
  } catch {
    throw new Error("This backup is damaged and cannot be read.");
  }
}