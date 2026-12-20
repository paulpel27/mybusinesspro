import { Link } from "@tanstack/react-router";
import {
  BarChart3,
  Boxes,
  CalendarDays,
  FolderKanban,
  Handshake,
  Landmark,
  Receipt,
  ReceiptText,
  Scale,
  Users,
  Wallet,
} from "lucide-react";

const MODULES = [
  { to: "/employees", label: "Employees", description: "Contracts, salaries and departments.", icon: Users },
  { to: "/payroll", label: "Payroll", description: "Run monthly payroll and review payslips.", icon: Wallet },
  { to: "/payroll/reports", label: "Payroll reports", description: "Salary costs and tax breakdowns.", icon: BarChart3 },
  { to: "/leave", label: "Leave & absence", description: "Requests, balances and sickness cases.", icon: CalendarDays },
  { to: "/expenses", label: "Expenses", description: "Submit, approve and reimburse claims.", icon: ReceiptText },
  { to: "/costs", label: "Business costs", description: "Log costs, categories and receipt photos.", icon: Receipt },
  { to: "/sales", label: "Sales & invoicing", description: "Quotations, invoices and contracts.", icon: Receipt },
  { to: "/crm", label: "CRM", description: "Contacts, deals and follow-ups.", icon: Handshake },
  { to: "/inventory", label: "Inventory & supply", description: "Stock, suppliers and purchase orders.", icon: Boxes },
  { to: "/projects", label: "Projects", description: "Tasks, hours and project budgets.", icon: FolderKanban },
  { to: "/accounting", label: "Accounting", description: "Ledger, purchase invoices and VAT.", icon: Landmark },
  { to: "/accounting/reports", label: "Financial reports", description: "Balance sheet and profit & loss.", icon: Scale },
];

export default function ModulesGrid() {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {MODULES.map((item) => {
        const Icon = item.icon;
        return (
          <Link
            key={item.to}
            to={item.to}
            className="neo-panel group flex items-start gap-3 p-4 transition-all duration-200 hover:-translate-y-0.5"
          >
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-2xl neo-inset-sm text-[color:var(--neo-accent)]">
              <Icon className="h-4 w-4" strokeWidth={2.1} />
            </span>
            <span className="min-w-0">
              <span className="block font-heading text-[13px] font-semibold text-[color:var(--neo-ink)]">{item.label}</span>
              <span className="mt-1 block text-[11px] leading-relaxed text-[color:var(--neo-ink-soft)]">{item.description}</span>
            </span>
          </Link>
        );
      })}
    </div>
  );
}