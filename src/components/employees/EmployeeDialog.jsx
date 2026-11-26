import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, Input, Select } from "@/components/neo/Inputs";
import { useData } from "@/lib/DataContext";

const BLANK = {
  firstName: "",
  lastName: "",
  functionTitle: "",
  department: "Engineering",
  email: "",
  phone: "",
  birthDate: "",
  street: "",
  postalCode: "",
  city: "",
  bsn: "",
  iban: "",
  taxTable: "wit",
  contractType: "permanent",
  contractStart: "",
  contractEnd: "",
  hoursPerWeek: 40,
  grossMonthly: 0,
  status: "active",
  cao: "",
  costCenter: "",
  manager: "",
};

export default function EmployeeDialog({ open, onOpenChange, employee }) {
  const { save, logActivity } = useData();
  const [form, setForm] = useState(BLANK);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm(employee ? { ...BLANK, ...employee } : { ...BLANK, contractStart: new Date().toISOString().slice(0, 10) });
  }, [open, employee]);

  const set = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    if (!form.firstName.trim() || !form.lastName.trim()) return;
    setSaving(true);
    try {
      const saved = await save("employees", {
        ...form,
        hoursPerWeek: Number(form.hoursPerWeek) || 0,
        grossMonthly: Number(form.grossMonthly) || 0,
      });
      await logActivity(
        employee ? `${saved.firstName} ${saved.lastName} updated` : `${saved.firstName} ${saved.lastName} added to the payroll`,
        "employee"
      );
      onOpenChange(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="neo-panel neo-scroll max-h-[90dvh] overflow-y-auto border-0 p-6 sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl">{employee ? "Edit employee" : "New employee"}</DialogTitle>
          <DialogDescription className="text-xs text-[color:var(--neo-ink-soft)]">
            Personal details, contract and salary used for payroll runs.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="First name">
              <Input value={form.firstName} onChange={set("firstName")} required placeholder="Sanne" />
            </Field>
            <Field label="Last name">
              <Input value={form.lastName} onChange={set("lastName")} required placeholder="de Vries" />
            </Field>
            <Field label="Job title">
              <Input value={form.functionTitle} onChange={set("functionTitle")} placeholder="HR Manager" />
            </Field>
            <Field label="Department">
              <Input value={form.department} onChange={set("department")} placeholder="People" />
            </Field>
            <Field label="Email">
              <Input type="email" value={form.email} onChange={set("email")} placeholder="name@company.nl" />
            </Field>
            <Field label="Phone">
              <Input value={form.phone} onChange={set("phone")} placeholder="+31 6 12 34 56 78" />
            </Field>
            <Field label="Date of birth">
              <Input type="date" value={form.birthDate} onChange={set("birthDate")} />
            </Field>
            <Field label="Citizen service number (BSN)">
              <Input value={form.bsn} onChange={set("bsn")} inputMode="numeric" placeholder="123456789" />
            </Field>
          </div>

          <div className="neo-divider" />

          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Street" className="sm:col-span-2">
              <Input value={form.street} onChange={set("street")} placeholder="Keizersgracht 241" />
            </Field>
            <Field label="Postal code">
              <Input value={form.postalCode} onChange={set("postalCode")} placeholder="1016 EA" />
            </Field>
            <Field label="City">
              <Input value={form.city} onChange={set("city")} placeholder="Amsterdam" />
            </Field>
            <Field label="IBAN" className="sm:col-span-2">
              <Input value={form.iban} onChange={set("iban")} placeholder="NL02ABNA0123456789" />
            </Field>
          </div>

          <div className="neo-divider" />

          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Contract type">
              <Select value={form.contractType} onChange={set("contractType")}>
                <option value="permanent">Permanent</option>
                <option value="temporary">Temporary</option>
                <option value="flexible">Flexible</option>
              </Select>
            </Field>
            <Field label="Contract start">
              <Input type="date" value={form.contractStart} onChange={set("contractStart")} />
            </Field>
            <Field label="Contract end">
              <Input type="date" value={form.contractEnd} onChange={set("contractEnd")} />
            </Field>
            <Field label="Hours per week">
              <Input type="number" min="0" max="60" step="0.5" value={form.hoursPerWeek} onChange={set("hoursPerWeek")} />
            </Field>
            <Field label="Gross monthly salary">
              <Input type="number" min="0" step="50" value={form.grossMonthly} onChange={set("grossMonthly")} />
            </Field>
            <Field label="Tax table">
              <Select value={form.taxTable} onChange={set("taxTable")}>
                <option value="wit">White table (wit)</option>
                <option value="groen">Green table (groen)</option>
                <option value="bijzonder">Special rate (bijzonder)</option>
              </Select>
            </Field>
            <Field label="Collective agreement">
              <Input value={form.cao} onChange={set("cao")} placeholder="CAO Metalektro" />
            </Field>
            <Field label="Cost center">
              <Input value={form.costCenter} onChange={set("costCenter")} placeholder="CC-200" />
            </Field>
            <Field label="Reports to">
              <Input value={form.manager} onChange={set("manager")} placeholder="Sanne de Vries" />
            </Field>
          </div>

          <div className="flex flex-col gap-2 pt-2 sm:flex-row sm:justify-end">
            <button type="button" onClick={() => onOpenChange(false)} className="neo-btn px-5 py-2.5 text-sm font-semibold">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="neo-btn neo-btn-accent px-6 py-2.5 text-sm font-semibold">
              {saving ? "Saving…" : employee ? "Save changes" : "Add employee"}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}