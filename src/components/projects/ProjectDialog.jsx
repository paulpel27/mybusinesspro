import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/neo/Inputs";
import { useData } from "@/lib/DataContext";
import { PROJECT_STATUSES } from "@/lib/projects";
import { fullName } from "@/lib/format";
import { todayIso } from "@/lib/accounting";

const EMPTY = {
  code: "",
  name: "",
  clientId: "",
  clientName: "",
  manager: "",
  status: "planning",
  startDate: "",
  endDate: "",
  budget: "0",
  hourlyRate: "0",
  description: "",
};

export default function ProjectDialog({ open, onOpenChange, record }) {
  const { crmContacts, employees, projects, save, logActivity } = useData();
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError("");
    if (record) {
      setForm({ ...EMPTY, ...record, budget: String(record.budget ?? 0), hourlyRate: String(record.hourlyRate ?? 0) });
      return;
    }
    const highest = projects.reduce((max, project) => {
      const match = String(project.code || "").match(/(\d+)$/);
      return match ? Math.max(max, Number(match[1])) : max;
    }, 0);
    setForm({
      ...EMPTY,
      code: `PRJ-${String(highest + 1).padStart(3, "0")}`,
      startDate: todayIso(),
      manager: employees[0] ? fullName(employees[0]) : "",
    });
  }, [open, record, projects, employees]);

  const set = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    if (!form.name.trim()) {
      setError("Give the project a name.");
      return;
    }
    const client = crmContacts.find((row) => row.id === form.clientId);
    setSaving(true);
    try {
      await save("projects", {
        ...(record || {}),
        ...form,
        name: form.name.trim(),
        clientName: client?.name || "Internal",
        budget: Number(form.budget) || 0,
        hourlyRate: Number(form.hourlyRate) || 0,
      });
      await logActivity(`${record ? "Updated" : "Started"} project ${form.name.trim()}`, "project");
      onOpenChange(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="neo-panel neo-scroll max-h-[92dvh] overflow-y-auto border-0 p-6 sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl">{record ? "Edit project" : "New project"}</DialogTitle>
          <DialogDescription className="text-xs text-[color:var(--neo-ink-soft)]">
            A project carries the client, the budget and the hourly rate used to price the logged hours.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Project code">
              <Input value={form.code} onChange={set("code")} />
            </Field>
            <Field label="Status">
              <Select value={form.status} onChange={set("status")}>
                {Object.entries(PROJECT_STATUSES).map(([value, meta]) => (
                  <option key={value} value={value}>
                    {meta.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Project name" className="sm:col-span-2">
              <Input value={form.name} onChange={set("name")} placeholder="Payroll implementation Northwind" required />
            </Field>
            <Field label="Client">
              <Select value={form.clientId} onChange={set("clientId")}>
                <option value="">Internal project</option>
                {crmContacts.map((contact) => (
                  <option key={contact.id} value={contact.id}>
                    {contact.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Project manager">
              <Select value={form.manager} onChange={set("manager")}>
                <option value="">Unassigned</option>
                {employees.map((employee) => (
                  <option key={employee.id} value={fullName(employee)}>
                    {fullName(employee)}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Start date">
              <Input type="date" value={form.startDate || ""} onChange={set("startDate")} />
            </Field>
            <Field label="End date">
              <Input type="date" value={form.endDate || ""} onChange={set("endDate")} />
            </Field>
            <Field label="Budget">
              <Input type="number" step="0.01" min="0" value={form.budget} onChange={set("budget")} />
            </Field>
            <Field label="Hourly rate" hint="Logged hours times this rate count as spent budget.">
              <Input type="number" step="0.01" min="0" value={form.hourlyRate} onChange={set("hourlyRate")} />
            </Field>
            <Field label="Description" className="sm:col-span-2">
              <Textarea value={form.description} onChange={set("description")} placeholder="Scope, deliverables, agreements" />
            </Field>
          </div>

          {error ? <p className="text-xs font-medium text-[color:var(--neo-danger)]">{error}</p> : null}

          <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:justify-end">
            <button type="button" onClick={() => onOpenChange(false)} className="neo-btn px-5 py-2.5 text-sm font-semibold">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="neo-btn neo-btn-accent px-6 py-2.5 text-sm font-semibold">
              {saving ? "Saving…" : record ? "Save project" : "Create project"}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}