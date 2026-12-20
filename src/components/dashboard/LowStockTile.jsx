import { useEffect, useState } from "react";
import Badge from "@/components/neo/Badge";
import { useData } from "@/lib/DataContext";
import { INVENTORY_UNITS, stockOf } from "@/lib/inventory";
import { formatNumber } from "@/lib/format";

// One low article on the dashboard, with its minimum level editable in place.
export default function LowStockTile({ item }) {
  const { save, logActivity } = useData();
  const minimum = Number(item.reorderLevel) || 0;
  const [value, setValue] = useState(String(minimum));

  useEffect(() => {
    setValue(String(Number(item.reorderLevel) || 0));
  }, [item.reorderLevel]);

  const commit = async () => {
    const next = Math.max(0, Number(value) || 0);
    if (next === minimum) {
      setValue(String(minimum));
      return;
    }
    await save("inventoryItems", { ...item, reorderLevel: next });
    await logActivity(`Minimum stock for ${item.sku} set to ${next}`, "inventory");
  };

  return (
    <div className="neo-inset-sm flex items-center justify-between gap-3 p-3">
      <div className="min-w-0">
        <div className="flex min-w-0 items-center gap-2">
          <p className="truncate text-xs font-semibold text-[color:var(--neo-ink)]">{item.name}</p>
          <Badge tone="danger">low</Badge>
        </div>
        <p className="mt-1 truncate text-[11px] text-[color:var(--neo-ink-soft)]">
          <span className="font-semibold tnum text-[color:var(--neo-danger)]">{formatNumber(stockOf(item))}</span> on hand ·{" "}
          {INVENTORY_UNITS[item.unit] || item.unit || "piece"}
        </p>
      </div>
      <label className="shrink-0 text-right">
        <span className="block text-[10px] font-semibold uppercase tracking-wide text-[color:var(--neo-ink-soft)]">Min</span>
        <input
          type="number"
          min="0"
          step="0.01"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          onBlur={commit}
          onKeyDown={(event) => {
            if (event.key === "Enter") event.currentTarget.blur();
          }}
          aria-label={`Minimum stock level for ${item.name}`}
          className="neo-input mt-1 w-[74px] px-2 py-1 text-center text-xs tnum"
        />
      </label>
    </div>
  );
}