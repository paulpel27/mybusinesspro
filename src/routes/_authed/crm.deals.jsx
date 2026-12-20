import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ArrowRight, Plus, Target } from "lucide-react";
import PageHeader from "@/components/neo/PageHeader";
import Section from "@/components/neo/Section";
import Stat from "@/components/neo/Stat";
import Badge from "@/components/neo/Badge";
import Loading from "@/components/neo/Loading";
import EmptyState from "@/components/neo/EmptyState";
import DealDialog from "@/components/crm/DealDialog";
import { useData } from "@/lib/DataContext";
import {
  OPEN_STAGES,
  closedDeals,
  dealsByStage,
  isLost,
  isWon,
  openDeals,
  pipelineValue,
  stageOf,
  weightedValue,
  winRate,
} from "@/lib/crm";
import { formatDate, formatEUR, formatNumber } from "@/lib/format";
import { todayIso } from "@/lib/accounting";

export const Route = createFileRoute("/_authed/crm/deals")({ component: DealsPage });

function DealsPage() {
  const { crmDeals, save, ready } = useData();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [owner, setOwner] = useState("all");

  if (!ready) return <Loading />;

  const owners = [...new Set(crmDeals.map((deal) => deal.owner).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  const deals = crmDeals.filter((deal) => owner === "all" || deal.owner === owner);
  const stages = dealsByStage(deals);
  const closed = closedDeals(deals).sort((a, b) => String(b.expectedCloseDate || "").localeCompare(String(a.expectedCloseDate || "")));
  const today = todayIso();

  const advance = async (deal) => {
    const index = OPEN_STAGES.indexOf(deal.stage);
    const next = OPEN_STAGES[index + 1] || "won";
    const stage = stageOf(next);
    await save("crmDeals", {
      ...deal,
      stage: next,
      probability: stage.probability,
      wonDate: next === "won" ? today : deal.wonDate || null,
    });
  };

  return (
    <div className="space-y-6 neo-rise">
      <PageHeader
        eyebrow="Customer relationship"
        title="Deal pipeline"
        description="Move an opportunity through the stages; the probability per stage drives the forecast."
      >
        <select value={owner} onChange={(event) => setOwner(event.target.value)} className="neo-input w-auto cursor-pointer">
          <option value="all">All owners</option>
          {owners.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
        <button type="button" onClick={() => setDialogOpen(true)} className="neo-btn neo-btn-accent px-5 py-2.5 text-sm font-semibold">
          <Plus className="h-4 w-4" /> New deal
        </button>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Open deals" value={formatNumber(openDeals(deals).length)} hint="Still in the pipeline" icon={Target} tone="accent" />
        <Stat label="Pipeline" value={formatEUR(pipelineValue(deals))} hint="Total value of open deals" tone="warn" />
        <Stat label="Forecast" value={formatEUR(weightedValue(deals))} hint="Weighted by stage probability" tone="ok" />
        <Stat label="Win rate" value={`${formatNumber(winRate(deals), 0)}%`} hint="Won against all closed deals" tone="neutral" />
      </div>

      <div className="grid gap-4 lg:grid-cols-4">
        {stages.map((stage) => (
          <Section key={stage.value} title={stage.label} description={`${stage.deals.length} deal(s) · ${formatEUR(stage.value)}`}>
            {stage.deals.length === 0 ? (
              <p className="py-6 text-center text-[11px] text-[color:var(--neo-ink-soft)]">No deals in this stage.</p>
            ) : (
              <ul className="space-y-2">
                {stage.deals.map((deal) => {
                  const overdue = deal.expectedCloseDate && deal.expectedCloseDate < today;
                  return (
                    <li key={deal.id} className="rounded-2xl neo-inset-sm p-3">
                      <p className="text-xs font-semibold leading-snug text-[color:var(--neo-ink)]">{deal.title}</p>
                      <p className="mt-1 truncate text-[11px] text-[color:var(--neo-ink-soft)]">{deal.contactName || "No contact"}</p>
                      <p className="mt-1.5 font-heading text-sm font-semibold tnum text-[color:var(--neo-ink)]">{formatEUR(deal.value)}</p>
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <span className={`text-[10px] ${overdue ? "font-semibold text-[color:var(--neo-danger)]" : "text-[color:var(--neo-ink-soft)]"}`}>
                          {deal.expectedCloseDate ? formatDate(deal.expectedCloseDate, "short") : "No date"} · {deal.probability ?? stage.probability}%
                        </span>
                      </div>
                      <div className="mt-2 flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => advance(deal)}
                          className="neo-btn flex-1 px-2 py-1 text-[10px] font-semibold text-[color:var(--neo-accent)]"
                        >
                          <ArrowRight className="h-3 w-3" /> {OPEN_STAGES.indexOf(deal.stage) === OPEN_STAGES.length - 1 ? "Won" : "Advance"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditing(deal)}
                          className="neo-btn px-2 py-1 text-[10px] font-semibold text-[color:var(--neo-ink-soft)]"
                        >
                          Edit
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </Section>
        ))}
      </div>

      <Section title="Closed deals" description="Won and lost opportunities, newest close date first.">
        {closed.length === 0 ? (
          <EmptyState icon={Target} title="No closed deals yet" description="Deals show up here once they are won or lost." />
        ) : (
          <div className="overflow-x-auto neo-scroll">
            <table className="w-full min-w-[680px] text-sm">
              <thead>
                <tr className="text-[10px] uppercase tracking-[0.12em] text-[color:var(--neo-ink-soft)]">
                  <th className="pb-2 text-left font-semibold">Deal</th>
                  <th className="pb-2 text-left font-semibold">Contact</th>
                  <th className="pb-2 text-left font-semibold">Result</th>
                  <th className="pb-2 text-left font-semibold">Closed</th>
                  <th className="pb-2 text-left font-semibold">Owner</th>
                  <th className="pb-2 text-right font-semibold">Value</th>
                </tr>
              </thead>
              <tbody>
                {closed.map((deal) => (
                  <tr key={deal.id} className="border-t border-white/60">
                    <td className="py-2.5">
                      <span className="block text-[color:var(--neo-ink)]">{deal.title}</span>
                      {isLost(deal) && deal.lostReason ? (
                        <span className="block text-[10px] text-[color:var(--neo-ink-soft)]">{deal.lostReason}</span>
                      ) : null}
                    </td>
                    <td className="py-2.5 text-[11px] text-[color:var(--neo-ink-soft)]">{deal.contactName || "—"}</td>
                    <td className="py-2.5">
                      <Badge tone={isWon(deal) ? "ok" : "danger"}>{isWon(deal) ? "Won" : "Lost"}</Badge>
                    </td>
                    <td className="py-2.5 text-[11px] text-[color:var(--neo-ink-soft)]">
                      {formatDate(deal.wonDate || deal.expectedCloseDate)}
                    </td>
                    <td className="py-2.5 text-[11px] text-[color:var(--neo-ink-soft)]">{deal.owner || "Unassigned"}</td>
                    <td className="py-2.5 text-right font-semibold tnum text-[color:var(--neo-ink)]">{formatEUR(deal.value)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>

      <DealDialog open={dialogOpen} onOpenChange={setDialogOpen} />
      <DealDialog open={Boolean(editing)} onOpenChange={(value) => setEditing(value ? editing : null)} record={editing} />
    </div>
  );
}