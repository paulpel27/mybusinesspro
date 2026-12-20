import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/neo/Inputs";
import { useData } from "@/lib/DataContext";
import { INVENTORY_UNITS, ITEM_CATEGORIES } from "@/lib/inventory";

const EMPTY = {
  sku: "",
  name: "",
  category: "Office supplies",
  unit: "piece",
  stock: "0",
  reorderLevel: "0",
  reorderQuantity: "0",
  purchasePrice: "0",
  salesPrice: "0",
  supplierId: "",
  location: "",
  notes: "",
  active: true,
};

export default function ItemDialog({ open, onOpenChange, record }) {
  const { suppliers, inventoryItems, save, logActivity } = useData();
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError("");
    if (record) {
      setForm({
        ...EMPTY,
        ...record,
        stock: String(record.stock ?? 0),
        reorderLevel: String(record.reorderLevel ?? 0),
        reorderQuantity: String(record.reorderQuantity ?? 0),
        purchasePrice: String(record.purchasePrice ?? 0),
        salesPrice: String(record.salesPrice ?? 0),
      });
      return;
    }
    const highest = inventoryItems.reduce((max, item) => {
      const match = String(item.sku || "").match(/(\d+)$/);
      return match ? Math.max(max, Number(match[1])) : max;
    }, 0);
    setForm({ ...EMPTY, sku: `ART-${String(highest + 1).padStart(4, "0")}`, supplierId: suppliers[0]?.id || "" });
  }, [open, record, inventoryItems, suppliers]);

  const set = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    if (!form.sku.trim() || !form.name.trim()) {
      setError("An article code and a name are required.");
      return;
    }
    const clash = inventoryItems.find(
      (item) => item.sku.toLowerCase() === form.sku.trim().toLowerCase() && item.id !== record?.id
    );
    if (clash) {
      setError(`Article code ${form.sku} already exists.`);
      return;
    }
    setSaving(true);
    try {
      await save("inventoryItems", {
        ...(record || {}),
        ...form,
        sku: form.sku.trim(),
        name: form.name.trim(),
        stock: Number(form.stock) || 0,
        reorderLevel: Number(form.reorderLevel) || 0,
        reorderQuantity: Number(form.reorderQuantity) || 0,
        purchasePrice: Number(form.purchasePrice) || 0,
        salesPrice: Number(form.salesPrice) || 0,
      });
      await logActivity(`${record ? "Updated" : "Added"} article ${form.sku.trim()}`, "inventory");
      onOpenChange(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="neo-panel neo-scroll max-h-[92dvh] overflow-y-auto border-0 p-6 sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl">{record ? "Edit article" : "New article"}</DialogTitle>
          <DialogDescription className="text-xs text-[color:var(--neo-ink-soft)]">
            Stock changes are recorded as movements; edit the level here only to correct an opening balance.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Article code">
              <Input value={form.sku} onChange={set("sku")} required />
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
            <Field label="Name" className="sm:col-span-2">
              <Input value={form.name} onChange={set("name")} placeholder="Toner cartridge HP 26A" required />
            </Field>
            <Field label="Stock on hand">
              <Input type="number" step="0.01" value={form.stock} onChange={set("stock")} />
            </Field>
            <Field label="Unit">
              <Select value={form.unit} onChange={set("unit")}>
                {Object.entries(INVENTORY_UNITS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Minimum stock level" hint="Stock at or below this level is flagged as low on the dashboard.">
              <Input type="number" step="0.01" min="0" value={form.reorderLevel} onChange={set("reorderLevel")} />
            </Field>
            <Field label="Reorder quantity">
              <Input type="number" step="0.01" min="0" value={form.reorderQuantity} onChange={set("reorderQuantity")} />
            </Field>
            <Field label="Purchase price">
              <Input type="number" step="0.01" min="0" value={form.purchasePrice} onChange={set("purchasePrice")} />
            </Field>
            <Field label="Sales price">
              <Input type="number" step="0.01" min="0" value={form.salesPrice} onChange={set("salesPrice")} />
            </Field>
            <Field label="Supplier">
              <Select value={form.supplierId} onChange={set("supplierId")}>
                <option value="">No supplier</option>
                {suppliers.map((supplier) => (
                  <option key={supplier.id} value={supplier.id}>
                    {supplier.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Location">
              <Input value={form.location} onChange={set("location")} placeholder="Storage A1" />
            </Field>
            <Field label="Status">
              <Select
                value={form.active ? "yes" : "no"}
                onChange={(event) => setForm((prev) => ({ ...prev, active: event.target.value === "yes" }))}
              >
                <option value="yes">Active</option>
                <option value="no">Inactive</option>
              </Select>
            </Field>
            <Field label="Notes" className="sm:col-span-2">
              <Textarea value={form.notes} onChange={set("notes")} />
            </Field>
          </div>

          {error ? <p className="text-xs font-medium text-[color:var(--neo-danger)]">{error}</p> : null}

          <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:justify-end">
            <button type="button" onClick={() => onOpenChange(false)} className="neo-btn px-5 py-2.5 text-sm font-semibold">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="neo-btn neo-btn-accent px-6 py-2.5 text-sm font-semibold">
              {saving ? "Saving…" : record ? "Save article" : "Add article"}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}