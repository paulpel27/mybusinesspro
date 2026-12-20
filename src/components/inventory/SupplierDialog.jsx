import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/neo/Inputs";
import { useData } from "@/lib/DataContext";
import { ITEM_CATEGORIES } from "@/lib/inventory";

const EMPTY = {
  name: "",
  contactPerson: "",
  email: "",
  phone: "",
  city: "",
  country: "Netherlands",
  category: "Office supplies",
  leadTimeDays: "5",
  paymentTermDays: "30",
  notes: "",
  status: "active",
};

export default function SupplierDialog({ open, onOpenChange, record }) {
  const { save, logActivity } = useData();
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError("");
    setForm(record ? { ...EMPTY, ...record } : { ...EMPTY });
  }, [open, record]);

  const set = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    if (!form.name.trim()) {
      setError("A supplier name is required.");
      return;
    }
    setSaving(true);
    try {
      await save("suppliers", {
        ...(record || {}),
        ...form,
        name: form.name.trim(),
        leadTimeDays: Number(form.leadTimeDays) || 0,
        paymentTermDays: Number(form.paymentTermDays) || 0,
      });
      await logActivity(`${record ? "Updated" : "Added"} supplier ${form.name.trim()}`, "inventory");
      onOpenChange(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="neo-panel neo-scroll max-h-[92dvh] overflow-y-auto border-0 p-6 sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl">{record ? "Edit supplier" : "New supplier"}</DialogTitle>
          <DialogDescription className="text-xs text-[color:var(--neo-ink-soft)]">
            Who delivers your stock, how long they take and what payment term they use.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Supplier" className="sm:col-span-2">
              <Input value={form.name} onChange={set("name")} placeholder="Van Dijk Kantoorartikelen" required />
            </Field>
            <Field label="Contact person">
              <Input value={form.contactPerson} onChange={set("contactPerson")} />
            </Field>
            <Field label="Email">
              <Input type="email" value={form.email} onChange={set("email")} />
            </Field>
            <Field label="Phone">
              <Input value={form.phone} onChange={set("phone")} />
            </Field>
            <Field label="City">
              <Input value={form.city} onChange={set("city")} />
            </Field>
            <Field label="Category">
              <Select value={form.category} onChange={set("category")}>
                {ITEM_CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Country">
              <Input value={form.country} onChange={set("country")} />
            </Field>
            <Field label="Lead time (days)">
              <Input type="number" min="0" value={form.leadTimeDays} onChange={set("leadTimeDays")} />
            </Field>
            <Field label="Payment term (days)">
              <Input type="number" min="0" value={form.paymentTermDays} onChange={set("paymentTermDays")} />
            </Field>
            <Field label="Status">
              <Select value={form.status} onChange={set("status")}>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </Select>
            </Field>
            <Field label="Notes" className="sm:col-span-2">
              <Textarea value={form.notes} onChange={set("notes")} placeholder="Delivery days, minimum order, agreements" />
            </Field>
          </div>

          {error ? <p className="text-xs font-medium text-[color:var(--neo-danger)]">{error}</p> : null}

          <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:justify-end">
            <button type="button" onClick={() => onOpenChange(false)} className="neo-btn px-5 py-2.5 text-sm font-semibold">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="neo-btn neo-btn-accent px-6 py-2.5 text-sm font-semibold">
              {saving ? "Saving…" : record ? "Save supplier" : "Add supplier"}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}