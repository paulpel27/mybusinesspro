import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/neo/Inputs";
import { useData } from "@/lib/DataContext";
import { CONTACT_TYPES } from "@/lib/crm";
import { fullName } from "@/lib/format";

const EMPTY = {
  name: "",
  contactPerson: "",
  type: "prospect",
  email: "",
  phone: "",
  street: "",
  postalCode: "",
  city: "",
  country: "Netherlands",
  website: "",
  owner: "",
  status: "active",
  notes: "",
};

export default function ContactDialog({ open, onOpenChange, record }) {
  const { employees, save, logActivity } = useData();
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError("");
    setForm(record ? { ...EMPTY, ...record } : { ...EMPTY, owner: employees[0] ? fullName(employees[0]) : "" });
  }, [open, record, employees]);

  const set = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    if (!form.name.trim()) {
      setError("A company or contact name is required.");
      return;
    }
    setSaving(true);
    try {
      await save("crmContacts", { ...(record || {}), ...form, name: form.name.trim() });
      await logActivity(`${record ? "Updated" : "Added"} CRM contact ${form.name.trim()}`, "crm");
      onOpenChange(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="neo-panel neo-scroll max-h-[92dvh] overflow-y-auto border-0 p-6 sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl">{record ? "Edit contact" : "New contact"}</DialogTitle>
          <DialogDescription className="text-xs text-[color:var(--neo-ink-soft)]">
            Customers, prospects and partners, with the person you speak to and who owns the relationship.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Company or contact name">
              <Input value={form.name} onChange={set("name")} placeholder="Kade Holding B.V." required />
            </Field>
            <Field label="Contact person">
              <Input value={form.contactPerson} onChange={set("contactPerson")} placeholder="Mark Kade" />
            </Field>
            <Field label="Type">
              <Select value={form.type} onChange={set("type")}>
                {Object.entries(CONTACT_TYPES).map(([value, meta]) => (
                  <option key={value} value={value}>
                    {meta.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Relationship owner">
              <Select value={form.owner} onChange={set("owner")}>
                <option value="">Unassigned</option>
                {employees.map((employee) => (
                  <option key={employee.id} value={fullName(employee)}>
                    {fullName(employee)}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Email">
              <Input type="email" value={form.email} onChange={set("email")} placeholder="name@company.nl" />
            </Field>
            <Field label="Phone">
              <Input value={form.phone} onChange={set("phone")} placeholder="+31 20 555 12 40" />
            </Field>
            <Field label="Street">
              <Input value={form.street} onChange={set("street")} />
            </Field>
            <Field label="Postal code">
              <Input value={form.postalCode} onChange={set("postalCode")} />
            </Field>
            <Field label="City">
              <Input value={form.city} onChange={set("city")} />
            </Field>
            <Field label="Country">
              <Input value={form.country} onChange={set("country")} />
            </Field>
            <Field label="Website">
              <Input value={form.website} onChange={set("website")} placeholder="company.nl" />
            </Field>
            <Field label="Status">
              <Select value={form.status} onChange={set("status")}>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </Select>
            </Field>
            <Field label="Notes" className="sm:col-span-2">
              <Textarea value={form.notes} onChange={set("notes")} placeholder="Agreements, preferences, history" />
            </Field>
          </div>

          {error ? <p className="text-xs font-medium text-[color:var(--neo-danger)]">{error}</p> : null}

          <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:justify-end">
            <button type="button" onClick={() => onOpenChange(false)} className="neo-btn px-5 py-2.5 text-sm font-semibold">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="neo-btn neo-btn-accent px-6 py-2.5 text-sm font-semibold">
              {saving ? "Saving…" : record ? "Save contact" : "Add contact"}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}