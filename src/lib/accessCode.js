// Local access code that opens the app at startup. The code itself is never
// stored: only a salted PBKDF2 hash, kept apart from the workspace records so a
// backup never carries the code. There is no built-in default: the first start
// asks the user to choose the code for this device.
const STORAGE_KEY = "mybusiness.access-code.v1";
const ITERATIONS = 150000;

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
  // No code on this device yet: nothing can be verified, the workspace has to be set up first.
  if (!stored) return false;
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
  if (typeof window === "undefined") throw new Error("The access code is only available in the browser");
  const stored = window.localStorage.getItem(STORAGE_KEY);
  if (!stored) throw new Error("No access code has been set on this device");
  const parsed = JSON.parse(stored);
  return fromBase64(parsed.salt);
}