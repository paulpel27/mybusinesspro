import { cn } from "@/lib/utils";

export function Field({ label, hint, className, children }) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.14em] text-[color:var(--neo-ink-soft)]">{label}</span>
      {children}
      {hint ? <span className="mt-1 block text-[11px] leading-snug text-[color:var(--neo-ink-soft)]">{hint}</span> : null}
    </label>
  );
}

export function Input({ className, ...props }) {
  return <input className={cn("neo-input", className)} {...props} />;
}

export function Select({ className, children, ...props }) {
  return (
    <select className={cn("neo-input cursor-pointer", className)} {...props}>
      {children}
    </select>
  );
}

export function Textarea({ className, ...props }) {
  return <textarea className={cn("neo-input min-h-[80px] resize-y", className)} {...props} />;
}