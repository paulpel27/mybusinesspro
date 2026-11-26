import { cn } from "@/lib/utils";
import Surface from "@/components/neo/Surface";

export default function Section({ title, description, action, children, className }) {
  return (
    <Surface className={cn("p-5 sm:p-6", className)}>
      {title || action ? (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            {title ? <h2 className="font-heading text-base font-semibold text-[color:var(--neo-ink)]">{title}</h2> : null}
            {description ? <p className="mt-1 text-xs leading-relaxed text-[color:var(--neo-ink-soft)]">{description}</p> : null}
          </div>
          {action}
        </div>
      ) : null}
      {children}
    </Surface>
  );
}