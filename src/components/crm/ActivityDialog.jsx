import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/neo/Inputs";
import { useData } from "@/lib/DataContext";
import { ACTIVITY_TYPES } from "@/lib/crm";
import { fullName } from "@/lib/format";
import { todayIso } from "@/lib/accounting";

const EMPTY = {
  type: "call",
  subject: "",
  contactId: "",
  dealId: "",
  dueDate: "",
  owner: "",
  notes: "",
  done: false,
};

export default function ActivityDialog({ open, onOpenChange, record, defaultContactId, defaultDealId }) {
  const { crmContacts, crmDeals, employees, save, logActivity } = useData();
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError("");
    if (record) {
      setForm({ ...EMPTY, ...record });
      return;
    }
    const deal = crmDeals.find((row) => row.id === defaultDealId) || null;
    setForm({
      ...EMPTY,
      contactId: defaultContactId || deal?.contactId || crmContacts[0]?.id || "",
      dealId: defaultDealId || "",
      dueDate: todayIso(),
      owner: employees[0] ? fullName(employees[0]) : "",
    });
  }, [open, record, crmContacts, crmDeals, employees, defaultContactId, defaultDealId]);

  const set = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    if (!form.subject.trim()) {
      setError("Describe the follow-up in one line.");
      return;
    }
    setSaving(true);
    try {
      const contact = crmContacts.find((row) => row.id === form.contactId);
      await save("crmActivities", {
        ...(record || {}),
        ...form,
        subject: form.subject.trim(),
        contactName: contact?.name || "",
      });
      await logActivity(`Logged ${ACTIVITY_TYPES[form.type]?.label || "activity"} for ${contact?.name || "CRM"}`, "crm");
      onOpenChange(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="neo-panel neo-scroll max-h-[92dvh] overflow-y-auto border-0 p-6 sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl">{record ? "Edit follow-up" : "New follow-up"}</DialogTitle>
          <DialogDescription className="text-xs text-[color:var(--neo-ink-soft)]">
            Calls, emails, meetings, to-do's and notes, tied to a contact or a deal.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Type">
              <Select value={form.type} onChange={set("type")}>
                {Object.entries(ACTIVITY_TYPES).map(([value, meta]) => (
                  <option key={value} value={value}>
                    {meta.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Due date">
              <Input type="date" value={form.dueDate || ""} onChange={set("dueDate")} />
            </Field>
            <Field label="Subject" className="sm:col-span-2">
              <Input value={form.subject} onChange={set("subject")} placeholder="Call about the renewal" required />
            </Field>
            <Field label="Contact">
              <Select value={form.contactId} onChange={set("contactId")}>
                <option value="">No contact</option>
                {crmContacts.map((contact) => (
                  <option key={contact.id} value={contact.id}>
                    {contact.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Deal">
              <Select value={form.dealId} onChange={set("dealId")}>
                <option value="">No deal</option>
                {crmDeals.map((deal) => (
                  <option key={deal.id} value={deal.id}>
                    {deal.title}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Owner">
              <Select value={form.owner} onChange={set("owner")}>
                <option value="">Unassigned</option>
                {employees.map((employee) => (
                  <option key={employee.id} value={fullName(employee)}>
                    {fullName(employee)}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Done">
              <Select value={form.done ? "yes" : "no"} onChange={(event) => setForm((prev) => ({ ...prev, done: event.target.value === "yes" }))}>
                <option value="no">Open</option>
                <option value="yes">Done</option>
              </Select>
            </Field>
            <Field label="Notes" className="sm:col-span-2">
              <Textarea value={form.notes} onChange={set("notes")} placeholder="What was agreed, what happens next" />
            </Field>
          </div>

          {error ? <p className="text-xs font-medium text-[color:var(--neo-danger)]">{error}</p> : null}

          <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:justify-end">
            <button type="button" onClick={() => onOpenChange(false)} className="neo-btn px-5 py-2.5 text-sm font-semibold">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="neo-btn neo-btn-accent px-6 py-2.5 text-sm font-semibold">
              {saving ? "Saving…" : record ? "Save follow-up" : "Add follow-up"}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}