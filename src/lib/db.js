import { decryptRecord, encryptRecord } from "@/lib/workspaceCrypto";

const DB_NAME = "mybusiness";
const DB_VERSION = 4;

export const STORES = [
  "employees",
  "payrollRuns",
  "leaveRequests",
  "expenses",
  "absences",
  "journals",
  "ledgerAccounts",
  "ledgerEntries",
  "ledgerInvoices",
  "salesItems",
  "quotations",
  "contracts",
  "activity",
  "settings",
];

let dbPromise = null;
const pendingWrites = new Set();

function track(promise) {
  pendingWrites.add(promise);
  promise.then(
    () => pendingWrites.delete(promise),
    () => pendingWrites.delete(promise),
  );
  return promise;
}

// Waits until every queued write has reached the database.
export async function flushWrites() {
  while (pendingWrites.size > 0) {
    await Promise.allSettled([...pendingWrites]);
  }
}

export function openDB() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB is not available in this browser"));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      STORES.forEach((name) => {
        if (!db.objectStoreNames.contains(name)) db.createObjectStore(name, { keyPath: "id" });
      });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return dbPromise;
}

export function newId(prefix = "rec") {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

// Stored rows exactly as they are on disk, still encrypted.
async function readRows(store) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const request = db.transaction(store, "readonly").objectStore(store).getAll();
    request.onsuccess = () => resolve(request.result || []);
    request.onerror = () => reject(request.error);
  });
}

export async function getAll(store) {
  const rows = await readRows(store);
  return Promise.all(rows.map((row) => decryptRecord(row)));
}

export async function put(store, record) {
  const row = await encryptRecord(record);
  const db = await openDB();
  return track(
    new Promise((resolve, reject) => {
      const tx = db.transaction(store, "readwrite");
      tx.objectStore(store).put(row);
      tx.oncomplete = () => resolve(record);
      tx.onerror = () => reject(tx.error);
    }),
  );
}

export async function remove(store, id) {
  const db = await openDB();
  return track(
    new Promise((resolve, reject) => {
      const tx = db.transaction(store, "readwrite");
      tx.objectStore(store).delete(id);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    }),
  );
}

export async function clearAll() {
  const db = await openDB();
  return track(
    new Promise((resolve, reject) => {
      const tx = db.transaction(STORES, "readwrite");
      STORES.forEach((name) => tx.objectStore(name).clear());
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    }),
  );
}

// Proof for the settings screen: how many rows are on disk, and how many of them
// are encrypted. Reads the raw rows, so it never needs the key.
export async function storageEncryptionStatus() {
  let rows = 0;
  let encrypted = 0;
  for (const store of STORES) {
    const stored = await readRows(store);
    rows += stored.length;
    encrypted += stored.filter((row) => row && row.__enc).length;
  }
  return { rows, encrypted, plain: rows - encrypted };
}

// Records written before the database was encrypted are saved again encrypted.
export async function encryptExistingRecords() {
  for (const store of STORES) {
    const rows = await readRows(store);
    for (const row of rows) {
      if (!row.__enc) await put(store, row);
    }
  }
}