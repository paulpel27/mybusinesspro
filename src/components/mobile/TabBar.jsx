import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { Landmark, LayoutDashboard, Settings as SettingsIcon, TrendingUp, Users, Wallet } from "lucide-react";
import { cn } from "@/lib/utils";

const TABS = [
  { to: "/", label: "Home", icon: LayoutDashboard },
  { to: "/employees", label: "People", icon: Users },
  { to: "/payroll", label: "Payroll", icon: Wallet },
  { to: "/sales", label: "Sales", icon: TrendingUp },
  { to: "/accounting", label: "Finance", icon: Landmark },
  { to: "/settings", label: "Settings", icon: SettingsIcon },
];

// Mobile-only bottom tabs. Each tab keeps its own history branch through the
// router, and re-selecting the active tab jumps back to that section's root.
export default function TabBar() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const navigate = useNavigate();

  return (
    <nav
      aria-label="Sections"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-white/40 bg-[color:var(--neo-bg)]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden"
    >
      <ul className="grid grid-cols-6">
        {TABS.map((tab) => {
          const active = tab.to === "/" ? pathname === "/" : pathname === tab.to || pathname.startsWith(`${tab.to}/`);
          const Icon = tab.icon;
          return (
            <li key={tab.to}>
              <Link
                to={tab.to}
                onClick={(event) => {
                  if (!active) return;
                  event.preventDefault();
                  if (pathname !== tab.to) navigate({ to: tab.to });
                  else window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className={cn(
                  "flex h-16 flex-col items-center justify-center gap-1 px-1 text-[11px] font-semibold transition-colors",
                  active ? "text-[color:var(--neo-accent)]" : "text-[color:var(--neo-ink-soft)]"
                )}
              >
                <Icon className="h-5 w-5 shrink-0" strokeWidth={active ? 2.4 : 1.9} />
                <span className="w-full truncate text-center">{tab.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}