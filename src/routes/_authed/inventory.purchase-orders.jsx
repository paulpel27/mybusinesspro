import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { PackageCheck, Plus, Truck } from "lucide-react";
import PageHeader from "@/components/neo/PageHeader";
import Section from "@/components/neo/Section";
import Stat from "@/components/neo/Stat";
import Badge from "@/components/neo/Badge";
import Loading from "@/components/neo/Loading";
import EmptyState from "@/components/neo/EmptyState";
import PurchaseOrderDialog from "@/components/inventory/PurchaseOrderDialog";
import { useData } from "@/lib/DataContext";
import { PO_STATUSES, isOpenPo, onOrderValue, pendingReceiptLines, poNet, poTotal, poVat, stockOf } from "@/lib/inventory";
import { formatDate, formatEUR } from "@/lib/format";
import { todayIso } from "@/lib/accounting";

const FILTERS = [
  { value: "all", label: "All" },
  { value: "draft", label: "Draft" },
  { value: "sent", label: "Sent" },
  { value: "received", label: "Received" },
  { value: "cancelled", label: "Cancelled" },
];

export const Route = createFileRoute("/_authed/inventory/purchase-orders")({ component: PurchaseOrdersPage });

function PurchaseOrdersPage() {
  const { purchaseOrders, inventoryItems, suppliers, save, removeRecord, logActivity, ready } = useData();
  const [filter, setFilter] = useState("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);

  if (!ready) return <Loading />;

  const rows = purchaseOrders.filter((po) => filter === "all" || po.status === filter);
  const open = purchaseOrders.filter(isOpenPo);

  const receive = async (po) => {
    if (typeof window !== "undefined" && !window.confirm(`Receive ${po.number}? The ordered quantities are added to stock.`)) return;
    setBusy(true);
    try {
      const receivedByItem = new Map();
      for (const line of po.lines || []) {
        const pending = (Number(line.quantity) || 0) - (Number(line.received) || 0);
        if (pending <= 0) continue;
        await save("inventoryMovements", {
          itemId: line.itemId,
          itemName: line.name,
          type: "receipt",
          quantity: pending,
          unitCost: Number(line.unitPrice) || 0,
          reference: po.number,
          date: todayIso(),
          note: `Received on ${po.number}`,
        });
        receivedByItem.set(line.itemId, (receivedByItem.get(line.itemId) || 0) + pending);
      }
      for (const [itemId, quantity] of receivedByItem) {
        const item = inventoryItems.find((row) => row.id === itemId);
        if (item) await save("inventoryItems", { ...item, stock: stockOf(item) + quantity });
      }
      await save("purchaseOrders", {
        ...po,
        status: "received",
        receivedAt: new Date().toISOString(),
        lines: (po.lines || []).map((line) => ({ ...line, received: Number(line.quantity) || 0 })),
      });
      await logActivity(`Received purchase order ${po.number} from ${po.supplierName}`, "inventory");
    } finally {
      setBusy(false);
    }
  };

  const remove = async (po) => {
    if (typeof window !== "undefined" && !window.confirm(`Delete purchase order ${po.number}? Received stock stays in the history.`)) return;
    await removeRecord("purchaseOrders", po.id);
    await logActivity(`Deleted purchase order ${po.number}`, "inventory");
  };

  return (
    <div className="space-y-6 neo-rise">
      <PageHeader
        eyebrow="Inventory & supply"
        title="Purchase orders"
        description="Order stock from a supplier and receive it in one step; receiving writes the stock in and keeps the history."
      >
        <button type="button" onClick={() => setDialogOpen(true)} className="neo-btn neo-btn-accent px-5 py-2.5 text-sm font-semibold">
          <Plus className="h-4 w-4" /> New order
        </button>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Open orders" value={open.length} hint="Draft or sent" icon={Truck} tone="accent" />
        <Stat label="On order" value={formatEUR(onOrderValue(purchaseOrders))} hint="Net value still to be received" tone="warn" />
        <Stat
          label="Received"
          value={purchaseOrders.filter((po) => po.status === "received").length}
          hint="Fully delivered orders"
          icon={PackageCheck}
          tone="ok"
        />
      </div>

      <Section
        title="Order list"
        description="Open an order to change it, or receive it when the delivery arrives."
        action={
          <div className="flex flex-wrap items-center gap-1.5">
            {FILTERS.map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => setFilter(item.value)}
                className={
                  filter === item.value
                    ? "chip chip-accent px-3 py-1.5 text-[11px] font-semibold"
                    : "chip chip-neutral px-3 py-1.5 text-[11px] font-semibold"
                }
              >
                {item.label}
              </button>
            ))}
          </div>
        }
      >
        {rows.length === 0 ? (
          <EmptyState
            icon={Truck}
            title="No purchase orders"
            description="Create an order to restock the articles that ran low."
            action={
              <button type="button" onClick={() => setDialogOpen(true)} className="neo-btn px-4 py-2 text-xs font-semibold">
                New order
              </button>
            }
          />
        ) : (
          <div className="overflow-x-auto neo-scroll">
            <table className="w-full min-w-[880px] text-sm">
              <thead>
                <tr className="text-[10px] uppercase tracking-[0.12em] text-[color:var(--neo-ink-soft)]">
                  <th className="pb-2 text-left font-semibold">Order</th>
                  <th className="pb-2 text-left font-semibold">Supplier</th>
                  <th className="pb-2 text-left font-semibold">Ordered</th>
                  <th className="pb-2 text-left font-semibold">Expected</th>
                  <th className="pb-2 text-left font-semibold">Status</th>
                  <th className="pb-2 text-right font-semibold">Net</th>
                  <th className="pb-2 text-right font-semibold">Total</th>
                  <th className="pb-2 text-right font-semibold" />
                </tr>
              </thead>
              <tbody>
                {rows.map((po) => {
                  const pending = pendingReceiptLines(po).length;
                  return (
                    <tr key={po.id} className="border-t border-white/60">
                      <td className="py-2.5">
                        <span className="block tnum text-[color:var(--neo-ink)]">{po.number}</span>
                        <span className="block text-[10px] text-[color:var(--neo-ink-soft)]">
                          {(po.lines || []).length} line(s)
                          {pending && po.status !== "received" ? ` · ${pending} to receive` : ""}
                        </span>
                      </td>
                      <td className="py-2.5 text-[11px] text-[color:var(--neo-ink-soft)]">{po.supplierName || "—"}</td>
                      <td className="py-2.5 text-[11px] text-[color:var(--neo-ink-soft)]">{formatDate(po.orderDate)}</td>
                      <td className="py-2.5 text-[11px] text-[color:var(--neo-ink-soft)]">{po.expectedDate ? formatDate(po.expectedDate) : "—"}</td>
                      <td className="py-2.5">
                        <Badge tone={PO_STATUSES[po.status]?.tone || "neutral"}>{PO_STATUSES[po.status]?.label || po.status}</Badge>
                      </td>
                      <td className="py-2.5 text-right tnum text-[color:var(--neo-ink)]">{formatEUR(poNet(po), 2)}</td>
                      <td className="py-2.5 text-right font-semibold tnum text-[color:var(--neo-ink)]">
                        {formatEUR(poTotal(po), 2)}
                        <span className="block text-[10px] font-normal text-[color:var(--neo-ink-soft)]">VAT {formatEUR(poVat(po), 2)}</span>
                      </td>
                      <td className="py-2.5">
                        <div className="flex items-center justify-end gap-1.5">
                          {po.status !== "received" && po.status !== "cancelled" ? (
                            <button
                              type="button"
                              onClick={() => receive(po)}
                              disabled={busy}
                              className="neo-btn px-2.5 py-1 text-[10px] font-semibold text-[color:var(--neo-ok)]"
                            >
                              Receive
                            </button>
                          ) : null}
                          <button
                            type="button"
                            onClick={() => setEditing(po)}
                            className="neo-btn px-2.5 py-1 text-[10px] font-semibold text-[color:var(--neo-ink-soft)]"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => remove(po)}
                            className="neo-btn px-2.5 py-1 text-[10px] font-semibold text-[color:var(--neo-danger)]"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Section>

      <PurchaseOrderDialog open={dialogOpen} onOpenChange={setDialogOpen} />
      <PurchaseOrderDialog open={Boolean(editing)} onOpenChange={(value) => setEditing(value ? editing : null)} record={editing} />
      <p className="text-[11px] leading-relaxed text-[color:var(--neo-ink-soft)]">
        {suppliers.length} supplier(s) available. Receiving an order records a stock receipt per line and sets the order to received.
      </p>
    </div>
  );
}