import { useMemo, useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { ChevronRight, Plus, Search, Users } from "lucide-react";
import PageHeader from "@/components/neo/PageHeader";
import Section from "@/components/neo/Section";
import Stat from "@/components/neo/Stat";
import Badge, { STATUS_TONES } from "@/components/neo/Badge";
import EmptyState from "@/components/neo/EmptyState";
import Loading from "@/components/neo/Loading";
import { Input, Select } from "@/components/neo/Inputs";
import EmployeeDialog from "@/components/employees/EmployeeDialog";
import { useData } from "@/lib/DataContext";
import { formatEUR, formatNumber, fullName, initialsOf } from "@/lib/format";
import { leaveBalance } from "@/lib/payroll";

export const Route = createFileRoute("/_authed/employees/")({ component: EmployeesPage });

function EmployeesPage() {
  const { employees, leaveRequests, settings, ready } = useData();
  const [query, setQuery] = useState("");
  const [department, setDepartment] = useState("all");
  const [status, setStatus] = useState("active");
  const [open, setOpen] = useState(false);
  const year = new Date().getFullYear();

  const departments = useMemo(
    () => [...new Set(employees.map((employee) => employee.department).filter(Boolean))].sort(),
    [employees]
  );

  const filtered = employees.filter((employee) => {
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      fullName(employee).toLowerCase().includes(q) ||
      (employee.functionTitle || "").toLowerCase().includes(q) ||
      (employee.email || "").toLowerCase().includes(q);
    const matchesDepartment = department === "all" || employee.department === department;
    const matchesStatus = status === "all" || employee.status === status;
    return matchesQuery && matchesDepartment && matchesStatus;
  });

  const totalGross = filtered.reduce((sum, employee) => sum + (employee.grossMonthly || 0), 0);
  const totalHours = filtered.reduce((sum, employee) => sum + (employee.hoursPerWeek || 0), 0);

  if (!ready) return <Loading />;

  return (
    <div className="space-y-6 neo-rise">
      <PageHeader
        eyebrow="People"
        title="Employees"
        description="Personal details, contracts and salary. Everything a payroll run needs."
      >
        <button type="button" onClick={() => setOpen(true)} className="neo-btn neo-btn-accent px-5 py-3 text-sm font-semibold">
          <Plus className="h-4 w-4" /> Add employee
        </button>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Employees" value={filtered.length} hint={`${employees.filter((e) => e.status === "active").length} active on payroll`} icon={Users} />
        <Stat label="Gross monthly" value={formatEUR(totalGross)} hint="Sum of the selected employees" tone="neutral" />
        <Stat label="Total FTE" value={formatNumber(totalHours / 40, 2)} hint={`${formatNumber(totalHours, 0)} contract hours per week`} tone="ok" />
      </div>

      <Section
        title="Team directory"
        description="Search by name, role or email."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[color:var(--neo-ink-soft)]" />
              <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search" className="w-full pl-9 sm:w-48" />
            </div>
            <Select value={department} onChange={(event) => setDepartment(event.target.value)} className="w-full sm:w-40">
              <option value="all">All departments</option>
              {departments.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </Select>
            <Select value={status} onChange={(event) => setStatus(event.target.value)} className="w-full sm:w-32">
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="all">All</option>
            </Select>
          </div>
        }
      >
        {filtered.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No employees match"
            description="Change the filters or add a new employee to start a payroll run."
            action={
              <button type="button" onClick={() => setOpen(true)} className="neo-btn px-4 py-2 text-xs font-semibold">
                Add employee
              </button>
            }
          />
        ) : (
          <ul className="space-y-1.5">
            {filtered.map((employee) => {
              const balance = leaveBalance(employee, leaveRequests, settings || {}, year);
              return (
                <li key={employee.id}>
                  <Link
                    to="/employees/$employeeId"
                    params={{ employeeId: employee.id }}
                    className="flex items-center gap-3 rounded-2xl px-3 py-3 transition-colors hover:bg-white/50"
                  >
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full neo-inset-sm text-[11px] font-semibold text-[color:var(--neo-ink)]">
                      {initialsOf(employee)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-[color:var(--neo-ink)]">{fullName(employee)}</p>
                      <p className="truncate text-[11px] text-[color:var(--neo-ink-soft)]">
                        {employee.functionTitle || "—"} · {employee.department || "—"}
                      </p>
                    </div>
                    <div className="hidden w-24 text-right sm:block">
                      <p className="text-xs font-medium tnum text-[color:var(--neo-ink)]">{formatNumber(employee.hoursPerWeek, 0)} h</p>
                      <p className="text-[10px] text-[color:var(--neo-ink-soft)]">{formatNumber(balance.remaining / (Number(settings?.hoursPerDay) || 8), 1)} leave days</p>
                    </div>
                    <div className="w-20 text-right sm:w-24">
                      <p className="text-sm font-semibold tnum text-[color:var(--neo-ink)]">{formatEUR(employee.grossMonthly)}</p>
                      <p className="text-[10px] text-[color:var(--neo-ink-soft)]">per month</p>
                    </div>
                    <Badge tone={STATUS_TONES[employee.status] || "neutral"}>{employee.contractType}</Badge>
                    <ChevronRight className="h-4 w-4 shrink-0 text-[color:var(--neo-ink-soft)]" />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Section>

      <EmployeeDialog open={open} onOpenChange={setOpen} />
    </div>
  );
}