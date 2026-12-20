import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ArrowDownLeft, ArrowUpRight, PackagePlus, Plus } from "lucide-react";
import PageHeader from "@/components/neo/PageHeader";
import Section from "@/components/neo/Section";
import Stat from "@/components/neo/Stat";
import Badge from "@/components/neo/Badge";
import Loading from "@/components/neo/Loading";
import EmptyState from "@/components/neo/EmptyState";
import MovementDialog from "@/components/inventory/MovementDialog";
import { useData } from "@/lib/DataContext";
import { MOVEMENT_TYPES, movementQuantity, movementSummary } from "@/lib/inventory";
import { formatDate, formatEUR, formatNumber } from "@/lib/format";

const FILTERS = [
  { value: "all", label: "All" },
  { value: "receipt", label: "Receipts" },
  { value: "issue", label: "Issues" },
  { value: "adjustment", label: "Adjustments" },
];

export const Route = createFileRoute("/_authed/inventory/movements")({ component: MovementsPage });

function MovementsPage() {
  const { inventoryMovements, inventoryItems, ready } = useData();
  const [type, setType] = useState("all");
  const [itemId, setItemId] = useState("all");
  const [dialogOpen, setDialogOpen] = useState(false);

  if (!ready) return <Loading />;

  const rows = inventoryMovements.filter((movement) => {
    if (type !== "all" && movement.type !== type) return false;
    if (itemId !== "all" && movement.itemId !== itemId) return false;
    return true;
  });
  const totals = movementSummary(inventoryMovements);

  return (
    <div className="space-y-6 neo-rise">
      <PageHeader
        eyebrow="Inventory & supply"
        title="Stock movements"
        description="Every receipt, issue and correction, so the stock level of an article can always be explained."
      >
        <button type="button" onClick={() => setDialogOpen(true)} className="neo-btn neo-btn-accent px-5 py-2.5 text-sm font-semibold">
          <Plus className="h-4 w-4" /> Record movement
        </button>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Received" value={formatNumber(totals.received, 2)} hint="Units in" icon={ArrowDownLeft} tone="ok" />
        <Stat label="Issued" value={formatNumber(totals.issued, 2)} hint="Units out" icon={ArrowUpRight} tone="warn" />
        <Stat label="Adjusted" value={formatNumber(totals.adjusted, 2)} hint="Corrections and write-offs" icon={PackagePlus} tone="accent" />
        <Stat label="Movement value" value={formatEUR(totals.value)} hint="At the recorded unit cost" tone="neutral" />
      </div>

      <Section
        title="Movement history"
        description="Newest first. A correction is posted as a new movement, so the history stays intact."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {FILTERS.map((filter) => (
                <button
                  key={filter.value}
                  type="button"
                  onClick={() => setType(filter.value)}
                  className={
                    type === filter.value
                      ? "chip chip-accent px-3 py-1.5 text-[11px] font-semibold"
                      : "chip chip-neutral px-3 py-1.5 text-[11px] font-semibold"
                  }
                >
                  {filter.label}
                </button>
              ))}
            </div>
            <select value={itemId} onChange={(event) => setItemId(event.target.value)} className="neo-input w-auto cursor-pointer">
              <option value="all">All articles</option>
              {inventoryItems.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.sku} · {item.name}
                </option>
              ))}
            </select>
          </div>
        }
      >
        {rows.length === 0 ? (
          <EmptyState
            icon={PackagePlus}
            title="No movements"
            description="Record a receipt when stock comes in and an issue when it goes out."
            action={
              <button type="button" onClick={() => setDialogOpen(true)} className="neo-btn px-4 py-2 text-xs font-semibold">
                Record movement
              </button>
            }
          />
        ) : (
          <div className="overflow-x-auto neo-scroll">
            <table className="w-full min-w-[760px] text-sm">
              <thead>
                <tr className="text-[10px] uppercase tracking-[0.12em] text-[color:var(--neo-ink-soft)]">
                  <th className="pb-2 text-left font-semibold">Date</th>
                  <th className="pb-2 text-left font-semibold">Article</th>
                  <th className="pb-2 text-left font-semibold">Movement</th>
                  <th className="pb-2 text-right font-semibold">Quantity</th>
                  <th className="pb-2 text-right font-semibold">Unit cost</th>
                  <th className="pb-2 text-left font-semibold">Reference</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((movement) => (
                  <tr key={movement.id} className="border-t border-white/60">
                    <td className="py-2.5 text-[11px] text-[color:var(--neo-ink-soft)]">{formatDate(movement.date)}</td>
                    <td className="py-2.5 text-[color:var(--neo-ink)]">
                      {movement.itemName}
                      {movement.note ? <span className="block text-[10px] text-[color:var(--neo-ink-soft)]">{movement.note}</span> : null}
                    </td>
                    <td className="py-2.5">
                      <Badge tone={MOVEMENT_TYPES[movement.type]?.tone || "neutral"}>
                        {MOVEMENT_TYPES[movement.type]?.label || movement.type}
                      </Badge>
                    </td>
                    <td className="py-2.5 text-right font-semibold tnum text-[color:var(--neo-ink)]">
                      {formatNumber(movementQuantity(movement), 2)}
                    </td>
                    <td className="py-2.5 text-right tnum text-[color:var(--neo-ink-soft)]">{formatEUR(movement.unitCost, 2)}</td>
                    <td className="py-2.5 text-[11px] text-[color:var(--neo-ink-soft)]">{movement.reference || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>

      <MovementDialog open={dialogOpen} onOpenChange={setDialogOpen} items={inventoryItems} />
    </div>
  );
}