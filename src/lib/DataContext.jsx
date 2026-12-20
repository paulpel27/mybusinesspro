import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { clearAll, getAll, newId, put, remove, STORES } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";

const DataContext = createContext(null);

const EMPTY = {
  employees: [],
  payrollRuns: [],
  leaveRequests: [],
  expenses: [],
  absences: [],
  journals: [],
  ledgerAccounts: [],
  ledgerEntries: [],
  ledgerInvoices: [],
  salesItems: [],
  quotations: [],
  contracts: [],
  crmContacts: [],
  crmDeals: [],
  crmActivities: [],
  suppliers: [],
  inventoryItems: [],
  inventoryMovements: [],
  purchaseOrders: [],
  costs: [],
  costReceipts: [],
  projects: [],
  projectTasks: [],
  projectTimeEntries: [],
  activity: [],
  settings: null,
};

export function DataProvider({ children }) {
  const [data, setData] = useState(EMPTY);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    const results = await Promise.all(STORES.map(async (store) => [store, await getAll(store)]));
    const next = { ...EMPTY };
    results.forEach(([store, rows]) => {
      next[store] = rows;
    });
    next.settings = next.settings[0] || null;
    next.employees = next.employees.sort((a, b) => `${a.firstName} ${a.lastName}`.localeCompare(`${b.firstName} ${b.lastName}`));
    next.payrollRuns = next.payrollRuns.sort((a, b) => b.period.localeCompare(a.period));
    next.leaveRequests = next.leaveRequests.sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
    next.expenses = next.expenses.sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
    next.absences = next.absences.sort((a, b) => String(b.firstDay || "").localeCompare(String(a.firstDay || "")));
    next.journals = next.journals.sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
    next.ledgerAccounts = next.ledgerAccounts.sort((a, b) => String(a.code || "").localeCompare(String(b.code || "")));
    next.ledgerEntries = next.ledgerEntries.sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
    next.ledgerInvoices = next.ledgerInvoices.sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
    next.salesItems = next.salesItems.sort((a, b) => String(a.code || "").localeCompare(String(b.code || "")));
    next.quotations = next.quotations.sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
    next.contracts = next.contracts.sort((a, b) => String(a.nextRunDate || "").localeCompare(String(b.nextRunDate || "")));
    next.crmContacts = next.crmContacts.sort((a, b) => String(a.name || "").localeCompare(String(b.name || "")));
    next.crmDeals = next.crmDeals.sort((a, b) => String(a.expectedCloseDate || "9999").localeCompare(String(b.expectedCloseDate || "9999")));
    next.crmActivities = next.crmActivities.sort((a, b) => String(a.dueDate || "9999").localeCompare(String(b.dueDate || "9999")));
    next.suppliers = next.suppliers.sort((a, b) => String(a.name || "").localeCompare(String(b.name || "")));
    next.inventoryItems = next.inventoryItems.sort((a, b) => String(a.sku || "").localeCompare(String(b.sku || "")));
    next.inventoryMovements = next.inventoryMovements.sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
    next.purchaseOrders = next.purchaseOrders.sort((a, b) => String(b.orderDate || "").localeCompare(String(a.orderDate || "")));
    next.costs = next.costs.sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
    next.projects = next.projects.sort((a, b) => String(a.name || "").localeCompare(String(b.name || "")));
    next.projectTasks = next.projectTasks.sort((a, b) => String(a.dueDate || "9999").localeCompare(String(b.dueDate || "9999")));
    next.projectTimeEntries = next.projectTimeEntries.sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
    next.activity = next.activity.sort((a, b) => String(b.at || "").localeCompare(String(a.at || "")));
    setData(next);
    return next;
  }, []);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        await ensureSeeded();
        const next = await load();
        if (!alive) return;
        setData(next);
      } catch (e) {
        if (alive) setError(e);
      } finally {
        if (alive) setReady(true);
      }
    })();
    return () => {
      alive = false;
    };
  }, [load]);

  const save = useCallback(async (store, record) => {
    const now = new Date().toISOString();
    const saved = {
      ...record,
      id: record.id || newId(store),
      createdAt: record.createdAt || now,
      updatedAt: now,
    };
    // Optimistic: paint the change now, persist after, roll back from storage if
    // the write fails.
    setData((prev) => {
      const rows = prev[store] || [];
      const exists = rows.some((row) => row.id === saved.id);
      return { ...prev, [store]: exists ? rows.map((row) => (row.id === saved.id ? saved : row)) : [saved, ...rows] };
    });
    try {
      await put(store, saved);
    } catch (e) {
      await load().catch(() => {});
      throw e;
    }
    return saved;
  }, [load]);

  const removeRecord = useCallback(async (store, id) => {
    setData((prev) => ({ ...prev, [store]: (prev[store] || []).filter((row) => row.id !== id) }));
    try {
      await remove(store, id);
    } catch (e) {
      await load().catch(() => {});
      throw e;
    }
  }, [load]);

  const saveSettings = useCallback(async (patch) => {
    const current = data.settings || {};
    const next = { ...current, ...patch, id: "company" };
    await put("settings", next);
    setData((prev) => ({ ...prev, settings: next }));
    return next;
  }, [data.settings]);

  const logActivity = useCallback(async (text, kind = "general") => {
    const record = { id: newId("act"), at: new Date().toISOString(), kind, text };
    await put("activity", record);
    setData((prev) => ({ ...prev, activity: [record, ...prev.activity] }));
  }, []);

  const resetData = useCallback(async () => {
    await clearAll();
    await ensureSeeded();
    return load();
  }, [load]);

  const replaceAll = useCallback(async (payload) => {
    await clearAll();
    for (const store of STORES) {
      const rows = store === "settings" ? [payload.settings].filter(Boolean) : payload[store] || [];
      for (const row of rows) {
        await put(store, row);
      }
    }
    return load();
  }, [load]);

  const value = useMemo(
    () => ({
      ready,
      error,
      data,
      employees: data.employees,
      payrollRuns: data.payrollRuns,
      leaveRequests: data.leaveRequests,
      expenses: data.expenses,
      absences: data.absences,
      journals: data.journals,
      ledgerAccounts: data.ledgerAccounts,
      ledgerEntries: data.ledgerEntries,
      ledgerInvoices: data.ledgerInvoices,
      salesItems: data.salesItems,
      quotations: data.quotations,
      contracts: data.contracts,
      crmContacts: data.crmContacts,
      crmDeals: data.crmDeals,
      crmActivities: data.crmActivities,
      suppliers: data.suppliers,
      inventoryItems: data.inventoryItems,
      inventoryMovements: data.inventoryMovements,
      purchaseOrders: data.purchaseOrders,
      costs: data.costs,
      costReceipts: data.costReceipts,
      projects: data.projects,
      projectTasks: data.projectTasks,
      projectTimeEntries: data.projectTimeEntries,
      activity: data.activity,
      settings: data.settings,
      save,
      removeRecord,
      saveSettings,
      logActivity,
      resetData,
      replaceAll,
      reload: load,
    }),
    [ready, error, data, save, removeRecord, saveSettings, logActivity, resetData, replaceAll, load]
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error("useData must be used inside DataProvider");
  return ctx;
}