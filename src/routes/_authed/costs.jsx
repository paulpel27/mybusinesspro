import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Camera, Download, Paperclip, Pencil, Plus, ReceiptText, Search, Trash2, Wallet } from "lucide-react";
import PageHeader from "@/components/neo/PageHeader";
import Section from "@/components/neo/Section";
import Stat from "@/components/neo/Stat";
import Badge from "@/components/neo/Badge";
import Loading from "@/components/neo/Loading";
import EmptyState from "@/components/neo/EmptyState";
import CostDialog from "@/components/costs/CostDialog";
import CostTrendChart from "@/components/costs/CostTrendChart";
import ReceiptViewer from "@/components/costs/ReceiptViewer";
import { useData } from "@/lib/DataContext";
import { downloadCsv } from "@/lib/csv";
import {
  COST_CATEGORIES,
  costCategory,
  costSummary,
  costTotal,
  costVat,
  costYears,
  costsByCategory,
  costsCsv,
  filterCosts,
  monthlyCostSeries,
} from "@/lib/costs";
import { formatDate, formatEUR, formatNumber } from "@/lib/format";

export const Route = createFileRoute("/_authed/costs")({ component: CostsPage });

function CostsPage() {
  const { costs, costReceipts, settings, saveSettings, removeRecord, logActivity, ready } = useData();
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [category, setCategory] = useState("all");
  const [query, setQuery] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [viewing, setViewing] = useState(null);

  if (!ready) return <Loading />;

  const years = costYears(costs);
  const filtered = filterCosts(costs, { year, category, query });
  const summary = costSummary(filtered);
  const byCategory = costsByCategory(filtered);
  const highest = Math.max(1, ...byCategory.map((row) => row.total));
  const receiptById = new Map(costReceipts.map((row) => [row.id, row]));

  // The trend compares all costs of one year with the budget, so it ignores the
  // category and search filters that narrow the list below.
  const chartYear = year === "all" ? String(new Date().getFullYear()) : year;
  const budget = Number(settings && settings.costBudgetMonthly) || 0;
  const series = monthlyCostSeries(costs, { year: chartYear, budget });

  const openNew = () => {
    setEditing(null);
    setDialogOpen(true);
  };

  const openEdit = (cost) => {
    setEditing(cost);
    setDialogOpen(true);
  };

  const remove = async (cost) => {
    if (typeof window === "undefined") return;
    const label = cost.description || cost.supplier || "this cost";
    if (!window.confirm(`Delete ${label} of ${formatEUR(costTotal(cost), 2)}? Its receipt image is deleted too.`)) return;
    if (cost.receiptId) await removeRecord("costReceipts", cost.receiptId);
    await removeRecord("costs", cost.id);
    await logActivity(`Deleted cost ${label}`, "costs");
  };

  const exportCsv = () => downloadCsv(`kosten-${year === "all" ? "alle" : year}.csv`, costsCsv(filtered));

  return (
    <div className="space-y-6 neo-rise">
      <PageHeader
        eyebrow="Accounting"
        title="Business costs"
        description="What the business spends, per category and with the receipt image kept for your tax file."
      >
        <button type="button" onClick={exportCsv} className="neo-btn px-4 py-2.5 text-sm font-semibold">
          <Download className="h-4 w-4" /> Export CSV
        </button>
        <button type="button" onClick={openNew} className="neo-btn neo-btn-accent px-5 py-2.5 text-sm font-semibold">
          <Plus className="h-4 w-4" /> New cost
        </button>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Total costs" value={formatEUR(summary.total, 2)} hint={`${summary.count} costs in this selection`} icon={Wallet} tone="accent" />
        <Stat label="Excluding VAT" value={formatEUR(summary.net, 2)} hint="The deductible business cost" tone="neutral" />
        <Stat label="Deductible VAT" value={formatEUR(summary.vat, 2)} hint="Input VAT to reclaim" icon={ReceiptText} tone="ok" />
        <Stat
          label="Without receipt"
          value={formatNumber(summary.missingReceipts)}
          hint="Attach a photo for the tax file"
          icon={Camera}
          tone={summary.missingReceipts ? "warn" : "neutral"}
        />
      </div>

      <Section
        title={`Spend per month, ${chartYear}`}
        description="All categories together, month by month, against the budget you set. Red bars are months that went over."
      >
        <CostTrendChart
          series={series}
          budget={budget}
          onBudgetChange={(value) => saveSettings({ costBudgetMonthly: value })}
        />
      </Section>

      <Section
        title="Costs"
        description="Newest first. Filter by year, category or what you typed on the cost."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <select value={year} onChange={(event) => setYear(event.target.value)} className="neo-input w-auto cursor-pointer py-2 text-xs">
              <option value="all">All years</option>
              {years.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
            <select value={category} onChange={(event) => setCategory(event.target.value)} className="neo-input w-auto cursor-pointer py-2 text-xs">
              <option value="all">All categories</option>
              {Object.entries(COST_CATEGORIES).map(([value, item]) => (
                <option key={value} value={value}>
                  {item.label}
                </option>
              ))}
            </select>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[color:var(--neo-ink-soft)]" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search costs"
                className="neo-input w-full pl-9 sm:w-52"
              />
            </div>
          </div>
        }
      >
        {filtered.length === 0 ? (
          <EmptyState
            icon={ReceiptText}
            title="No costs yet"
            description="Log a supplier cost and attach the receipt, so nothing is missing when you file."
            action={
              <button type="button" onClick={openNew} className="neo-btn px-4 py-2 text-xs font-semibold">
                New cost
              </button>
            }
          />
        ) : (
          <ul className="space-y-2">
            {filtered.map((cost) => {
              const receipt = receiptById.get(cost.receiptId);
              return (
                <li key={cost.id} className="rounded-2xl px-2 py-2 transition-colors hover:bg-white/40">
                  <div className="flex flex-wrap items-center gap-3">
                    {receipt ? (
                      <button
                        type="button"
                        onClick={() => setViewing(receipt)}
                        className="h-11 w-11 shrink-0 overflow-hidden rounded-xl neo-inset-sm"
                        aria-label="View receipt"
                      >
                        <img src={receipt.dataUrl} alt="Receipt" className="h-full w-full object-cover" />
                      </button>
                    ) : (
                      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl neo-inset-sm text-[color:var(--neo-ink-soft)]">
                        <Paperclip className="h-4 w-4" />
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-[color:var(--neo-ink)]">{cost.description || cost.supplier}</p>
                      <p className="truncate text-[11px] text-[color:var(--neo-ink-soft)]">
                        {cost.supplier || "No supplier"} · {costCategory(cost.category).label} · {formatDate(cost.date, "short")}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold tnum text-[color:var(--neo-ink)]">{formatEUR(costTotal(cost), 2)}</p>
                      <p className="text-[10px] text-[color:var(--neo-ink-soft)]">VAT {formatEUR(costVat(cost), 2)}</p>
                    </div>
                    <Badge tone={receipt ? "ok" : "warn"}>{receipt ? "Receipt" : "No receipt"}</Badge>
                    <div className="flex gap-1.5">
                      <button type="button" onClick={() => openEdit(cost)} className="neo-btn h-8 w-8" aria-label="Edit cost">
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => remove(cost)}
                        className="neo-btn h-8 w-8 text-[color:var(--neo-danger)]"
                        aria-label="Delete cost"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Section>

      <Section title="By category" description="Where the money goes in this selection, including VAT.">
        {byCategory.length === 0 ? (
          <p className="text-xs text-[color:var(--neo-ink-soft)]">Nothing to break down yet.</p>
        ) : (
          <div className="space-y-3">
            {byCategory.map((row) => (
              <div key={row.key}>
                <div className="flex items-baseline justify-between gap-2 text-xs">
                  <span className="font-semibold text-[color:var(--neo-ink)]">
                    {row.label}
                    <span className="ml-2 text-[11px] font-normal text-[color:var(--neo-ink-soft)]">
                      {row.count} cost{row.count === 1 ? "" : "s"}
                    </span>
                  </span>
                  <span className="tnum text-[color:var(--neo-ink-soft)]">{formatEUR(row.total, 2)}</span>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full neo-inset-sm">
                  <div
                    className="h-full rounded-full bg-[color:var(--neo-accent)]"
                    style={{ width: `${Math.round((row.total / highest) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </Section>

      <CostDialog open={dialogOpen} onOpenChange={setDialogOpen} record={editing} />
      <ReceiptViewer
        receipt={viewing}
        open={Boolean(viewing)}
        onOpenChange={(value) => {
          if (!value) setViewing(null);
        }}
      />
    </div>
  );
}