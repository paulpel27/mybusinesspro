import { adoptWrappedKey, decryptRecord, encryptRecord, rewrapStorageKey, wrappedDataKey } from "@/lib/workspaceCrypto";

const DB_NAME = "mybusiness";
const DB_VERSION = 6;
export const DATABASE_FORMAT = "mybusinesspro-database";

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
  "crmContacts",
  "crmDeals",
  "crmActivities",
  "suppliers",
  "inventoryItems",
  "inventoryMovements",
  "purchaseOrders",
  "costs",
  "costReceipts",
  "projects",
  "projectTasks",
  "projectTimeEntries",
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

// Writes rows that are already encrypted, straight back into a store.
async function putRows(store, rows) {
  if (!rows.length) return 0;
  const db = await openDB();
  return track(
    new Promise((resolve, reject) => {
      const tx = db.transaction(store, "readwrite");
      const target = tx.objectStore(store);
      rows.forEach((row) => target.put(row));
      tx.oncomplete = () => resolve(rows.length);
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

// The whole database exactly as it sits on disk: every row still encrypted, plus
// the wrapped data key, so the file opens with the access code on any device.
export async function exportEncryptedDatabase() {
  await flushWrites();
  const stores = {};
  for (const store of STORES) {
    stores[store] = await readRows(store);
  }
  return {
    format: DATABASE_FORMAT,
    version: 1,
    exportedAt: new Date().toISOString(),
    key: wrappedDataKey(),
    stores,
  };
}

export function isDatabaseFile(value) {
  return Boolean(value && typeof value === "object" && value.format === DATABASE_FORMAT && value.stores);
}

// Puts a database file back: its rows are encrypted with the key inside it, so
// that key is opened with the code it was exported under and then re-wrapped
// with the code in use now.
export async function importEncryptedDatabase(file, fileCode, currentCode) {
  await adoptWrappedKey(file.key, fileCode);
  await clearAll();
  for (const store of STORES) {
    await putRows(store, file.stores[store] || []);
  }
  await rewrapStorageKey(currentCode);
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