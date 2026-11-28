import { useEffect, useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import { HeartPulse, Plus, Receipt, ReceiptText, X } from "lucide-react";
import InvoiceDialog from "@/components/accounting/InvoiceDialog";
import ExpenseDialog from "@/components/expenses/ExpenseDialog";
import AbsenceDialog from "@/components/absence/AbsenceDialog";

const ACTIONS = [
  { key: "invoice", label: "New invoice", icon: Receipt },
  { key: "expense", label: "New expense", icon: ReceiptText },
  { key: "absence", label: "Log absence", icon: HeartPulse },
];

// Floating quick-create menu, available on every workspace page. It opens the
// same dialogs the module pages use, so records land in the same stores.
export default function QuickCreate() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const [menuOpen, setMenuOpen] = useState(false);
  const [active, setActive] = useState(null);

  // Never leave the menu hanging open after a navigation.
  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  const launch = (key) => {
    setMenuOpen(false);
    setActive(key);
  };

  const dialogProps = (key) => ({
    open: active === key,
    onOpenChange: (value) => setActive(value ? key : null),
  });

  return (
    <>
      {menuOpen ? (
        <button
          type="button"
          aria-label="Close quick create"
          onClick={() => setMenuOpen(false)}
          className="fixed inset-0 z-40 cursor-default"
        />
      ) : null}

      <div className="fixed bottom-[calc(env(safe-area-inset-bottom)+5.25rem)] right-4 z-40 flex flex-col items-end gap-2 md:bottom-8 md:right-8">
        {menuOpen ? (
          <ul className="flex flex-col items-end gap-2">
            {ACTIONS.map((action, index) => {
              const Icon = action.icon;
              return (
                <li key={action.key} className="neo-rise" style={{ animationDelay: `${index * 40}ms` }}>
                  <button
                    type="button"
                    onClick={() => launch(action.key)}
                    className="neo-btn gap-3 py-2 pl-2.5 pr-4 text-sm font-semibold"
                  >
                    <span className="grid h-8 w-8 place-items-center rounded-full neo-inset-sm text-[color:var(--neo-accent)]">
                      <Icon className="h-4 w-4" />
                    </span>
                    {action.label}
                  </button>
                </li>
              );
            })}
          </ul>
        ) : null}

        <button
          type="button"
          onClick={() => setMenuOpen((value) => !value)}
          aria-expanded={menuOpen}
          aria-label={menuOpen ? "Close quick create" : "Quick create"}
          className="neo-btn neo-btn-accent h-14 w-14 rounded-full"
        >
          {menuOpen ? <X className="h-6 w-6" /> : <Plus className="h-6 w-6" />}
        </button>
      </div>

      <InvoiceDialog {...dialogProps("invoice")} type="sales" />
      <ExpenseDialog {...dialogProps("expense")} />
      <AbsenceDialog {...dialogProps("absence")} />
    </>
  );
}