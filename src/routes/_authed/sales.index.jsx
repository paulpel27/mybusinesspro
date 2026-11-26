import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowRight, ClipboardList, Clock, FileText, Repeat, TrendingUp } from "lucide-react";
import PageHeader from "@/components/neo/PageHeader";
import Section from "@/components/neo/Section";
import Stat from "@/components/neo/Stat";
import Badge from "@/components/neo/Badge";
import EmptyState from "@/components/neo/EmptyState";
import Loading from "@/components/neo/Loading";
import { useData } from "@/lib/DataContext";
import { formatDate, formatEUR, formatNumber } from "@/lib/format";
import { documentTotals, isOutstanding, shiftDay, todayIso } from "@/lib/accounting";
import { contractDue, daysSalesOutstanding, quoteTotals, salesRevenue } from "@/lib/sales";

export const Route = createFileRoute("/_authed/sales/")({ component: SalesDashboardPage });

function SalesDashboardPage() {
  const { ledgerInvoices, quotations, contracts, ready } = useData();

  if (!ready) return <Loading />;

  const today = todayIso();
  const salesInvoices = ledgerInvoices.filter((invoice) => invoice.type === "sales");
  const outstanding = salesInvoices.filter(isOutstanding);
  const outstandingTotal = outstanding.reduce((sum, invoice) => sum + documentTotals(invoice).total, 0);
  const overdue = outstanding.filter((invoice) => invoice.dueDate && invoice.dueDate < today);
  const overdueTotal = overdue.reduce((sum, invoice) => sum + documentTotals(invoice).total, 0);
  const drafts = salesInvoices.filter((invoice) => invoice.status === "draft");
  const accepted = quotations.filter((quote) => quote.status === "accepted");
  const toInvoiceValue = accepted.reduce((sum, quote) => sum + quoteTotals(quote).total, 0);
  const dueContracts = contracts.filter((contract) => contractDue(contract, today));
  const trailing = salesRevenue(salesInvoices, shiftDay(today, -365), today).net;
  const dso = daysSalesOutstanding(salesInvoices, today, trailing);
  const recent = salesInvoices.slice(0, 5);

  return (
    <div className="space-y-6 neo-rise">
      <PageHeader
        eyebrow="Sales"
        title="Sales dashboard"
        description="What is still to be invoiced, which invoices are open, and how quickly customers pay."
      >
        <Link to="/sales/quotations" className="neo-btn px-5 py-3 text-sm font-semibold">
          Quotations
        </Link>
        <Link to="/sales/invoices" className="neo-btn neo-btn-accent px-5 py-3 text-sm font-semibold">
          <FileText className="h-4 w-4" /> Sales invoices
        </Link>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="To be invoiced" value={formatEUR(toInvoiceValue)} hint={`${accepted.length} accepted quotations`} icon={ClipboardList} tone="accent" />
        <Stat label="Outstanding" value={formatEUR(outstandingTotal)} hint={`${outstanding.length} open invoices`} icon={FileText} tone="neutral" />
        <Stat
          label="Overdue"
          value={formatEUR(overdueTotal)}
          hint={`${overdue.length} invoices past the due date`}
          icon={Clock}
          tone={overdue.length ? "danger" : "ok"}
        />
        <Stat label="DSO" value={`${formatNumber(dso, 0)} d`} hint="Days sales outstanding, last 12 months" icon={TrendingUp} tone={dso > 30 ? "warn" : "ok"} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Section
          title="Ready to invoice"
          description="Accepted quotations that still need an invoice."
          action={
            <Link to="/sales/quotations" className="text-[11px] font-semibold text-[color:var(--neo-accent)]">
              Quotations
            </Link>
          }
        >
          {accepted.length === 0 ? (
            <EmptyState icon={ClipboardList} title="Nothing waiting" description="Accepted quotations appear here so you can bill them." />
          ) : (
            <ul className="divide-y divide-white/60">
              {accepted.map((quote) => (
                <li key={quote.id} className="flex flex-wrap items-center gap-3 py-2.5">
                  <span className="w-24 shrink-0 text-[11px] tnum text-[color:var(--neo-ink-soft)]">{quote.number}</span>
                  <span className="min-w-0 flex-1 truncate text-xs text-[color:var(--neo-ink)]">{quote.contactName}</span>
                  <span className="text-xs font-semibold tnum text-[color:var(--neo-ink)]">{formatEUR(quoteTotals(quote).total, 2)}</span>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section
          title="Contracts due"
          description="Recurring invoices that can be prepared now."
          action={
            <Link to="/sales/contracts" className="text-[11px] font-semibold text-[color:var(--neo-accent)]">
              Contracts
            </Link>
          }
        >
          {dueContracts.length === 0 ? (
            <EmptyState icon={Repeat} title="No contracts due" description="Contracts that reach their invoice date show up here." />
          ) : (
            <ul className="divide-y divide-white/60">
              {dueContracts.map((contract) => (
                <li key={contract.id} className="flex flex-wrap items-center gap-3 py-2.5">
                  <span className="min-w-0 flex-1 truncate text-xs text-[color:var(--neo-ink)]">{contract.customerName}</span>
                  <Badge tone="warn">due {formatDate(contract.nextRunDate, "short")}</Badge>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section
          title="Overdue invoices"
          description="Past the due date and still unpaid."
          className="lg:col-span-2"
          action={
            <Link to="/sales/invoices" className="inline-flex items-center gap-1 text-[11px] font-semibold text-[color:var(--neo-accent)]">
              All invoices <ArrowRight className="h-3 w-3" />
            </Link>
          }
        >
          {overdue.length === 0 ? (
            <EmptyState icon={Clock} title="Nothing overdue" description="Every open invoice is still within its payment term." />
          ) : (
            <ul className="divide-y divide-white/60">
              {overdue.map((invoice) => {
                const days = Math.floor((new Date(`${today}T00:00:00Z`) - new Date(`${invoice.dueDate}T00:00:00Z`)) / 86400000);
                return (
                  <li key={invoice.id} className="flex flex-wrap items-center gap-3 py-2.5">
                    <span className="w-24 shrink-0 text-[11px] tnum text-[color:var(--neo-ink-soft)]">{invoice.number}</span>
                    <span className="min-w-0 flex-1 truncate text-xs text-[color:var(--neo-ink)]">{invoice.contactName}</span>
                    <Badge tone="danger">{days}d overdue</Badge>
                    <span className="text-xs font-semibold tnum text-[color:var(--neo-ink)]">{formatEUR(documentTotals(invoice).total, 2)}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </Section>
      </div>

      <Section
        title="Recent invoices"
        description={`${drafts.length} draft invoice${drafts.length === 1 ? "" : "s"} waiting to be sent.`}
        action={
          <Link to="/sales/invoices" className="text-[11px] font-semibold text-[color:var(--neo-accent)]">
            Open invoices
          </Link>
        }
      >
        {recent.length === 0 ? (
          <EmptyState icon={FileText} title="No sales invoices yet" description="Create an invoice or turn a quotation into one." />
        ) : (
          <ul className="divide-y divide-white/60">
            {recent.map((invoice) => (
              <li key={invoice.id} className="flex flex-wrap items-center gap-3 py-2.5">
                <span className="w-20 shrink-0 text-[11px] tnum text-[color:var(--neo-ink-soft)]">{formatDate(invoice.date, "short")}</span>
                <span className="min-w-0 flex-1 truncate text-xs text-[color:var(--neo-ink)]">
                  {invoice.number} · {invoice.contactName}
                </span>
                <Badge tone={invoice.status === "paid" ? "ok" : invoice.status === "draft" ? "neutral" : invoice.status === "credited" ? "danger" : "warn"}>
                  {invoice.status === "credited" ? "Credited" : invoice.status === "paid" ? "Paid" : invoice.status === "draft" ? "Draft" : "Open"}
                </Badge>
                <span className="text-xs font-semibold tnum text-[color:var(--neo-ink)]">{formatEUR(documentTotals(invoice).total, 2)}</span>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </div>
  );
}