import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { CalendarClock, Check, Plus, Undo2 } from "lucide-react";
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
  openActivities,
  overdueActivities,
} from "@/lib/crm";
import { formatDate, formatNumber } from "@/lib/format";
import { todayIso } from "@/lib/accounting";

const FILTERS = [
  { value: "open", label: "Open" },
  { value: "overdue", label: "Overdue" },
  { value: "done", label: "Done" },
  { value: "all", label: "All" },
];

export const Route = createFileRoute("/_authed/crm/activities")({ component: ActivitiesPage });

function ActivitiesPage() {
  const { crmActivities, crmContacts, crmDeals, save, removeRecord, logActivity, ready } = useData();
  const [filter, setFilter] = useState("open");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  if (!ready) return <Loading />;

  const today = todayIso();
  const rows = crmActivities
    .filter((activity) => {
      const status = activityStatus(activity, today);
      if (filter === "open") return status !== "done";
      if (filter === "overdue") return status === "overdue";
      if (filter === "done") return status === "done";
      return true;
    })
    .sort((a, b) => String(a.dueDate || "9999").localeCompare(String(b.dueDate || "9999")));

  const contactName = (id) => crmContacts.find((contact) => contact.id === id)?.name || "—";
  const dealTitle = (id) => crmDeals.find((deal) => deal.id === id)?.title || "—";

  const toggle = async (activity) => {
    await save("crmActivities", {
      ...activity,
      done: !activity.done,
      completedAt: activity.done ? null : new Date().toISOString(),
    });
  };

  const remove = async (activity) => {
    if (typeof window !== "undefined" && !window.confirm(`Delete “${activity.subject}”?`)) return;
    await removeRecord("crmActivities", activity.id);
    await logActivity(`Deleted CRM follow-up ${activity.subject}`, "crm");
  };

  return (
    <div className="space-y-6 neo-rise">
      <PageHeader
        eyebrow="Customer relationship"
        title="Follow-ups"
        description="Calls, emails, meetings, to-do's and notes per contact, with what is overdue at the top."
      >
        <button type="button" onClick={() => setDialogOpen(true)} className="neo-btn neo-btn-accent px-5 py-2.5 text-sm font-semibold">
          <Plus className="h-4 w-4" /> New follow-up
        </button>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Open" value={formatNumber(openActivities(crmActivities).length)} hint="Still to do" icon={CalendarClock} tone="accent" />
        <Stat
          label="Overdue"
          value={formatNumber(overdueActivities(crmActivities, today).length)}
          hint="Due date has passed"
          tone="danger"
        />
        <Stat label="Completed" value={formatNumber(crmActivities.filter((activity) => activity.done).length)} hint="All time" tone="ok" />
      </div>

      <Section
        title="Activity list"
        description="Select a follow-up to change it, or tick it off when it is done."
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
            icon={CalendarClock}
            title="Nothing here"
            description="Log a call, email or meeting so the next step with a contact is never forgotten."
            action={
              <button type="button" onClick={() => setDialogOpen(true)} className="neo-btn px-4 py-2 text-xs font-semibold">
                New follow-up
              </button>
            }
          />
        ) : (
          <ul className="space-y-2">
            {rows.map((activity) => {
              const status = activityStatus(activity, today);
              return (
                <li key={activity.id} className="flex flex-wrap items-start gap-3 rounded-2xl neo-inset-sm px-3 py-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={ACTIVITY_TYPES[activity.type]?.tone || "neutral"}>{ACTIVITY_TYPES[activity.type]?.label || "Task"}</Badge>
                      <p className="text-xs font-semibold text-[color:var(--neo-ink)]">{activity.subject}</p>
                      <Badge tone={ACTIVITY_STATUS_TONES[status]}>{ACTIVITY_STATUS_LABELS[status]}</Badge>
                    </div>
                    <p className="mt-1 text-[11px] text-[color:var(--neo-ink-soft)]">
                      {formatDate(activity.dueDate, "short")} · {contactName(activity.contactId)}
                      {activity.dealId ? ` · ${dealTitle(activity.dealId)}` : ""}
                      {activity.owner ? ` · ${activity.owner}` : ""}
                    </p>
                    {activity.notes ? (
                      <p className="mt-1.5 text-[11px] leading-relaxed text-[color:var(--neo-ink-soft)]">{activity.notes}</p>
                    ) : null}
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => toggle(activity)}
                      className="neo-btn px-2.5 py-1.5 text-[10px] font-semibold text-[color:var(--neo-ink-soft)]"
                    >
                      {activity.done ? <Undo2 className="h-3 w-3" /> : <Check className="h-3 w-3" />}
                      {activity.done ? "Reopen" : "Done"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditing(activity)}
                      className="neo-btn px-2.5 py-1.5 text-[10px] font-semibold text-[color:var(--neo-ink-soft)]"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => remove(activity)}
                      className="neo-btn px-2.5 py-1.5 text-[10px] font-semibold text-[color:var(--neo-danger)]"
                    >
                      Delete
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Section>

      <ActivityDialog open={dialogOpen} onOpenChange={setDialogOpen} />
      <ActivityDialog open={Boolean(editing)} onOpenChange={(value) => setEditing(value ? editing : null)} record={editing} />
    </div>
  );
}