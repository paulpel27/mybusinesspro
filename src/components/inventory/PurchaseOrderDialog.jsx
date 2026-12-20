import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/neo/Inputs";
import { useData } from "@/lib/DataContext";
import { PO_STATUSES, poNet, poTotal, poVat } from "@/lib/inventory";
import { formatEUR } from "@/lib/format";
import { todayIso } from "@/lib/accounting";

const blankLine = (item) => ({
  itemId: item?.id || "",
  name: item?.name || "",
  quantity: "1",
  unitPrice: String(item?.purchasePrice ?? ""),
  received: 0,
});

export default function PurchaseOrderDialog({ open, onOpenChange, record }) {
  const { suppliers, inventoryItems, purchaseOrders, save, logActivity } = useData();
  const [form, setForm] = useState({ number: "", supplierId: "", orderDate: "", expectedDate: "", status: "draft", vatRate: "21", notes: "" });
  const [lines, setLines] = useState([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError("");
    if (record) {
      setForm({
        number: record.number || "",
        supplierId: record.supplierId || "",
        orderDate: record.orderDate || "",
        expectedDate: record.expectedDate || "",
        status: record.status || "draft",
        vatRate: String(record.vatRate ?? 21),
        notes: record.notes || "",
      });
      setLines(
        (record.lines || []).map((line) => ({
          itemId: line.itemId || "",
          name: line.name || "",
          quantity: String(line.quantity ?? 1),
          unitPrice: String(line.unitPrice ?? ""),
          received: Number(line.received) || 0,
        }))
      );
      return;
    }
    const highest = purchaseOrders.reduce((max, po) => {
      const match = String(po.number || "").match(/(\d+)$/);
      return match ? Math.max(max, Number(match[1])) : max;
    }, 0);
    setForm({
      number: `PO-${new Date().getUTCFullYear()}-${String(highest + 1).padStart(3, "0")}`,
      supplierId: suppliers[0]?.id || "",
      orderDate: todayIso(),
      expectedDate: "",
      status: "draft",
      vatRate: "21",
      notes: "",
    });
    setLines([blankLine(inventoryItems[0])]);
  }, [open, record, suppliers, inventoryItems, purchaseOrders]);

  const set = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const updateLine = (index, key, value) => {
    setLines((prev) =>
      prev.map((line, position) => {
        if (position !== index) return line;
        if (key === "itemId") {
          const item = inventoryItems.find((row) => row.id === value);
          return { ...line, itemId: value, name: item?.name || "", unitPrice: String(item?.purchasePrice ?? line.unitPrice) };
        }
        return { ...line, [key]: value };
      })
    );
  };

  const submit = async (event) => {
    event.preventDefault();
    const supplier = suppliers.find((row) => row.id === form.supplierId);
    if (!supplier) {
      setError("Pick a supplier.");
      return;
    }
    const prepared = lines
      .filter((line) => line.itemId && Number(line.quantity) > 0)
      .map((line) => ({
        itemId: line.itemId,
        name: line.name,
        quantity: Number(line.quantity) || 0,
        unitPrice: Number(line.unitPrice) || 0,
        received: Number(line.received) || 0,
      }));
    if (!prepared.length) {
      setError("Add at least one order line.");
      return;
    }
    setSaving(true);
    try {
      await save("purchaseOrders", {
        ...(record || {}),
        ...form,
        number: form.number.trim(),
        supplierName: supplier.name,
        vatRate: Number(form.vatRate) || 0,
        lines: prepared,
      });
      await logActivity(`${record ? "Updated" : "Created"} purchase order ${form.number.trim()} for ${supplier.name}`, "inventory");
      onOpenChange(false);
    } finally {
      setSaving(false);
    }
  };

  const preview = { lines: lines.map((line) => ({ quantity: Number(line.quantity) || 0, unitPrice: Number(line.unitPrice) || 0 })), vatRate: form.vatRate };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="neo-panel neo-scroll max-h-[92dvh] overflow-y-auto border-0 p-6 sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl">{record ? "Edit purchase order" : "New purchase order"}</DialogTitle>
          <DialogDescription className="text-xs text-[color:var(--neo-ink-soft)]">
            Order stock from a supplier; receiving the order writes the stock in and keeps the movement history.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Order number">
              <Input value={form.number} onChange={set("number")} required />
            </Field>
            <Field label="Supplier">
              <Select value={form.supplierId} onChange={set("supplierId")}>
                <option value="">Select a supplier</option>
                {suppliers.map((supplier) => (
                  <option key={supplier.id} value={supplier.id}>
                    {supplier.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Order date">
              <Input type="date" value={form.orderDate} onChange={set("orderDate")} />
            </Field>
            <Field label="Expected delivery">
              <Input type="date" value={form.expectedDate} onChange={set("expectedDate")} />
            </Field>
            <Field label="Status">
              <Select value={form.status} onChange={set("status")}>
                {Object.entries(PO_STATUSES).map(([value, meta]) => (
                  <option key={value} value={value}>
                    {meta.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="VAT rate (%)">
              <Input type="number" min="0" step="0.01" value={form.vatRate} onChange={set("vatRate")} />
            </Field>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[color:var(--neo-ink-soft)]">Order lines</p>
              <button
                type="button"
                onClick={() => setLines((prev) => [...prev, blankLine(inventoryItems[0])])}
                className="neo-btn px-3 py-1.5 text-[11px] font-semibold"
              >
                <Plus className="h-3 w-3" /> Add line
              </button>
            </div>
            {lines.map((line, index) => (
              <div key={index} className="grid gap-2 rounded-2xl neo-inset-sm p-3 sm:grid-cols-[1fr_90px_110px_44px]">
                <Select value={line.itemId} onChange={(event) => updateLine(index, "itemId", event.target.value)}>
                  <option value="">Select article</option>
                  {inventoryItems.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.sku} · {item.name}
                    </option>
                  ))}
                </Select>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  value={line.quantity}
                  onChange={(event) => updateLine(index, "quantity", event.target.value)}
                  aria-label="Quantity"
                />
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  value={line.unitPrice}
                  onChange={(event) => updateLine(index, "unitPrice", event.target.value)}
                  aria-label="Unit price"
                />
                <button
                  type="button"
                  onClick={() => setLines((prev) => prev.filter((_, position) => position !== index))}
                  className="neo-btn h-10 w-10 justify-self-end text-[color:var(--neo-danger)]"
                  aria-label="Remove line"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-4 text-[11px] text-[color:var(--neo-ink-soft)]">
            <span>
              Net <span className="font-semibold text-[color:var(--neo-ink)]">{formatEUR(poNet(preview), 2)}</span>
            </span>
            <span>
              VAT <span className="font-semibold text-[color:var(--neo-ink)]">{formatEUR(poVat(preview), 2)}</span>
            </span>
            <span>
              Total <span className="font-semibold text-[color:var(--neo-ink)]">{formatEUR(poTotal(preview), 2)}</span>
            </span>
          </div>

          <Field label="Notes">
            <Textarea value={form.notes} onChange={set("notes")} />
          </Field>

          {error ? <p className="text-xs font-medium text-[color:var(--neo-danger)]">{error}</p> : null}

          <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:justify-end">
            <button type="button" onClick={() => onOpenChange(false)} className="neo-btn px-5 py-2.5 text-sm font-semibold">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="neo-btn neo-btn-accent px-6 py-2.5 text-sm font-semibold">
              {saving ? "Saving…" : record ? "Save order" : "Create order"}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}