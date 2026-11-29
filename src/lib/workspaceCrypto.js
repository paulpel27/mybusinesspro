// Encryption at rest for the local database. One random AES-256-GCM key encrypts
// every record; that key is itself wrapped with a key derived from the access
// code, so the records can only be read after the code has been entered.
import { codeSalt, DEFAULT_CODE, LEGACY_DEFAULT_CODE } from "@/lib/accessCode";

const KEY_STORAGE = "mybusiness.data-key.v1";
const ITERATIONS = 150000;
const FORMAT = "v1";

const encoder = new TextEncoder();
const decoder = new TextDecoder();

let keyBytes = null;
let keyPromise = null;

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

async function deriveKek(code, salt) {
  const base = await crypto.subtle.importKey("raw", encoder.encode(code), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations: ITERATIONS, hash: "SHA-256" },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

async function storeWrapped(kek) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const wrapped = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, kek, keyBytes);
  window.localStorage.setItem(KEY_STORAGE, JSON.stringify({ iv: toBase64(iv), wrapped: toBase64(new Uint8Array(wrapped)) }));
}

async function unwrapWith(code, iv, wrapped) {
  const kek = await deriveKek(code, codeSalt());
  const raw = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromBase64(iv) }, kek, fromBase64(wrapped));
  return new Uint8Array(raw);
}

// Opens the database for this session: unwraps the data key with the code, or
// creates one on the first start.
export async function unlockStorage(code) {
  const stored = typeof window === "undefined" ? null : window.localStorage.getItem(KEY_STORAGE);
  if (!stored) {
    keyBytes = crypto.getRandomValues(new Uint8Array(32));
    await storeWrapped(await deriveKek(code, codeSalt()));
    keyPromise = null;
    return;
  }
  const { iv, wrapped } = JSON.parse(stored);
  try {
    keyBytes = await unwrapWith(code, iv, wrapped);
  } catch (error) {
    // Records wrapped with the previous built-in code are opened once with it
    // and then re-wrapped with the current code.
    if (code !== DEFAULT_CODE) throw error;
    keyBytes = await unwrapWith(LEGACY_DEFAULT_CODE, iv, wrapped);
    await storeWrapped(await deriveKek(code, codeSalt()));
  }
  keyPromise = null;
}

// After the access code changes the same data key is wrapped with the new code,
// so the records stay readable.
export async function rewrapStorageKey(newCode) {
  if (!keyBytes) return;
  await storeWrapped(await deriveKek(newCode, codeSalt()));
}

// The data key as it is wrapped for storage, with the salt it was wrapped under,
// so a database file carries everything needed to open it elsewhere.
export function wrappedDataKey() {
  if (typeof window === "undefined") return null;
  const stored = window.localStorage.getItem(KEY_STORAGE);
  if (!stored) return null;
  try {
    return { ...JSON.parse(stored), salt: toBase64(codeSalt()) };
  } catch {
    return null;
  }
}

// Opens a data key taken from a database file, so its rows can be read again.
export async function adoptWrappedKey(key, code) {
  if (!key?.wrapped) throw new Error("This database file carries no key.");
  const kek = await deriveKek(code, fromBase64(key.salt));
  const raw = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromBase64(key.iv) }, kek, fromBase64(key.wrapped));
  keyBytes = new Uint8Array(raw);
  keyPromise = null;
}

export function lockStorage() {
  keyBytes = null;
  keyPromise = null;
}

export function isStorageUnlocked() {
  return Boolean(keyBytes);
}

async function aesKey() {
  if (!keyBytes) throw new Error("The workspace is locked");
  if (!keyPromise) keyPromise = crypto.subtle.importKey("raw", keyBytes, "AES-GCM", false, ["encrypt", "decrypt"]);
  return keyPromise;
}

export async function encryptRecord(record) {
  const { id, ...rest } = record;
  const key = await aesKey();
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const cipher = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, encoder.encode(JSON.stringify(rest)));
  return { id, __enc: FORMAT, iv: toBase64(iv), data: toBase64(new Uint8Array(cipher)) };
}

export async function decryptRecord(row) {
  if (!row || row.__enc !== FORMAT) return row;
  const key = await aesKey();
  const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromBase64(row.iv) }, key, fromBase64(row.data));
  return { id: row.id, ...JSON.parse(decoder.decode(plain)) };
}