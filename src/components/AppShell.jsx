import { useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import {
  BarChart3,
  Book,
  BookOpen,
  CalendarDays,
  CalendarRange,
  ClipboardList,
  Clock,
  FileText,
  HeartPulse,
  Landmark,
  LayoutDashboard,
  Library,
  LogOut,
  Menu,
  Package,
  Percent,
  PieChart,
  Receipt,
  ReceiptText,
  Repeat,
  Scale,
  Settings as SettingsIcon,
  TrendingUp,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import { cn } from "@/lib/utils";
import { initialsOf } from "@/lib/format";

const NAV = [
  {
    group: "Overview",
    items: [{ to: "/", label: "Dashboard", icon: LayoutDashboard }],
  },
  {
    group: "People",
    items: [
      { to: "/employees", label: "Employees", icon: Users },
      { to: "/leave", label: "Leave", icon: CalendarDays },
      { to: "/calendar", label: "Team calendar", icon: CalendarRange },
      { to: "/absences", label: "Absence", icon: HeartPulse },
    ],
  },
  {
    group: "Payroll",
    items: [
      { to: "/payroll", label: "Payroll runs", icon: Wallet },
      { to: "/payroll/reports", label: "Payroll reports", icon: BarChart3 },
      { to: "/expenses", label: "Expenses", icon: ReceiptText },
    ],
  },
  {
    group: "Sales",
    items: [
      { to: "/sales", label: "Sales dashboard", icon: TrendingUp },
      { to: "/sales/quotations", label: "Quotations", icon: ClipboardList },
      { to: "/sales/invoices", label: "Sales invoices", icon: Receipt },
      { to: "/sales/contracts", label: "Contracts", icon: Repeat },
      { to: "/sales/items", label: "Sales items", icon: Package },
      { to: "/sales/reports", label: "Sales reports", icon: PieChart },
    ],
  },
  {
    group: "Accounting",
    items: [
      { to: "/accounting", label: "Business monitor", icon: Landmark },
      { to: "/accounting/accounts", label: "Chart of accounts", icon: Library },
      { to: "/accounting/entries", label: "Journal entries", icon: Book },
      { to: "/accounting/invoices", label: "Purchase invoices", icon: FileText },
      { to: "/accounting/outstanding", label: "Outstanding items", icon: Clock },
      { to: "/accounting/vat", label: "VAT return", icon: Percent },
      { to: "/accounting/reports", label: "Financial reports", icon: Scale },
    ],
  },
  {
    group: "Administration",
    items: [
      { to: "/journals", label: "Wage journal", icon: BookOpen },
      { to: "/reports", label: "Reports", icon: BarChart3 },
    ],
  },
  {
    group: "Workspace",
    items: [{ to: "/settings", label: "Settings", icon: SettingsIcon }],
  },
];

function NavList({ pathname, onNavigate }) {
  return (
    <nav className="flex flex-1 flex-col gap-4 overflow-y-auto neo-scroll px-1 py-2">
      {NAV.map((section) => (
        <div key={section.group}>
          <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-[color:var(--neo-ink-soft)]/70">
            {section.group}
          </p>
          <ul className="space-y-1">
            {section.items.map((item) => {
              const active = item.to === "/" ? pathname === "/" : pathname === item.to || pathname.startsWith(`${item.to}/`);
              const Icon = item.icon;
              return (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    onClick={onNavigate}
                    className={cn(
                      "group flex items-center gap-3 rounded-2xl px-3 py-2 text-sm font-medium transition-all duration-200",
                      active
                        ? "neo-inset text-[color:var(--neo-accent)]"
                        : "text-[color:var(--neo-ink-soft)] hover:bg-white/45 hover:text-[color:var(--neo-ink)]"
                    )}
                  >
                    <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={active ? 2.3 : 1.9} />
                    <span className="truncate">{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function Brand() {
  return (
    <div className="flex items-center gap-3 px-1">
      <span className="grid h-11 w-11 place-items-center rounded-2xl neo-panel-sm font-heading text-lg font-bold text-[color:var(--neo-accent)]">
        M
      </span>
      <div className="min-w-0">
        <p className="font-heading text-[15px] font-semibold leading-tight text-[color:var(--neo-ink)]">MyBusiness</p>
        <p className="text-[11px] tracking-wide text-[color:var(--neo-ink-soft)]">HR &amp; Payroll</p>
      </div>
    </div>
  );
}

export default function AppShell({ children }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const displayName = user?.full_name || user?.email || "Signed in";

  return (
    <div className="min-h-dvh lg:flex">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh w-[248px] shrink-0 flex-col gap-6 px-5 py-6 md:flex lg:w-[268px]">
        <Brand />
        <NavList pathname={pathname} />
        <div className="neo-panel-sm mt-auto flex items-center gap-3 p-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full neo-inset-sm text-[11px] font-semibold text-[color:var(--neo-ink)]">
            {initialsOf({ firstName: displayName.split(" ")[0], lastName: displayName.split(" ")[1] || "" })}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-[color:var(--neo-ink)]">{displayName}</p>
            <p className="truncate text-[11px] text-[color:var(--neo-ink-soft)]">Administrator</p>
          </div>
          <button type="button" onClick={() => logout()} className="neo-btn h-8 w-8" aria-label="Sign out">
            <LogOut className="h-3.5 w-3.5" />
          </button>
        </div>
      </aside>

      {/* Mobile top bar */}
      <div className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-white/40 bg-[color:var(--neo-bg)]/85 px-4 py-3 backdrop-blur-xl md:hidden">
        <Brand />
        <button type="button" onClick={() => setOpen(true)} className="neo-btn h-10 w-10" aria-label="Open menu">
          <Menu className="h-4 w-4" />
        </button>
      </div>

      {/* Mobile drawer */}
      {open ? (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-[#1c2333]/25 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 flex w-[86%] max-w-[320px] flex-col gap-6 bg-[color:var(--neo-bg)] px-5 py-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <Brand />
              <button type="button" onClick={() => setOpen(false)} className="neo-btn h-9 w-9" aria-label="Close menu">
                <X className="h-4 w-4" />
              </button>
            </div>
            <NavList pathname={pathname} onNavigate={() => setOpen(false)} />
            <button type="button" onClick={() => logout()} className="neo-btn w-full px-4 py-3 text-sm font-semibold">
              <LogOut className="h-4 w-4" /> Sign out
            </button>
          </div>
        </div>
      ) : null}

      <main className="min-w-0 flex-1 px-4 pb-14 pt-5 sm:px-6 lg:px-8 lg:py-8">
        <div className="mx-auto w-full max-w-[1180px]">{children}</div>
      </main>
    </div>
  );
}