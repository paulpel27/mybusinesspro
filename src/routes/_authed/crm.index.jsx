import { useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { CalendarClock, CircleAlert, Handshake, Plus, Target, TrendingUp, Users } from "lucide-react";
import PageHeader from "@/components/neo/PageHeader";
import Section from "@/components/neo/Section";
import Stat from "@/components/neo/Stat";
import Badge from "@/components/neo/Badge";
import Loading from "@/components/neo/Loading";
import EmptyState from "@/components/neo/EmptyState";
import ActivityDialog from "@/components/crm/ActivityDialog";
import { useData } from "@/lib/DataContext";
import {
  ACTIVITY_STATUS_LABELS,
  ACTIVITY_STATUS_TONES,
  ACTIVITY_TYPES,
  activityStatus,
  crmSummary,
  dealsByStage,
  dealsClosingBetween,
  dueActivities,
  stageOf,
} from "@/lib/crm";
import { formatDate, formatEUR, formatNumber } from "@/lib/format";
import { todayIso } from "@/lib/accounting";

export const Route = createFileRoute("/_authed/crm/")({ component: CrmDashboard });

function CrmDashboard() {
  const { crmContacts, crmDeals, crmActivities, save, ready } = useData();
  const [dialogOpen, setDialogOpen] = useState(false);

  if (!ready) return <Loading />;

  const today = todayIso();
  const summary = crmSummary({ contacts: crmContacts, deals: crmDeals, activities: crmActivities, today });
  const stages = dealsByStage(crmDeals);
  const highest = Math.max(1, ...stages.map((stage) => stage.value));
  const soon = dealsClosingBetween(crmDeals, today, `${today.slice(0, 4)}-12-31`);
  const followUps = dueActivities(crmActivities, today, 14);
  const contactById = new Map(crmContacts.map((contact) => [contact.id, contact]));

  const complete = async (activity) => {
    await save("crmActivities", { ...activity, done: true, completedAt: new Date().toISOString() });
  };

  return (
    <div className="space-y-6 neo-rise">
      <PageHeader
        eyebrow="Customer relationship"
        title="CRM overview"
        description="Who you talk to, what is in the pipeline and which follow-ups need attention this week."
      >
        <Link to="/crm/contacts" className="neo-btn px-4 py-2.5 text-sm font-semibold">
          <Users className="h-4 w-4" /> Contacts
        </Link>
        <Link to="/crm/deals" className="neo-btn px-4 py-2.5 text-sm font-semibold">
          <Target className="h-4 w-4" /> Pipeline
        </Link>
        <button type="button" onClick={() => setDialogOpen(true)} className="neo-btn neo-btn-accent px-5 py-2.5 text-sm font-semibold">
          <Plus className="h-4 w-4" /> New follow-up
        </button>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Contacts" value={formatNumber(summary.contacts)} hint={`${summary.customers} customers`} icon={Users} tone="accent" />
        <Stat label="Open deals" value={formatNumber(summary.openDeals)} hint="In lead, qualified, proposal or negotiation" icon={Target} tone="warn" />
        <Stat label="Pipeline" value={formatEUR(summary.pipeline)} hint={`${formatEUR(summary.weighted)} weighted by stage`} icon={TrendingUp} tone="ok" />
        <Stat
          label="Follow-ups"
          value={formatNumber(summary.openActivities)}
          hint={summary.overdue ? `${summary.overdue} overdue` : "Nothing overdue"}
          icon={summary.overdue ? CircleAlert : CalendarClock}
          tone={summary.overdue ? "danger" : "neutral"}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <Section title="Pipeline by stage" description="Open opportunities, at the probability that belongs to their stage.">
          {stages.every((stage) => stage.deals.length === 0) ? (
            <EmptyState icon={Target} title="No open deals" description="Add a deal to start following an opportunity through the pipeline." />
          ) : (
            <div className="space-y-3">
              {stages.map((stage) => (
                <div key={stage.value}>
                  <div className="flex items-baseline justify-between gap-2 text-xs">
                    <span className="font-semibold text-[color:var(--neo-ink)]">
                      {stage.label}
                      <span className="ml-2 text-[11px] font-normal text-[color:var(--neo-ink-soft)]">
                        {stage.deals.length} deal{stage.deals.length === 1 ? "" : "s"}
                      </span>
                    </span>
                    <span className="tnum text-[color:var(--neo-ink-soft)]">{formatEUR(stage.value)}</span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full neo-inset-sm">
                    <div
                      className="h-full rounded-full bg-[color:var(--neo-accent)]"
                      style={{ width: `${Math.round((stage.value / highest) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
              <p className="pt-1 text-[11px] text-[color:var(--neo-ink-soft)]">
                Won/lost ratio <span className="font-semibold text-[color:var(--neo-ink)]">{formatNumber(summary.winRate, 0)}%</span> on closed
                deals.
              </p>
            </div>
          )}
        </Section>

        <Section title="Follow-ups due" description="Calls, emails, meetings and to-do's for the next two weeks.">
          {followUps.length === 0 ? (
            <EmptyState icon={CalendarClock} title="Nothing planned" description="Schedule a follow-up so a deal does not go quiet." />
          ) : (
            <ul className="space-y-2">
              {followUps.slice(0, 6).map((activity) => {
                const status = activityStatus(activity, today);
                return (
                  <li key={activity.id} className="flex items-start gap-3 rounded-2xl neo-inset-sm px-3 py-2.5">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-[color:var(--neo-ink)]">{activity.subject}</p>
                      <p className="mt-0.5 truncate text-[11px] text-[color:var(--neo-ink-soft)]">
                        {ACTIVITY_TYPES[activity.type]?.label || "Task"} · {contactById.get(activity.contactId)?.name || "No contact"} ·{" "}
                        {formatDate(activity.dueDate, "short")}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <Badge tone={ACTIVITY_STATUS_TONES[status]}>{ACTIVITY_STATUS_LABELS[status]}</Badge>
                      <button
                        type="button"
                        onClick={() => complete(activity)}
                        className="neo-btn px-2.5 py-1 text-[10px] font-semibold text-[color:var(--neo-ink-soft)]"
                      >
                        Done
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Section>
      </div>

      <Section
        title="Closing this year"
        description="Open deals with an expected close date before the end of the year."
        action={
          <Link to="/crm/deals" className="neo-btn px-3 py-1.5 text-[11px] font-semibold">
            Open pipeline
          </Link>
        }
      >
        {soon.length === 0 ? (
          <EmptyState icon={Handshake} title="Nothing closing soon" description="Deals without a close date do not show up here." />
        ) : (
          <div className="overflow-x-auto neo-scroll">
            <table className="w-full min-w-[620px] text-sm">
              <thead>
                <tr className="text-[10px] uppercase tracking-[0.12em] text-[color:var(--neo-ink-soft)]">
                  <th className="pb-2 text-left font-semibold">Deal</th>
                  <th className="pb-2 text-left font-semibold">Contact</th>
                  <th className="pb-2 text-left font-semibold">Stage</th>
                  <th className="pb-2 text-left font-semibold">Expected</th>
                  <th className="pb-2 text-right font-semibold">Value</th>
                </tr>
              </thead>
              <tbody>
                {soon.map((deal) => {
                  const stage = stageOf(deal.stage);
                  return (
                    <tr key={deal.id} className="border-t border-white/60">
                      <td className="py-2.5 text-[color:var(--neo-ink)]">{deal.title}</td>
                      <td className="py-2.5 text-[11px] text-[color:var(--neo-ink-soft)]">{deal.contactName || "—"}</td>
                      <td className="py-2.5">
                        <Badge tone={stage.tone}>{stage.label}</Badge>
                      </td>
                      <td className="py-2.5 text-[11px] text-[color:var(--neo-ink-soft)]">{formatDate(deal.expectedCloseDate)}</td>
                      <td className="py-2.5 text-right font-semibold tnum text-[color:var(--neo-ink)]">{formatEUR(deal.value)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Section>

      <ActivityDialog open={dialogOpen} onOpenChange={setDialogOpen} />
    </div>
  );
}