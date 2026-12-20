import { useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { AlertTriangle, Boxes, PackagePlus, Plus, Truck } from "lucide-react";
import PageHeader from "@/components/neo/PageHeader";
import Section from "@/components/neo/Section";
import Stat from "@/components/neo/Stat";
import Badge from "@/components/neo/Badge";
import Loading from "@/components/neo/Loading";
import EmptyState from "@/components/neo/EmptyState";
import MovementDialog from "@/components/inventory/MovementDialog";
import { useData } from "@/lib/DataContext";
import {
  MOVEMENT_TYPES,
  PO_STATUSES,
  activeItems,
  lowStockItems,
  onOrderValue,
  openPurchaseOrders,
  poNet,
  stockOf,
  stockValue,
} from "@/lib/inventory";
import { formatDate, formatEUR, formatNumber } from "@/lib/format";

export const Route = createFileRoute("/_authed/inventory/")({ component: InventoryDashboard });

function InventoryDashboard() {
  const { inventoryItems, inventoryMovements, purchaseOrders, suppliers, ready } = useData();
  const [movementOpen, setMovementOpen] = useState(false);

  if (!ready) return <Loading />;

  const items = activeItems(inventoryItems);
  const low = lowStockItems(inventoryItems);
  const openOrders = openPurchaseOrders(purchaseOrders);
  const recent = inventoryMovements.slice(0, 6);
  const supplierName = (id) => suppliers.find((supplier) => supplier.id === id)?.name || "—";

  return (
    <div className="space-y-6 neo-rise">
      <PageHeader
        eyebrow="Inventory & supply"
        title="Stock overview"
        description="What is on the shelf, what needs reordering and what is on its way from a supplier."
      >
        <Link to="/inventory/items" className="neo-btn px-4 py-2.5 text-sm font-semibold">
          <Boxes className="h-4 w-4" /> Articles
        </Link>
        <Link to="/inventory/purchase-orders" className="neo-btn px-4 py-2.5 text-sm font-semibold">
          <Truck className="h-4 w-4" /> Purchase orders
        </Link>
        <button
          type="button"
          onClick={() => setMovementOpen(true)}
          className="neo-btn neo-btn-accent px-5 py-2.5 text-sm font-semibold"
        >
          <Plus className="h-4 w-4" /> Movement
        </button>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Articles" value={formatNumber(items.length)} hint={`${suppliers.length} suppliers`} icon={Boxes} tone="accent" />
        <Stat label="Stock value" value={formatEUR(stockValue(inventoryItems))} hint="At purchase price" icon={PackagePlus} tone="ok" />
        <Stat
          label="Low stock"
          value={formatNumber(low.length)}
          hint={low.length ? "At or below the reorder level" : "Everything above its level"}
          icon={AlertTriangle}
          tone={low.length ? "danger" : "neutral"}
        />
        <Stat label="On order" value={formatEUR(onOrderValue(purchaseOrders))} hint={`${openOrders.length} open order(s)`} icon={Truck} tone="warn" />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
        <Section
          title="Reorder list"
          description="Articles at or below their reorder level, the tightest first."
          action={
            <Link to="/inventory/items" className="neo-btn px-3 py-1.5 text-[11px] font-semibold">
              All articles
            </Link>
          }
        >
          {low.length === 0 ? (
            <EmptyState icon={Boxes} title="Stock levels are fine" description="No article is at or below its reorder level." />
          ) : (
            <ul className="space-y-2">
              {low.slice(0, 6).map((item) => (
                <li key={item.id} className="flex items-center gap-3 rounded-2xl neo-inset-sm px-3 py-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-[color:var(--neo-ink)]">{item.name}</p>
                    <p className="mt-0.5 truncate text-[11px] text-[color:var(--neo-ink-soft)]">
                      {item.sku} · {supplierName(item.supplierId)}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-xs font-semibold tnum text-[color:var(--neo-danger)]">
                      {formatNumber(stockOf(item), 2)} {item.unit}
                    </p>
                    <p className="text-[10px] text-[color:var(--neo-ink-soft)]">level {formatNumber(item.reorderLevel, 0)}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section
          title="Open purchase orders"
          description="Ordered but not yet received."
          action={
            <Link to="/inventory/purchase-orders" className="neo-btn px-3 py-1.5 text-[11px] font-semibold">
              All orders
            </Link>
          }
        >
          {openOrders.length === 0 ? (
            <EmptyState icon={Truck} title="Nothing on order" description="Create a purchase order to restock an article." />
          ) : (
            <ul className="space-y-2">
              {openOrders.slice(0, 6).map((po) => (
                <li key={po.id} className="flex items-center gap-3 rounded-2xl neo-inset-sm px-3 py-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-[color:var(--neo-ink)]">
                      {po.number} · {po.supplierName}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[color:var(--neo-ink-soft)]">
                      Ordered {formatDate(po.orderDate, "short")}
                      {po.expectedDate ? ` · expected ${formatDate(po.expectedDate, "short")}` : ""}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Badge tone={PO_STATUSES[po.status]?.tone || "neutral"}>{PO_STATUSES[po.status]?.label || po.status}</Badge>
                    <span className="text-xs font-semibold tnum text-[color:var(--neo-ink)]">{formatEUR(poNet(po))}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>

      <Section
        title="Recent stock movements"
        description="Receipts, issues and corrections, newest first."
        action={
          <Link to="/inventory/movements" className="neo-btn px-3 py-1.5 text-[11px] font-semibold">
            Full history
          </Link>
        }
      >
        {recent.length === 0 ? (
          <EmptyState icon={PackagePlus} title="No movements yet" description="Record a receipt or an issue to start the history." />
        ) : (
          <ul className="divide-y divide-white/60">
            {recent.map((movement) => (
              <li key={movement.id} className="flex items-center gap-3 py-2.5">
                <Badge tone={MOVEMENT_TYPES[movement.type]?.tone || "neutral"}>{MOVEMENT_TYPES[movement.type]?.label || movement.type}</Badge>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs text-[color:var(--neo-ink)]">{movement.itemName}</p>
                  <p className="truncate text-[10px] text-[color:var(--neo-ink-soft)]">
                    {formatDate(movement.date, "short")}
                    {movement.reference ? ` · ${movement.reference}` : ""}
                  </p>
                </div>
                <span className="shrink-0 text-xs font-semibold tnum text-[color:var(--neo-ink)]">
                  {movement.type === "issue" ? "-" : ""}
                  {formatNumber(Math.abs(Number(movement.quantity) || 0), 2)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <MovementDialog open={movementOpen} onOpenChange={setMovementOpen} items={inventoryItems} />
    </div>
  );
}