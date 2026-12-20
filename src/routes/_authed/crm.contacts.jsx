import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Plus, Search, Target, Users } from "lucide-react";
import PageHeader from "@/components/neo/PageHeader";
import Section from "@/components/neo/Section";
import Badge from "@/components/neo/Badge";
import Loading from "@/components/neo/Loading";
import EmptyState from "@/components/neo/EmptyState";
import ContactDialog from "@/components/crm/ContactDialog";
import DealDialog from "@/components/crm/DealDialog";
import { useData } from "@/lib/DataContext";
import { CONTACT_TYPES, contactType, isOpenDeal } from "@/lib/crm";
import { formatEUR } from "@/lib/format";

export const Route = createFileRoute("/_authed/crm/contacts")({ component: ContactsPage });

function ContactsPage() {
  const { crmContacts, crmDeals, removeRecord, logActivity, ready } = useData();
  const [query, setQuery] = useState("");
  const [type, setType] = useState("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [dealFor, setDealFor] = useState(null);

  const dealsByContact = useMemo(() => {
    const map = new Map();
    crmDeals.forEach((deal) => {
      const current = map.get(deal.contactId) || { open: 0, value: 0 };
      if (isOpenDeal(deal)) {
        current.open += 1;
        current.value += Number(deal.value) || 0;
      }
      map.set(deal.contactId, current);
    });
    return map;
  }, [crmDeals]);

  if (!ready) return <Loading />;

  const rows = crmContacts.filter((contact) => {
    if (type !== "all" && contact.type !== type) return false;
    const needle = query.trim().toLowerCase();
    if (!needle) return true;
    return [contact.name, contact.contactPerson, contact.email, contact.city, contact.owner]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(needle));
  });

  const remove = async (contact) => {
    if (typeof window !== "undefined" && !window.confirm(`Delete ${contact.name}? Its deals and follow-ups stay in the history.`)) return;
    await removeRecord("crmContacts", contact.id);
    await logActivity(`Deleted CRM contact ${contact.name}`, "crm");
  };

  return (
    <div className="space-y-6 neo-rise">
      <PageHeader
        eyebrow="Customer relationship"
        title="Contacts"
        description="Every customer, prospect and partner with the person you speak to and who owns the relationship."
      >
        <button type="button" onClick={() => setDialogOpen(true)} className="neo-btn neo-btn-accent px-5 py-2.5 text-sm font-semibold">
          <Plus className="h-4 w-4" /> New contact
        </button>
      </PageHeader>

      <Section
        title="Contact list"
        description="Search on name, person, email, city or owner."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[color:var(--neo-ink-soft)]" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search contacts"
                className="neo-input w-full pl-9 sm:w-56"
              />
            </div>
            <select value={type} onChange={(event) => setType(event.target.value)} className="neo-input w-auto cursor-pointer">
              <option value="all">All types</option>
              {Object.entries(CONTACT_TYPES).map(([value, meta]) => (
                <option key={value} value={value}>
                  {meta.label}
                </option>
              ))}
            </select>
          </div>
        }
      >
        {rows.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No contacts found"
            description="Add a customer or prospect, or clear the search to see everyone."
            action={
              <button type="button" onClick={() => setDialogOpen(true)} className="neo-btn px-4 py-2 text-xs font-semibold">
                New contact
              </button>
            }
          />
        ) : (
          <div className="overflow-x-auto neo-scroll">
            <table className="w-full min-w-[860px] text-sm">
              <thead>
                <tr className="text-[10px] uppercase tracking-[0.12em] text-[color:var(--neo-ink-soft)]">
                  <th className="pb-2 text-left font-semibold">Contact</th>
                  <th className="pb-2 text-left font-semibold">Type</th>
                  <th className="pb-2 text-left font-semibold">Person</th>
                  <th className="pb-2 text-left font-semibold">Email</th>
                  <th className="pb-2 text-left font-semibold">Owner</th>
                  <th className="pb-2 text-right font-semibold">Open deals</th>
                  <th className="pb-2 text-right font-semibold" />
                </tr>
              </thead>
              <tbody>
                {rows.map((contact) => {
                  const meta = contactType(contact);
                  const stats = dealsByContact.get(contact.id) || { open: 0, value: 0 };
                  return (
                    <tr key={contact.id} className="border-t border-white/60">
                      <td className="py-2.5">
                        <span className="block font-semibold text-[color:var(--neo-ink)]">{contact.name}</span>
                        <span className="block text-[10px] text-[color:var(--neo-ink-soft)]">
                          {[contact.city, contact.country].filter(Boolean).join(", ") || "No address"}
                        </span>
                      </td>
                      <td className="py-2.5">
                        <Badge tone={meta.tone}>{meta.label}</Badge>
                      </td>
                      <td className="py-2.5 text-[11px] text-[color:var(--neo-ink-soft)]">{contact.contactPerson || "—"}</td>
                      <td className="py-2.5 text-[11px] text-[color:var(--neo-ink-soft)]">{contact.email || "—"}</td>
                      <td className="py-2.5 text-[11px] text-[color:var(--neo-ink-soft)]">{contact.owner || "Unassigned"}</td>
                      <td className="py-2.5 text-right tnum text-[color:var(--neo-ink)]">
                        {stats.open ? `${stats.open} · ${formatEUR(stats.value)}` : "—"}
                      </td>
                      <td className="py-2.5">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setDealFor(contact)}
                            className="neo-btn px-2.5 py-1 text-[10px] font-semibold text-[color:var(--neo-ink-soft)]"
                          >
                            <Target className="h-3 w-3" /> Deal
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditing(contact)}
                            className="neo-btn px-2.5 py-1 text-[10px] font-semibold text-[color:var(--neo-ink-soft)]"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => remove(contact)}
                            className="neo-btn px-2.5 py-1 text-[10px] font-semibold text-[color:var(--neo-danger)]"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Section>

      <ContactDialog open={dialogOpen} onOpenChange={setDialogOpen} />
      <ContactDialog open={Boolean(editing)} onOpenChange={(value) => setEditing(value ? editing : null)} record={editing} />
      <DealDialog
        open={Boolean(dealFor)}
        onOpenChange={(value) => setDealFor(value ? dealFor : null)}
        defaultContactId={dealFor?.id}
      />
    </div>
  );
}