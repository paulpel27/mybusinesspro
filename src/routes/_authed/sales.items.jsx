import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Package, Plus } from "lucide-react";
import PageHeader from "@/components/neo/PageHeader";
import Section from "@/components/neo/Section";
import Stat from "@/components/neo/Stat";
import Badge from "@/components/neo/Badge";
import EmptyState from "@/components/neo/EmptyState";
import Loading from "@/components/neo/Loading";
import ItemDialog from "@/components/sales/ItemDialog";
import { useData } from "@/lib/DataContext";
import { formatDate, formatEUR, formatNumber } from "@/lib/format";
import { todayIso } from "@/lib/accounting";
import { VAT_CATEGORIES, categoryOf } from "@/lib/vat";
import { UNITS, revenueByItem } from "@/lib/sales";

export const Route = createFileRoute("/_authed/sales/items")({ component: SalesItemsPage });

function SalesItemsPage() {
  const { salesItems, ledgerInvoices, ledgerAccounts, ready } = useData();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  if (!ready) return <Loading />;

  const today = todayIso();
  const yearStart = `${today.slice(0, 4)}-01-01`;
  const sold = revenueByItem(ledgerInvoices, salesItems, yearStart, today);
  const soldById = new Map(sold.map((row) => [row.key, row]));
  const totalRevenue = sold.reduce((sum, row) => sum + row.net, 0);
  const best = sold[0];
  const accountName = (code) => {
    const account = ledgerAccounts.find((item) => item.code === code);
    return account ? account.name : code;
  };

  return (
    <div className="space-y-6 neo-rise">
      <PageHeader
        eyebrow="Sales"
        title="Sales items"
        description="The catalogue behind your invoices and contracts, with price, VAT code and revenue account."
      >
        <button type="button" onClick={() => setDialogOpen(true)} className="neo-btn neo-btn-accent px-5 py-3 text-sm font-semibold">
          <Plus className="h-4 w-4" /> New item
        </button>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Items" value={salesItems.length} hint="In the catalogue" tone="accent" />
        <Stat label="Sold this year" value={formatEUR(totalRevenue)} hint="Net revenue from invoice lines" tone="ok" />
        <Stat label="Best seller" value={best ? best.name : "—"} hint={best ? `${formatEUR(best.net)} this year` : "No sales yet"} tone="neutral" />
      </div>

      <Section title="Catalogue" description="Prices are per unit and exclude VAT.">
        {salesItems.length === 0 ? (
          <EmptyState
            icon={Package}
            title="No sales items"
            description="Add the products and services you invoice so lines fill themselves in."
            action={
              <button type="button" onClick={() => setDialogOpen(true)} className="neo-btn px-4 py-2 text-xs font-semibold">
                New item
              </button>
            }
          />
        ) : (
          <div className="overflow-x-auto neo-scroll">
            <table className="w-full min-w-[700px] text-sm">
              <thead>
                <tr className="text-[10px] uppercase tracking-[0.12em] text-[color:var(--neo-ink-soft)]">
                  <th className="pb-2 text-left font-semibold">Code</th>
                  <th className="pb-2 text-left font-semibold">Item</th>
                  <th className="pb-2 text-left font-semibold">Unit</th>
                  <th className="pb-2 text-right font-semibold">Price</th>
                  <th className="pb-2 text-left font-semibold">VAT</th>
                  <th className="pb-2 text-left font-semibold">Account</th>
                  <th className="pb-2 text-right font-semibold">Sold</th>
                  <th className="pb-2 text-right font-semibold" />
                </tr>
              </thead>
              <tbody>
                {salesItems.map((item) => {
                  const row = soldById.get(item.id);
                  const lastPrice = (item.priceHistory || []).slice(-1)[0];
                  return (
                    <tr key={item.id} className="border-t border-white/60">
                      <td className="py-2.5 tnum text-[color:var(--neo-ink-soft)]">{item.code}</td>
                      <td className="py-2.5 text-[color:var(--neo-ink)]">
                        {item.name}
                        <span className="block text-[10px] text-[color:var(--neo-ink-soft)]">
                          {lastPrice ? `price set ${formatDate(lastPrice.date, "short")}` : item.description}
                        </span>
                      </td>
                      <td className="py-2.5 text-[11px] text-[color:var(--neo-ink-soft)]">{UNITS[item.unit] || item.unit}</td>
                      <td className="py-2.5 text-right font-semibold tnum text-[color:var(--neo-ink)]">{formatEUR(item.price, 2)}</td>
                      <td className="py-2.5">
                        <Badge tone="neutral">{VAT_CATEGORIES[categoryOf(item)].label}</Badge>
                      </td>
                      <td className="py-2.5 text-[11px] text-[color:var(--neo-ink-soft)]">
                        {item.accountCode} · {accountName(item.accountCode)}
                      </td>
                      <td className="py-2.5 text-right tnum text-[color:var(--neo-ink)]">
                        {row ? `${formatNumber(row.quantity, 2)} · ${formatEUR(row.net)}` : "—"}
                      </td>
                      <td className="py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => setEditing(item)}
                          className="neo-btn px-3 py-1.5 text-[11px] font-semibold text-[color:var(--neo-ink-soft)]"
                        >
                          Edit
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Section>

      <ItemDialog open={dialogOpen} onOpenChange={setDialogOpen} items={salesItems} />
      <ItemDialog open={Boolean(editing)} onOpenChange={(value) => setEditing(value ? editing : null)} record={editing} items={salesItems} />
    </div>
  );
}