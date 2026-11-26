import Surface from "@/components/neo/Surface";

const TONE_CLASS = {
  accent: "text-[#4c63d2]",
  ok: "text-[#2f9e7a]",
  warn: "text-[#c4832a]",
  danger: "text-[#c94f66]",
  neutral: "text-[#6d788c]",
};

export default function Stat({ label, value, hint, icon: Icon, tone = "accent" }) {
  return (
    <Surface className="p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[color:var(--neo-ink-soft)]">{label}</p>
        {Icon ? (
          <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full neo-inset-sm ${TONE_CLASS[tone]}`}>
            <Icon className="h-4 w-4" strokeWidth={2.1} />
          </span>
        ) : null}
      </div>
      <p className="mt-3 font-heading text-[26px] font-semibold leading-none tnum text-[color:var(--neo-ink)]">{value}</p>
      {hint ? <p className="mt-2 text-xs leading-relaxed text-[color:var(--neo-ink-soft)]">{hint}</p> : null}
    </Surface>
  );
}