import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import Surface from "@/components/neo/Surface";

export default function HelpModuleCard({ module }) {
  const Icon = module.icon;

  return (
    <Surface className="p-4">
      <div className="flex items-start gap-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-2xl neo-inset-sm text-[color:var(--neo-accent)]">
          <Icon className="h-4 w-4" strokeWidth={2.1} />
        </span>
        <div className="min-w-0 flex-1">
          <Link
            to={module.to}
            className="group inline-flex items-center gap-1 font-heading text-[13px] font-semibold text-[color:var(--neo-ink)] transition-colors hover:text-[color:var(--neo-accent)]"
          >
            {module.title}
            <ChevronRight className="h-3.5 w-3.5 text-[color:var(--neo-ink-soft)] transition-transform group-hover:translate-x-0.5" />
          </Link>
          <ul className="mt-2 space-y-1.5">
            {module.points.map((point) => (
              <li key={point} className="flex gap-2 text-[11px] leading-relaxed text-[color:var(--neo-ink-soft)]">
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[color:var(--neo-accent)]/60" />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Surface>
  );
}