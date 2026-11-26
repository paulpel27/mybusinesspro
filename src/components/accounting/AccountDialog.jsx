import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, Input, Select } from "@/components/neo/Inputs";
import { useData } from "@/lib/DataContext";
import { ACCOUNT_TYPES, VAT_CODES, nextAccountCode } from "@/lib/accounting";

export default function AccountDialog({ open, onOpenChange, record, accounts }) {
  const { save } = useData();
  const [form, setForm] = useState({ code: "", name: "", type: "expense", vatCode: "N", active: true });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError("");
    if (record) {
      setForm({
        code: record.code,
        name: record.name,
        type: record.type,
        vatCode: record.vatCode || "N",
        active: record.active !== false,
      });
      return;
    }
    setForm({ code: nextAccountCode(accounts), name: "", type: "expense", vatCode: "N", active: true });
  }, [open, record, accounts]);

  const set = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    const code = form.code.trim();
    if (!/^\d{3,5}$/.test(code)) {
      setError("Use a numeric account code of 3 to 5 digits.");
      return;
    }
    if (!form.name.trim()) {
      setError("Give the account a name.");
      return;
    }
    const clash = accounts.find((account) => account.code === code && account.id !== record?.id);
    if (clash) {
      setError(`Account ${code} already exists.`);
      return;
    }
    setSaving(true);
    try {
      await save("ledgerAccounts", { ...(record || {}), ...form, code, name: form.name.trim(), active: form.active });
      onOpenChange(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="neo-panel border-0 p-6 sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl">{record ? "Edit account" : "New ledger account"}</DialogTitle>
          <DialogDescription className="text-xs text-[color:var(--neo-ink-soft)]">
            Every account has a type that decides its side in the balance sheet or profit & loss.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Account code">
              <Input value={form.code} onChange={set("code")} placeholder="4600" inputMode="numeric" required />
            </Field>
            <Field label="Type">
              <Select value={form.type} onChange={set("type")}>
                {Object.entries(ACCOUNT_TYPES).map(([value, meta]) => (
                  <option key={value} value={value}>
                    {meta.label}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          <Field label="Account name">
            <Input value={form.name} onChange={set("name")} placeholder="Office & software" required />
          </Field>
          <Field label="Default VAT code" hint="Pre-filled when the account is used in an entry or invoice">
            <Select value={form.vatCode} onChange={set("vatCode")}>
              {Object.entries(VAT_CODES).map(([value, meta]) => (
                <option key={value} value={value}>
                  {meta.label}
                </option>
              ))}
            </Select>
          </Field>
          <label className="flex items-center gap-2 text-xs font-medium text-[color:var(--neo-ink)]">
            <input
              type="checkbox"
              className="h-4 w-4 accent-[color:var(--neo-accent)]"
              checked={form.active}
              onChange={(event) => setForm((prev) => ({ ...prev, active: event.target.checked }))}
            />
            Account is active
          </label>
          {error ? <p className="text-xs font-medium text-[color:var(--neo-danger)]">{error}</p> : null}

          <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:justify-end">
            <button type="button" onClick={() => onOpenChange(false)} className="neo-btn px-5 py-2.5 text-sm font-semibold">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="neo-btn neo-btn-accent px-6 py-2.5 text-sm font-semibold">
              {saving ? "Saving…" : record ? "Save account" : "Add account"}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}