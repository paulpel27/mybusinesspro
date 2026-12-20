import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/neo/Inputs";
import { useData } from "@/lib/DataContext";
import { MOVEMENT_TYPES, applyMovement, stockOf } from "@/lib/inventory";
import { formatNumber } from "@/lib/format";
import { todayIso } from "@/lib/accounting";

export default function MovementDialog({ open, onOpenChange, items }) {
  const { save, logActivity } = useData();
  const [form, setForm] = useState({ itemId: "", type: "receipt", quantity: "1", unitCost: "", reference: "", date: "", note: "" });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError("");
    const first = items.find((item) => item.active !== false) || items[0];
    setForm({
      itemId: first?.id || "",
      type: "receipt",
      quantity: "1",
      unitCost: first ? String(first.purchasePrice ?? "") : "",
      reference: "",
      date: todayIso(),
      note: "",
    });
  }, [open, items]);

  const set = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));
  const item = items.find((row) => row.id === form.itemId);

  const submit = async (event) => {
    event.preventDefault();
    const raw = Number(form.quantity);
    if (!item) {
      setError("Pick an article.");
      return;
    }
    if (!raw) {
      setError("Enter a quantity other than zero.");
      return;
    }
    const quantity = form.type === "adjustment" ? raw : Math.abs(raw);
    setSaving(true);
    try {
      const movement = {
        itemId: item.id,
        itemName: item.name,
        type: form.type,
        quantity,
        unitCost: Number(form.unitCost) || 0,
        reference: form.reference,
        date: form.date || todayIso(),
        note: form.note,
      };
      await save("inventoryMovements", movement);
      await save("inventoryItems", { ...item, stock: applyMovement(stockOf(item), movement) });
      await logActivity(`${MOVEMENT_TYPES[form.type].label} of ${formatNumber(Math.abs(quantity), 2)} ${item.unit} for ${item.name}`, "inventory");
      onOpenChange(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="neo-panel neo-scroll max-h-[92dvh] overflow-y-auto border-0 p-6 sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl">Record stock movement</DialogTitle>
          <DialogDescription className="text-xs text-[color:var(--neo-ink-soft)]">
            A receipt adds stock, an issue takes it out, and an adjustment writes off or corrects a level.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Article" className="sm:col-span-2">
              <Select value={form.itemId} onChange={set("itemId")}>
                {items.map((row) => (
                  <option key={row.id} value={row.id}>
                    {row.sku} · {row.name} ({formatNumber(stockOf(row), 2)} {row.unit})
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Movement">
              <Select value={form.type} onChange={set("type")}>
                {Object.entries(MOVEMENT_TYPES).map(([value, meta]) => (
                  <option key={value} value={value}>
                    {meta.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field
              label={`Quantity (${item?.unit || "unit"})`}
              hint={form.type === "adjustment" ? "Use a negative number to write stock off." : undefined}
            >
              <Input type="number" step="0.01" value={form.quantity} onChange={set("quantity")} required />
            </Field>
            <Field label="Date">
              <Input type="date" value={form.date} onChange={set("date")} />
            </Field>
            <Field label="Cost per unit">
              <Input type="number" step="0.01" min="0" value={form.unitCost} onChange={set("unitCost")} />
            </Field>
            <Field label="Reference" className="sm:col-span-2">
              <Input value={form.reference} onChange={set("reference")} placeholder="PO-2026-007, onboarding, stock count" />
            </Field>
            <Field label="Note" className="sm:col-span-2">
              <Textarea value={form.note} onChange={set("note")} />
            </Field>
          </div>

          {item ? (
            <p className="neo-inset-sm px-3 py-2 text-[11px] text-[color:var(--neo-ink-soft)]">
              Stock after this movement:{" "}
              <span className="font-semibold text-[color:var(--neo-ink)]">
                {formatNumber(
                  applyMovement(stockOf(item), {
                    type: form.type,
                    quantity: form.type === "adjustment" ? Number(form.quantity) || 0 : Math.abs(Number(form.quantity) || 0),
                  }),
                  2
                )}{" "}
                {item.unit}
              </span>
            </p>
          ) : null}

          {error ? <p className="text-xs font-medium text-[color:var(--neo-danger)]">{error}</p> : null}

          <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:justify-end">
            <button type="button" onClick={() => onOpenChange(false)} className="neo-btn px-5 py-2.5 text-sm font-semibold">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="neo-btn neo-btn-accent px-6 py-2.5 text-sm font-semibold">
              {saving ? "Saving…" : "Record movement"}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}