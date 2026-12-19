import { useMemo, useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { ChevronRight, FileText, Plus, Search, Trash2, Upload, Users } from "lucide-react";
import { toast } from "sonner";
import PageHeader from "@/components/neo/PageHeader";
import Section from "@/components/neo/Section";
import Stat from "@/components/neo/Stat";
import Badge, { STATUS_TONES } from "@/components/neo/Badge";
import EmptyState from "@/components/neo/EmptyState";
import Loading from "@/components/neo/Loading";
import { Input, Select } from "@/components/neo/Inputs";
import EmployeeDialog from "@/components/employees/EmployeeDialog";
import ImportEmployeesDialog from "@/components/employees/ImportEmployeesDialog";
import SelectionBar from "@/components/neo/SelectionBar";
import useSelection from "@/hooks/useSelection";
import { useData } from "@/lib/DataContext";
import { formatEUR, formatNumber, fullName, initialsOf } from "@/lib/format";
import { leaveBalance } from "@/lib/payroll";
import { downloadPayslipsZip } from "@/lib/payslipZip";

export const Route = createFileRoute("/_authed/employees/")({ component: EmployeesPage });

function EmployeesPage() {
  const { employees, leaveRequests, payrollRuns, settings, ready, save, removeRecord, logActivity } = useData();
  const [query, setQuery] = useState("");
  const [department, setDepartment] = useState("all");
  const [status, setStatus] = useState("active");
  const [open, setOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [bulk, setBulk] = useState({ status: "", department: "" });
  const [busy, setBusy] = useState(false);
  const { selected, isSelected, toggle, clear, selectAll } = useSelection();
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
  const selectedEmployees = employees.filter((employee) => selected.includes(employee.id));

  if (!ready) return <Loading />;

  const applyBulk = async () => {
    const patch = {};
    if (bulk.status) patch.status = bulk.status;
    if (bulk.department) patch.department = bulk.department;
    if (!Object.keys(patch).length || !selectedEmployees.length) return;
    setBusy(true);
    try {
      for (const employee of selectedEmployees) await save("employees", { ...employee, ...patch });
      await logActivity(`${selectedEmployees.length} employee${selectedEmployees.length === 1 ? "" : "s"} updated`, "employee");
      setBulk({ status: "", department: "" });
      clear();
    } finally {
      setBusy(false);
    }
  };

  const downloadZip = async () => {
    if (!selectedEmployees.length) return;
    setBusy(true);
    try {
      const count = await downloadPayslipsZip({ employees: selectedEmployees, runs: payrollRuns, settings });
      if (!count) {
        toast.error("No payslips found for the selected employees");
        return;
      }
      toast.success(`${count} payslip${count === 1 ? "" : "s"} downloaded as ZIP`);
      await logActivity(`${count} payslips downloaded as ZIP`, "payroll");
    } finally {
      setBusy(false);
    }
  };

  const bulkDelete = async () => {
    const count = selectedEmployees.length;
    if (!count) return;
    if (
      typeof window !== "undefined" &&
      !window.confirm(`Delete ${count} employee${count === 1 ? "" : "s"}? Payslips and requests stay in history.`)
    )
      return;
    setBusy(true);
    try {
      for (const employee of selectedEmployees) await removeRecord("employees", employee.id);
      await logActivity(`${count} employee${count === 1 ? "" : "s"} removed`, "employee");
      clear();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6 neo-rise">
      <PageHeader
        eyebrow="People"
        title="Employees"
        description="Personal details, contracts and salary. Everything a payroll run needs."
      >
        <button type="button" onClick={() => setImportOpen(true)} className="neo-btn px-5 py-3 text-sm font-semibold">
          <Upload className="h-4 w-4" /> Import CSV
        </button>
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
        <SelectionBar
          count={selected.length}
          total={filtered.length}
          onSelectAll={() => selectAll(filtered.map((employee) => employee.id))}
          onClear={clear}
        >
          <Select
            value={bulk.status}
            onChange={(event) => setBulk((prev) => ({ ...prev, status: event.target.value }))}
            className="w-full py-1.5 text-[11px] sm:w-32"
          >
            <option value="">Status: no change</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </Select>
          <Select
            value={bulk.department}
            onChange={(event) => setBulk((prev) => ({ ...prev, department: event.target.value }))}
            className="w-full py-1.5 text-[11px] sm:w-40"
          >
            <option value="">Department: no change</option>
            {departments.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </Select>
          <button type="button" onClick={downloadZip} disabled={busy} className="neo-btn px-3 py-1.5 text-[11px] font-semibold">
            <FileText className="h-3 w-3" /> {busy ? "Preparing…" : "Payslips (ZIP)"}
          </button>
          <button type="button" onClick={applyBulk} disabled={busy} className="neo-btn px-3 py-1.5 text-[11px] font-semibold">
            Update
          </button>
          <button
            type="button"
            onClick={bulkDelete}
            disabled={busy}
            className="neo-btn px-3 py-1.5 text-[11px] font-semibold text-[color:var(--neo-danger)]"
          >
            <Trash2 className="h-3 w-3" /> Delete
          </button>
        </SelectionBar>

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
                <li key={employee.id} className="flex items-center gap-1 rounded-2xl transition-colors hover:bg-white/50">
                  <label className="grid h-9 w-9 shrink-0 place-items-center">
                    <input
                      type="checkbox"
                      checked={isSelected(employee.id)}
                      onChange={() => toggle(employee.id)}
                      aria-label={`Select ${fullName(employee)}`}
                      className="h-4 w-4 rounded accent-[#4c63d2]"
                    />
                  </label>
                  <Link
                    to="/employees/$employeeId"
                    params={{ employeeId: employee.id }}
                    className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl px-2 py-3"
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
      <ImportEmployeesDialog open={importOpen} onOpenChange={setImportOpen} />
    </div>
  );
}