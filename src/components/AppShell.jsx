import { useState } from "react";
import { Link, useRouter, useRouterState } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowLeftRight,
  BarChart3,
  Book,
  BookOpen,
  Boxes,
  Building2,
  CalendarClock,
  CalendarDays,
  CalendarRange,
  ClipboardList,
  Clock,
  FileText,
  FolderKanban,
  Handshake,
  HardDrive,
  HeartPulse,
  HelpCircle,
  Landmark,
  LayoutDashboard,
  Library,
  LineChart,
  ListChecks,
  Menu,
  Package,
  Percent,
  PieChart,
  Receipt,
  ReceiptText,
  Repeat,
  Scale,
  Settings as SettingsIcon,
  Target,
  TrendingUp,
  Truck,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import PullToRefresh from "@/components/mobile/PullToRefresh";
import TabBar from "@/components/mobile/TabBar";
import QuickCreate from "@/components/QuickCreate";
import WorkspaceActions from "@/components/workspace/WorkspaceActions";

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
      { to: "/payroll/dashboard", label: "Payroll dashboard", icon: LineChart },
      { to: "/payroll/reports", label: "Payroll reports", icon: BarChart3 },
      { to: "/payroll/departments", label: "Department summaries", icon: Building2 },
      { to: "/payroll/history", label: "Salary history", icon: TrendingUp },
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
    group: "CRM",
    items: [
      { to: "/crm", label: "CRM overview", icon: Handshake },
      { to: "/crm/contacts", label: "Contacts", icon: Users },
      { to: "/crm/deals", label: "Deal pipeline", icon: Target },
      { to: "/crm/activities", label: "Follow-ups", icon: CalendarClock },
    ],
  },
  {
    group: "Inventory & supply",
    items: [
      { to: "/inventory", label: "Stock overview", icon: Boxes },
      { to: "/inventory/items", label: "Articles", icon: Package },
      { to: "/inventory/movements", label: "Stock movements", icon: ArrowLeftRight },
      { to: "/inventory/suppliers", label: "Suppliers", icon: Truck },
      { to: "/inventory/purchase-orders", label: "Purchase orders", icon: ClipboardList },
    ],
  },
  {
    group: "Projects",
    items: [
      { to: "/projects", label: "Projects", icon: FolderKanban },
      { to: "/projects/tasks", label: "Task board", icon: ListChecks },
    ],
  },
  {
    group: "Accounting",
    items: [
      { to: "/accounting", label: "Business monitor", icon: Landmark },
      { to: "/accounting/accounts", label: "Chart of accounts", icon: Library },
      { to: "/accounting/entries", label: "Journal entries", icon: Book },
      { to: "/accounting/invoices", label: "Purchase invoices", icon: FileText },
      { to: "/costs", label: "Business costs", icon: Receipt },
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
    items: [
      { to: "/settings", label: "Settings", icon: SettingsIcon },
      { to: "/help", label: "Help", icon: HelpCircle },
    ],
  },
];

const NAV_ITEMS = NAV.flatMap((section) => section.items);

function pageTitle(pathname) {
  const matches = NAV_ITEMS.filter((item) => item.to !== "/" && (pathname === item.to || pathname.startsWith(`${item.to}/`)));
  matches.sort((a, b) => b.to.length - a.to.length);
  return matches[0]?.label ?? "Workspace";
}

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
        <p className="font-heading text-[15px] font-semibold leading-tight text-[color:var(--neo-ink)]">MyBusinessPro</p>
        <p className="text-[11px] tracking-wide text-[color:var(--neo-ink-soft)]">HR &amp; Payroll</p>
      </div>
    </div>
  );
}

export default function AppShell({ children }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const isRoot = pathname === "/";

  const goBack = () => {
    if (router.history.length > 1) router.history.back();
    else router.navigate({ to: "/" });
  };

  return (
    <div className="min-h-dvh lg:flex">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh w-[248px] shrink-0 flex-col gap-6 px-5 py-6 md:flex lg:w-[268px]">
        <Brand />
        <NavList pathname={pathname} />
        <div className="neo-panel-sm mt-auto space-y-3 p-3">
          <div className="flex items-center gap-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full neo-inset-sm text-[color:var(--neo-accent)]">
              <HardDrive className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-[color:var(--neo-ink)]">Local workspace</p>
              <p className="truncate text-[11px] text-[color:var(--neo-ink-soft)]">Encrypted on this device</p>
            </div>
          </div>
          <WorkspaceActions variant="labeled" />
        </div>
      </aside>

      {/* Mobile top bar: brand on the root page, back + title deeper in */}
      <div className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-white/40 bg-[color:var(--neo-bg)]/85 px-4 pb-3 pt-[calc(env(safe-area-inset-top)+0.75rem)] backdrop-blur-xl md:hidden">
        {isRoot ? (
          <Brand />
        ) : (
          <div className="flex min-w-0 items-center gap-2">
            <button type="button" onClick={goBack} className="neo-btn h-10 w-10 shrink-0" aria-label="Go back">
              <ArrowLeft className="h-4 w-4" />
            </button>
            <p className="truncate font-heading text-[15px] font-semibold text-[color:var(--neo-ink)]">{pageTitle(pathname)}</p>
          </div>
        )}
        <div className="flex shrink-0 items-center gap-2">
          <WorkspaceActions />
          <button type="button" onClick={() => setOpen(true)} className="neo-btn h-10 w-10 shrink-0" aria-label="Open menu">
            <Menu className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      {open ? (
        <div className="fixed inset-0 z-[60] md:hidden">
          <div className="absolute inset-0 bg-[color:var(--neo-overlay)] backdrop-blur-sm" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 flex w-[86%] max-w-[320px] flex-col gap-6 bg-[color:var(--neo-bg)] px-5 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] pt-[calc(env(safe-area-inset-top)+1.5rem)] shadow-2xl">
            <div className="flex items-center justify-between">
              <Brand />
              <button type="button" onClick={() => setOpen(false)} className="neo-btn h-9 w-9" aria-label="Close menu">
                <X className="h-4 w-4" />
              </button>
            </div>
            <NavList pathname={pathname} onNavigate={() => setOpen(false)} />
          </div>
        </div>
      ) : null}

      <main className="min-w-0 flex-1 px-4 pb-[calc(env(safe-area-inset-bottom)+6.25rem)] pt-5 sm:px-6 md:pb-14 lg:px-8 lg:py-8">
        <div className="mx-auto w-full max-w-[1180px]">
          <PullToRefresh>{children}</PullToRefresh>
        </div>
      </main>

      <TabBar />
      <QuickCreate />
    </div>
  );
}