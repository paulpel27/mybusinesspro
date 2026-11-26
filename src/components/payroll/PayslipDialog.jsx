import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { formatDate, formatEUR, formatMonth } from "@/lib/format";

export default function PayslipDialog({ open, onOpenChange, run, slip, employee, settings }) {
  if (!run || !slip) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="neo-panel neo-scroll max-h-[90dvh] overflow-y-auto border-0 p-6 sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl">Payslip {formatMonth(run.period)}</DialogTitle>
          <DialogDescription className="text-xs text-[color:var(--neo-ink-soft)]">
            {settings?.companyName} · {slip.functionTitle || "Employee"} · {slip.hoursPerWeek} hours per week
          </DialogDescription>
        </DialogHeader>

        <div className="mt-4 rounded-2xl neo-inset-sm p-4">
          <p className="font-heading text-sm font-semibold text-[color:var(--neo-ink)]">{slip.name}</p>
          <p className="mt-1 text-[11px] text-[color:var(--neo-ink-soft)]">
            {employee?.email || "—"} · IBAN {employee?.iban || "not set"}
          </p>
          <p className="mt-1 text-[11px] text-[color:var(--neo-ink-soft)]">
            Pay date {formatDate(run.payDate)} · Tax table {employee?.taxTable === "groen" ? "green" : "white"}
          </p>
        </div>

        <table className="mt-4 w-full text-sm">
          <thead>
            <tr className="text-[10px] uppercase tracking-[0.12em] text-[color:var(--neo-ink-soft)]">
              <th className="pb-2 text-left font-semibold">Component</th>
              <th className="pb-2 text-right font-semibold">Amount</th>
            </tr>
          </thead>
          <tbody>
            {slip.lines.map((line) => (
              <tr key={line.code} className="border-t border-white/60">
                <td className="py-2 text-[color:var(--neo-ink)]">
                  <span className="mr-2 text-[11px] text-[color:var(--neo-ink-soft)]">{line.code}</span>
                  {line.description}
                </td>
                <td className="py-2 text-right tnum text-[color:var(--neo-ink)]">{formatEUR(line.amount, 2)}</td>
              </tr>
            ))}
            <tr className="border-t border-white/60">
              <td className="py-3 font-heading font-semibold text-[color:var(--neo-ink)]">Net pay</td>
              <td className="py-3 text-right font-heading text-base font-semibold tnum text-[color:var(--neo-accent)]">
                {formatEUR(slip.net, 2)}
              </td>
            </tr>
          </tbody>
        </table>

        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          <div className="rounded-xl neo-inset-sm px-3 py-2 text-[11px] text-[color:var(--neo-ink-soft)]">
            Employer pension <span className="ml-1 font-semibold tnum text-[color:var(--neo-ink)]">{formatEUR(slip.pensionEmployer, 2)}</span>
          </div>
          <div className="rounded-xl neo-inset-sm px-3 py-2 text-[11px] text-[color:var(--neo-ink-soft)]">
            Social premiums <span className="ml-1 font-semibold tnum text-[color:var(--neo-ink)]">{formatEUR(slip.socialEmployer, 2)}</span>
          </div>
          <div className="rounded-xl neo-inset-sm px-3 py-2 text-[11px] text-[color:var(--neo-ink-soft)]">
            Holiday allowance accrued <span className="ml-1 font-semibold tnum text-[color:var(--neo-ink)]">{formatEUR(slip.holidayAccrual, 2)}</span>
          </div>
          <div className="rounded-xl neo-inset-sm px-3 py-2 text-[11px] text-[color:var(--neo-ink-soft)]">
            Total employer cost <span className="ml-1 font-semibold tnum text-[color:var(--neo-ink)]">{formatEUR(slip.employerCost, 2)}</span>
          </div>
        </div>

        <p className="mt-4 text-[10px] leading-relaxed text-[color:var(--neo-ink-soft)]">
          Calculated with the payroll settings of this workspace. Rates and brackets can be adjusted under Settings.
        </p>
      </DialogContent>
    </Dialog>
  );
}