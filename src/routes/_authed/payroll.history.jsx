import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Banknote, CalendarRange, Wallet } from "lucide-react";
import PageHeader from "@/components/neo/PageHeader";
import Section from "@/components/neo/Section";
import Stat from "@/components/neo/Stat";
import EmptyState from "@/components/neo/EmptyState";
import Loading from "@/components/neo/Loading";
import { Select } from "@/components/neo/Inputs";
import DateRangeFilter from "@/components/filters/DateRangeFilter";
import SalaryHistoryTable from "@/components/payroll/SalaryHistoryTable";
import { useData } from "@/lib/DataContext";
import { formatEUR, formatNumber } from "@/lib/format";
import { historyEmployees, salaryHistory } from "@/lib/salaryHistory";
import { inPeriodRange } from "@/lib/periodFilter";

export const Route = createFileRoute("/_authed/payroll/history")({
  component: SalaryHistoryPage,
  head: () => ({ meta: [{ title: "Salary history" }] }),
});

function SalaryHistoryPage() {
  const { payrollRuns, ready } = useData();
  const [picked, setPicked] = useState("");
  const [range, setRange] = useState({ from: "", to: "" });

  if (!ready) return <Loading />;

  const employees = historyEmployees(payrollRuns);
  const employeeId = picked || employees[0]?.id || "";
  const employee = employees.find((row) => row.id === employeeId);
  const rows = employeeId ? salaryHistory(payrollRuns, employeeId) : [];
  const visibleRows = rows.filter((row) => inPeriodRange(row.period, range.from, range.to));
  const latest = visibleRows[visibleRows.length - 1];
  const first = visibleRows[0];

  return (
    <div className="space-y-6 neo-rise">
      <PageHeader
        eyebrow="Payroll"
        title="Salary history"
        description="Every monthly payment for one employee, with the change in gross pay, payroll tax and pension contribution against the month before."
      >
        {employees.length ? (
          <Select value={employeeId} onChange={(event) => setPicked(event.target.value)} className="w-56">
            {employees.map((row) => (
              <option key={row.id} value={row.id}>
                {row.name}
              </option>
            ))}
          </Select>
        ) : null}
        {employees.length ? <DateRangeFilter from={range.from} to={range.to} onChange={setRange} mode="month" /> : null}
      </PageHeader>

      {employees.length === 0 ? (
        <Section>
          <EmptyState
            icon={Wallet}
            title="No payslips yet"
            description="Run payroll for a month and every employee's salary history appears here."
          />
        </Section>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <Stat
              label="Latest gross"
              value={formatEUR(latest?.gross)}
              hint={employee?.department || employee?.functionTitle || "Gross salary per month"}
              icon={Wallet}
            />
            <Stat
              label="Latest net"
              value={formatEUR(latest?.net)}
              hint="After payroll tax and employee pension"
              icon={Banknote}
              tone="ok"
            />
            <Stat
              label="Months on record"
              value={formatNumber(visibleRows.length, 0)}
              hint={first ? `From ${first.period} to ${latest.period}` : "No payroll in this period"}
              icon={CalendarRange}
            />
          </div>

          <Section
            title={employee?.name || "Salary history"}
            description={`${employee?.functionTitle || "Employee"}${
              employee?.department ? ` · ${employee.department}` : ""
            } · ${formatNumber(visibleRows.length, 0)} ${visibleRows.length === 1 ? "month" : "months"} of payroll`}
            >
            {visibleRows.length ? (
            <SalaryHistoryTable rows={visibleRows} />
            ) : (
            <EmptyState icon={Wallet} title="No months in this period" description="Widen the period to see this employee's payslips." />
            )}
          </Section>
        </>
      )}
    </div>
  );
}