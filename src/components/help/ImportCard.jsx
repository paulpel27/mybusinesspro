import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";

export default function ImportCard({ item }) {
  return (
    <div className="neo-inset-sm p-4">
      <div className="flex items-start justify-between gap-2">
        <p className="font-heading text-[13px] font-semibold text-[color:var(--neo-ink)]">{item.title}</p>
        <Link to={item.to} className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-[color:var(--neo-accent)]">
          Open <ArrowRight className="h-3 w-3" />
        </Link>
      </div>
      <p className="mt-2 text-[11px] leading-relaxed text-[color:var(--neo-ink-soft)]">
        <span className="font-semibold text-[color:var(--neo-ink)]">Columns:</span> {item.columns}
      </p>
      <p className="mt-1.5 text-[11px] leading-relaxed text-[color:var(--neo-ink-soft)]">{item.notes}</p>
    </div>
  );
}