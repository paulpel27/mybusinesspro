import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/neo/Inputs";
import { useData } from "@/lib/DataContext";
import { DEAL_SOURCES, DEAL_STAGES, stageOf } from "@/lib/crm";
import { fullName, formatEUR } from "@/lib/format";
import { todayIso } from "@/lib/accounting";

const EMPTY = {
  title: "",
  contactId: "",
  contactName: "",
  value: "",
  stage: "lead",
  probability: "10",
  expectedCloseDate: "",
  owner: "",
  source: "Network",
  lostReason: "",
  notes: "",
};

export default function DealDialog({ open, onOpenChange, record, defaultContactId }) {
  const { crmContacts, employees, save, logActivity } = useData();
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError("");
    if (record) {
      setForm({ ...EMPTY, ...record, value: String(record.value ?? ""), probability: String(record.probability ?? "") });
      return;
    }
    const contact = crmContacts.find((row) => row.id === defaultContactId) || null;
    setForm({
      ...EMPTY,
      contactId: contact?.id || crmContacts[0]?.id || "",
      owner: employees[0] ? fullName(employees[0]) : "",
    });
  }, [open, record, crmContacts, employees, defaultContactId]);

  const set = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const changeStage = (event) => {
    const stage = event.target.value;
    setForm((prev) => ({ ...prev, stage, probability: String(stageOf(stage).probability) }));
  };

  const submit = async (event) => {
    event.preventDefault();
    const value = Number(form.value);
    if (!form.title.trim()) {
      setError("Give the deal a title.");
      return;
    }
    if (!form.contactId) {
      setError("Pick the contact this deal belongs to.");
      return;
    }
    if (!(value >= 0)) {
      setError("Enter the deal value.");
      return;
    }
    const contact = crmContacts.find((row) => row.id === form.contactId);
    setSaving(true);
    try {
      await save("crmDeals", {
        ...(record || {}),
        ...form,
        title: form.title.trim(),
        contactName: contact?.name || "",
        value,
        probability: Number(form.probability) || 0,
        wonDate: form.stage === "won" ? record?.wonDate || todayIso() : null,
      });
      await logActivity(`${record ? "Updated" : "Created"} deal ${form.title.trim()} (${formatEUR(value)})`, "crm");
      onOpenChange(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="neo-panel neo-scroll max-h-[92dvh] overflow-y-auto border-0 p-6 sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl">{record ? "Edit deal" : "New deal"}</DialogTitle>
          <DialogDescription className="text-xs text-[color:var(--neo-ink-soft)]">
            Every opportunity moves through the pipeline; the stage sets the probability used in the forecast.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Deal title" className="sm:col-span-2">
              <Input value={form.title} onChange={set("title")} placeholder="Payroll outsourcing 2027" required />
            </Field>
            <Field label="Contact">
              <Select value={form.contactId} onChange={set("contactId")}>
                <option value="">Select a contact</option>
                {crmContacts.map((contact) => (
                  <option key={contact.id} value={contact.id}>
                    {contact.name}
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
            <Field label="Value (excl. VAT)">
              <Input type="number" step="0.01" min="0" value={form.value} onChange={set("value")} required />
            </Field>
            <Field label="Expected close date">
              <Input type="date" value={form.expectedCloseDate || ""} onChange={set("expectedCloseDate")} />
            </Field>
            <Field label="Stage">
              <Select value={form.stage} onChange={changeStage}>
                {DEAL_STAGES.map((stage) => (
                  <option key={stage.value} value={stage.value}>
                    {stage.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Probability (%)" hint="Filled in from the stage, adjustable per deal.">
              <Input type="number" min="0" max="100" value={form.probability} onChange={set("probability")} />
            </Field>
            <Field label="Source">
              <Select value={form.source} onChange={set("source")}>
                {DEAL_SOURCES.map((source) => (
                  <option key={source} value={source}>
                    {source}
                  </option>
                ))}
              </Select>
            </Field>
            {form.stage === "lost" ? (
              <Field label="Reason lost">
                <Input value={form.lostReason || ""} onChange={set("lostReason")} placeholder="Chose another provider" />
              </Field>
            ) : null}
            <Field label="Notes" className="sm:col-span-2">
              <Textarea value={form.notes} onChange={set("notes")} placeholder="Next step, price agreement, decision maker" />
            </Field>
          </div>

          {error ? <p className="text-xs font-medium text-[color:var(--neo-danger)]">{error}</p> : null}

          <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:justify-end">
            <button type="button" onClick={() => onOpenChange(false)} className="neo-btn px-5 py-2.5 text-sm font-semibold">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="neo-btn neo-btn-accent px-6 py-2.5 text-sm font-semibold">
              {saving ? "Saving…" : record ? "Save deal" : "Add deal"}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}