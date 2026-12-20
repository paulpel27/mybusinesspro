import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { AlertTriangle, Boxes, Plus, Search } from "lucide-react";
import PageHeader from "@/components/neo/PageHeader";
import Section from "@/components/neo/Section";
import Stat from "@/components/neo/Stat";
import Badge from "@/components/neo/Badge";
import Loading from "@/components/neo/Loading";
import EmptyState from "@/components/neo/EmptyState";
import ItemDialog from "@/components/inventory/ItemDialog";
import MovementDialog from "@/components/inventory/MovementDialog";
import { useData } from "@/lib/DataContext";
import { activeItems, isLowStock, stockOf, stockValue } from "@/lib/inventory";
import { formatEUR, formatNumber } from "@/lib/format";

export const Route = createFileRoute("/_authed/inventory/items")({ component: ItemsPage });

function ItemsPage() {
  const { inventoryItems, suppliers, removeRecord, logActivity, ready } = useData();
  const [query, setQuery] = useState("");
  const [onlyLow, setOnlyLow] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [movementOpen, setMovementOpen] = useState(false);

  if (!ready) return <Loading />;

  const rows = inventoryItems.filter((item) => {
    if (onlyLow && !isLowStock(item)) return false;
    const needle = query.trim().toLowerCase();
    if (!needle) return true;
    return [item.sku, item.name, item.category, item.location].filter(Boolean).some((value) => String(value).toLowerCase().includes(needle));
  });
  const supplierName = (id) => suppliers.find((supplier) => supplier.id === id)?.name || "—";

  const remove = async (item) => {
    if (typeof window !== "undefined" && !window.confirm(`Delete article ${item.sku}? Its movements stay in the history.`)) return;
    await removeRecord("inventoryItems", item.id);
    await logActivity(`Deleted article ${item.sku}`, "inventory");
  };

  return (
    <div className="space-y-6 neo-rise">
      <PageHeader
        eyebrow="Inventory & supply"
        title="Articles"
        description="Everything you keep in stock, with its level, minimum stock level, prices and supplier."
      >
        <button type="button" onClick={() => setMovementOpen(true)} className="neo-btn px-4 py-2.5 text-sm font-semibold">
          <Boxes className="h-4 w-4" /> Movement
        </button>
        <button type="button" onClick={() => setDialogOpen(true)} className="neo-btn neo-btn-accent px-5 py-2.5 text-sm font-semibold">
          <Plus className="h-4 w-4" /> New article
        </button>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Articles" value={formatNumber(activeItems(inventoryItems).length)} hint="Active in stock" tone="accent" />
        <Stat label="Stock value" value={formatEUR(stockValue(inventoryItems))} hint="At purchase price" tone="ok" />
        <Stat
          label="Low stock"
          value={formatNumber(inventoryItems.filter(isLowStock).length)}
          hint="At or below the minimum level"
          icon={AlertTriangle}
          tone={inventoryItems.some(isLowStock) ? "danger" : "neutral"}
        />
      </div>

      <Section
        title="Article list"
        description="Stock changes are recorded as movements; the level here follows them."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[color:var(--neo-ink-soft)]" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search articles"
                className="neo-input w-full pl-9 sm:w-56"
              />
            </div>
            <button
              type="button"
              onClick={() => setOnlyLow((value) => !value)}
              className={
                onlyLow
                  ? "chip chip-danger px-3 py-2 text-[11px] font-semibold"
                  : "chip chip-neutral px-3 py-2 text-[11px] font-semibold"
              }
            >
              Low stock only
            </button>
          </div>
        }
      >
        {rows.length === 0 ? (
          <EmptyState
            icon={Boxes}
            title="No articles found"
            description="Add the items you keep in stock, or clear the search to see everything."
            action={
              <button type="button" onClick={() => setDialogOpen(true)} className="neo-btn px-4 py-2 text-xs font-semibold">
                New article
              </button>
            }
          />
        ) : (
          <div className="overflow-x-auto neo-scroll">
            <table className="w-full min-w-[880px] text-sm">
              <thead>
                <tr className="text-[10px] uppercase tracking-[0.12em] text-[color:var(--neo-ink-soft)]">
                  <th className="pb-2 text-left font-semibold">Code</th>
                  <th className="pb-2 text-left font-semibold">Article</th>
                  <th className="pb-2 text-left font-semibold">Supplier</th>
                  <th className="pb-2 text-right font-semibold">Stock</th>
                  <th className="pb-2 text-right font-semibold">Min</th>
                  <th className="pb-2 text-right font-semibold">Purchase</th>
                  <th className="pb-2 text-right font-semibold">Value</th>
                  <th className="pb-2 text-right font-semibold" />
                </tr>
              </thead>
              <tbody>
                {rows.map((item) => (
                  <tr key={item.id} className="border-t border-white/60">
                    <td className="py-2.5 tnum text-[color:var(--neo-ink-soft)]">{item.sku}</td>
                    <td className="py-2.5">
                      <span className="block text-[color:var(--neo-ink)]">{item.name}</span>
                      <span className="block text-[10px] text-[color:var(--neo-ink-soft)]">
                        {item.category}
                        {item.location ? ` · ${item.location}` : ""}
                      </span>
                    </td>
                    <td className="py-2.5 text-[11px] text-[color:var(--neo-ink-soft)]">{supplierName(item.supplierId)}</td>
                    <td className="py-2.5 text-right">
                      <span className={isLowStock(item) ? "font-semibold tnum text-[color:var(--neo-danger)]" : "tnum text-[color:var(--neo-ink)]"}>
                        {formatNumber(stockOf(item), 2)} {item.unit}
                      </span>
                      {isLowStock(item) ? <Badge tone="danger" className="ml-2">reorder</Badge> : null}
                    </td>
                    <td className="py-2.5 text-right tnum text-[color:var(--neo-ink-soft)]">{formatNumber(item.reorderLevel, 0)}</td>
                    <td className="py-2.5 text-right tnum text-[color:var(--neo-ink)]">{formatEUR(item.purchasePrice, 2)}</td>
                    <td className="py-2.5 text-right font-semibold tnum text-[color:var(--neo-ink)]">
                      {formatEUR(stockOf(item) * (Number(item.purchasePrice) || 0))}
                    </td>
                    <td className="py-2.5">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditing(item)}
                          className="neo-btn px-2.5 py-1 text-[10px] font-semibold text-[color:var(--neo-ink-soft)]"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => remove(item)}
                          className="neo-btn px-2.5 py-1 text-[10px] font-semibold text-[color:var(--neo-danger)]"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>

      <ItemDialog open={dialogOpen} onOpenChange={setDialogOpen} />
      <ItemDialog open={Boolean(editing)} onOpenChange={(value) => setEditing(value ? editing : null)} record={editing} />
      <MovementDialog open={movementOpen} onOpenChange={setMovementOpen} items={inventoryItems} />
    </div>
  );
}