import { Link } from "@tanstack/react-router";
import { ArrowRight, PackageCheck } from "lucide-react";
import Section from "@/components/neo/Section";
import Badge from "@/components/neo/Badge";
import LowStockTile from "@/components/dashboard/LowStockTile";
import { lowStockItems } from "@/lib/inventory";

export default function LowStockSection({ items }) {
  const low = lowStockItems(items);

  return (
    <Section
      title="Low stock"
      description="Articles at or below their minimum level. Change a minimum right here to decide when an article is flagged."
      action={
        <div className="flex items-center gap-2">
          <Badge tone={low.length ? "danger" : "ok"}>{low.length}</Badge>
          <Link to="/inventory/items" className="neo-btn px-3 py-2 text-xs font-semibold">
            Inventory <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      }
    >
      {low.length ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {low.slice(0, 6).map((item) => (
            <LowStockTile key={item.id} item={item} />
          ))}
        </div>
      ) : (
        <div className="flex items-center gap-3 rounded-2xl px-3 py-3 text-xs text-[color:var(--neo-ink-soft)]">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full neo-inset-sm">
            <PackageCheck className="h-4 w-4" />
          </span>
          Every article is above its minimum level.
        </div>
      )}
      {low.length > 6 ? (
        <p className="mt-3 text-[11px] text-[color:var(--neo-ink-soft)]">and {low.length - 6} more low articles in inventory.</p>
      ) : null}
    </Section>
  );
}