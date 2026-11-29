// Local access code that opens the app at startup. The code itself is never
// stored: only a salted PBKDF2 hash, kept apart from the workspace records so a
// backup never carries the code.
const STORAGE_KEY = "mybusiness.access-code.v1";
const DEFAULT_CODE = "MyBusinessPro";
// The built-in code from before the rename: records already encrypted under it
// still open once, and are then re-wrapped with the current code.
const LEGACY_DEFAULT_CODE = "MyBusiness";
const ITERATIONS = 150000;
// Salt for the built-in code, so the database key can already be wrapped before
// anyone has chosen a code of their own.
const DEFAULT_SALT = new Uint8Array([13, 42, 7, 88, 101, 55, 23, 190, 64, 12, 9, 77, 201, 33, 150, 5]);

const encoder = new TextEncoder();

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

async function hashCode(code, salt) {
  const base = await crypto.subtle.importKey("raw", encoder.encode(code), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations: ITERATIONS, hash: "SHA-256" }, base, 256);
  return new Uint8Array(bits);
}

export function hasCustomCode() {
  if (typeof window === "undefined") return false;
  return Boolean(window.localStorage.getItem(STORAGE_KEY));
}

export async function verifyCode(code) {
  if (typeof window === "undefined") return false;
  const stored = window.localStorage.getItem(STORAGE_KEY);
  if (!stored) return code === DEFAULT_CODE || code === LEGACY_DEFAULT_CODE;
  try {
    const { salt, hash } = JSON.parse(stored);
    const candidate = await hashCode(code, fromBase64(salt));
    return toBase64(candidate) === hash;
  } catch {
    return false;
  }
}

export async function setAccessCode(code) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await hashCode(code, salt);
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ salt: toBase64(salt), hash: toBase64(hash) }));
}

// The salt belonging to the code that is active right now.
export function codeSalt() {
  if (typeof window === "undefined") return DEFAULT_SALT;
  const stored = window.localStorage.getItem(STORAGE_KEY);
  if (!stored) return DEFAULT_SALT;
  try {
    return fromBase64(JSON.parse(stored).salt);
  } catch {
    return DEFAULT_SALT;
  }
}

export { DEFAULT_CODE, LEGACY_DEFAULT_CODE };