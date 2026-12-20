import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Plus, Truck } from "lucide-react";
import PageHeader from "@/components/neo/PageHeader";
import Section from "@/components/neo/Section";
import Badge from "@/components/neo/Badge";
import Loading from "@/components/neo/Loading";
import EmptyState from "@/components/neo/EmptyState";
import SupplierDialog from "@/components/inventory/SupplierDialog";
import { useData } from "@/lib/DataContext";
import { formatNumber } from "@/lib/format";

export const Route = createFileRoute("/_authed/inventory/suppliers")({ component: SuppliersPage });

function SuppliersPage() {
  const { suppliers, inventoryItems, removeRecord, logActivity, ready } = useData();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  if (!ready) return <Loading />;

  const articlesFor = (id) => inventoryItems.filter((item) => item.supplierId === id).length;

  const remove = async (supplier) => {
    if (typeof window !== "undefined" && !window.confirm(`Delete ${supplier.name}? Articles that point to it stay in stock.`)) return;
    await removeRecord("suppliers", supplier.id);
    await logActivity(`Deleted supplier ${supplier.name}`, "inventory");
  };

  return (
    <div className="space-y-6 neo-rise">
      <PageHeader
        eyebrow="Inventory & supply"
        title="Suppliers"
        description="Who delivers your stock, how long they take and what payment term they use."
      >
        <button type="button" onClick={() => setDialogOpen(true)} className="neo-btn neo-btn-accent px-5 py-2.5 text-sm font-semibold">
          <Plus className="h-4 w-4" /> New supplier
        </button>
      </PageHeader>

      <Section title="Supplier list" description="Lead time and payment term are copied onto new purchase orders.">
        {suppliers.length === 0 ? (
          <EmptyState
            icon={Truck}
            title="No suppliers"
            description="Add the companies you order from to link them to articles and purchase orders."
            action={
              <button type="button" onClick={() => setDialogOpen(true)} className="neo-btn px-4 py-2 text-xs font-semibold">
                New supplier
              </button>
            }
          />
        ) : (
          <div className="overflow-x-auto neo-scroll">
            <table className="w-full min-w-[820px] text-sm">
              <thead>
                <tr className="text-[10px] uppercase tracking-[0.12em] text-[color:var(--neo-ink-soft)]">
                  <th className="pb-2 text-left font-semibold">Supplier</th>
                  <th className="pb-2 text-left font-semibold">Contact</th>
                  <th className="pb-2 text-left font-semibold">Category</th>
                  <th className="pb-2 text-right font-semibold">Lead time</th>
                  <th className="pb-2 text-right font-semibold">Payment</th>
                  <th className="pb-2 text-right font-semibold">Articles</th>
                  <th className="pb-2 text-left font-semibold">Status</th>
                  <th className="pb-2 text-right font-semibold" />
                </tr>
              </thead>
              <tbody>
                {suppliers.map((supplier) => (
                  <tr key={supplier.id} className="border-t border-white/60">
                    <td className="py-2.5">
                      <span className="block font-semibold text-[color:var(--neo-ink)]">{supplier.name}</span>
                      <span className="block text-[10px] text-[color:var(--neo-ink-soft)]">
                        {[supplier.city, supplier.country].filter(Boolean).join(", ")}
                      </span>
                    </td>
                    <td className="py-2.5 text-[11px] text-[color:var(--neo-ink-soft)]">
                      <span className="block">{supplier.contactPerson || "—"}</span>
                      <span className="block">{supplier.email || supplier.phone || ""}</span>
                    </td>
                    <td className="py-2.5 text-[11px] text-[color:var(--neo-ink-soft)]">{supplier.category || "—"}</td>
                    <td className="py-2.5 text-right tnum text-[color:var(--neo-ink)]">{formatNumber(supplier.leadTimeDays, 0)} d</td>
                    <td className="py-2.5 text-right tnum text-[color:var(--neo-ink)]">{formatNumber(supplier.paymentTermDays, 0)} d</td>
                    <td className="py-2.5 text-right tnum text-[color:var(--neo-ink-soft)]">{articlesFor(supplier.id)}</td>
                    <td className="py-2.5">
                      <Badge tone={supplier.status === "inactive" ? "neutral" : "ok"}>{supplier.status === "inactive" ? "Inactive" : "Active"}</Badge>
                    </td>
                    <td className="py-2.5">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditing(supplier)}
                          className="neo-btn px-2.5 py-1 text-[10px] font-semibold text-[color:var(--neo-ink-soft)]"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => remove(supplier)}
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

      <SupplierDialog open={dialogOpen} onOpenChange={setDialogOpen} />
      <SupplierDialog open={Boolean(editing)} onOpenChange={(value) => setEditing(value ? editing : null)} record={editing} />
    </div>
  );
}