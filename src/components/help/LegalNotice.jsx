import { ShieldAlert } from "lucide-react";
import Surface from "@/components/neo/Surface";
import { LEGAL_PARAGRAPHS } from "@/lib/helpContent";

export default function LegalNotice() {
  return (
    <Surface className="p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl neo-inset-sm text-[color:var(--neo-warn)]">
          <ShieldAlert className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <h2 className="font-heading text-base font-semibold text-[color:var(--neo-ink)]">Liability and terms of use</h2>
          <p className="mt-1 text-[11px] text-[color:var(--neo-ink-soft)]">Offered “as is” by Peltagsoftware, the Netherlands.</p>
          <div className="mt-3 space-y-2.5">
            {LEGAL_PARAGRAPHS.map((paragraph) => (
              <p key={paragraph} className="text-xs leading-relaxed text-[color:var(--neo-ink-soft)]">
                {paragraph}
              </p>
            ))}
          </div>
        </div>
      </div>
    </Surface>
  );
}