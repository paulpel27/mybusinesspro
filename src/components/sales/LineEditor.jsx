import { Plus, Trash2 } from "lucide-react";
import { Input, Select } from "@/components/neo/Inputs";
import { formatEUR } from "@/lib/format";
import { VAT_CODES, documentTotals } from "@/lib/accounting";
import { vatCodeForItem } from "@/lib/vat";

export const emptyLine = (defaultAccount = "3000") => ({
  itemId: "",
  description: "",
  quantity: 1,
  price: "",
  vatCode: "21",
  accountCode: defaultAccount,
});

// Line editor shared by quotations, invoices and contracts. Prices are net, per unit.
export default function LineEditor({ lines, onChange, items = [], defaultAccount = "3000" }) {
  const totals = documentTotals({ type: "sales", lines });

  const update = (index, patch) => onChange(lines.map((line, i) => (i === index ? { ...line, ...patch } : line)));
  const remove = (index) => onChange(lines.length > 1 ? lines.filter((_, i) => i !== index) : lines);
  const pickItem = (index, itemId) => {
    const item = items.find((entry) => entry.id === itemId);
    if (!item) {
      update(index, { itemId: "" });
      return;
    }
    update(index, {
      itemId,
      description: item.name,
      price: item.price,
      // The item category decides the Dutch VAT rate on the line.
      vatCode: vatCodeForItem(item),
      accountCode: item.accountCode || defaultAccount,
    });
  };

  return (
    <div className="space-y-2">
      {lines.map((line, index) => {
        const lineTotal = (Number(line.quantity) || 0) * (Number(line.price) || 0);
        const lineCode = VAT_CODES[line.vatCode];
        const lineVat = lineCode && lineCode.kind !== "reverse" ? (lineTotal * lineCode.rate) / 100 : 0;
        return (
          <div key={index} className="rounded-2xl neo-inset-sm p-2.5">
            <div className="flex items-center gap-2">
              <Select
                value={line.itemId || ""}
                onChange={(event) => pickItem(index, event.target.value)}
                className="min-w-0 flex-1 text-xs"
              >
                <option value="">Free text line…</option>
                {items.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.code} · {item.name}
                  </option>
                ))}
              </Select>
              <button type="button" onClick={() => remove(index)} className="neo-btn h-9 w-9 shrink-0" aria-label="Remove line">
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="mt-2 grid grid-cols-12 gap-2">
              <Input
                className="col-span-12 text-xs"
                value={line.description}
                onChange={(event) => update(index, { description: event.target.value })}
                placeholder="Description on the document"
              />
              <Input
                className="col-span-3 text-xs"
                type="number"
                step="0.01"
                value={line.quantity}
                onChange={(event) => update(index, { quantity: event.target.value })}
                placeholder="Qty"
                aria-label="Quantity"
              />
              <Input
                className="col-span-3 text-xs"
                type="number"
                step="0.01"
                value={line.price}
                onChange={(event) => update(index, { price: event.target.value })}
                placeholder="Price"
                aria-label="Unit price"
              />
              <Select
                className="col-span-3 text-xs"
                value={line.vatCode}
                onChange={(event) => update(index, { vatCode: event.target.value })}
                aria-label="VAT code"
              >
                {Object.entries(VAT_CODES).map(([value, meta]) => (
                  <option key={value} value={value}>
                    {meta.label}
                  </option>
                ))}
              </Select>
              <span className="col-span-3 self-center text-right text-xs font-semibold tnum text-[color:var(--neo-ink)]">
                {formatEUR(lineTotal, 2)}
              </span>
            </div>
            <div className="mt-1 flex items-center justify-end gap-3 text-[10px] text-[color:var(--neo-ink-soft)]">
              <span>{lineCode ? lineCode.label : "No VAT"}</span>
              <span className="tnum">VAT {formatEUR(lineVat, 2)}</span>
            </div>
          </div>
        );
      })}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <button type="button" onClick={() => onChange([...lines, emptyLine(defaultAccount)])} className="neo-btn px-4 py-2 text-xs font-semibold">
          <Plus className="h-3.5 w-3.5" /> Add line
        </button>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[color:var(--neo-ink-soft)]">
          <span>
            Net <span className="font-semibold tnum text-[color:var(--neo-ink)]">{formatEUR(totals.net, 2)}</span>
          </span>
          <span>
            VAT <span className="font-semibold tnum text-[color:var(--neo-ink)]">{formatEUR(totals.vat, 2)}</span>
          </span>
          <span>
            Total <span className="font-semibold tnum text-[color:var(--neo-ink)]">{formatEUR(totals.total, 2)}</span>
          </span>
        </div>
      </div>
    </div>
  );
}