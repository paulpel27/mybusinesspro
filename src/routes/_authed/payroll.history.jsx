import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Banknote, CalendarRange, Wallet } from "lucide-react";
import PageHeader from "@/components/neo/PageHeader";
import Section from "@/components/neo/Section";
import Stat from "@/components/neo/Stat";
import EmptyState from "@/components/neo/EmptyState";
import Loading from "@/components/neo/Loading";
import { Select } from "@/components/neo/Inputs";
import SalaryHistoryTable from "@/components/payroll/SalaryHistoryTable";
import { useData } from "@/lib/DataContext";
import { formatEUR, formatNumber } from "@/lib/format";
import { historyEmployees, salaryHistory } from "@/lib/salaryHistory";

export const Route = createFileRoute("/_authed/payroll/history")({
  component: SalaryHistoryPage,
  head: () => ({ meta: [{ title: "Salary history" }] }),
});

function SalaryHistoryPage() {
  const { payrollRuns, ready } = useData();
  const [picked, setPicked] = useState("");

  if (!ready) return <Loading />;

  const employees = historyEmployees(payrollRuns);
  const employeeId = picked || employees[0]?.id || "";
  const employee = employees.find((row) => row.id === employeeId);
  const rows = employeeId ? salaryHistory(payrollRuns, employeeId) : [];
  const latest = rows[rows.length - 1];
  const first = rows[0];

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
              value={formatNumber(rows.length, 0)}
              hint={first ? `From ${first.period} to ${latest.period}` : "No payroll yet"}
              icon={CalendarRange}
            />
          </div>

          <Section
            title={employee?.name || "Salary history"}
            description={`${employee?.functionTitle || "Employee"}${
              employee?.department ? ` · ${employee.department}` : ""
            } · ${formatNumber(rows.length, 0)} ${rows.length === 1 ? "month" : "months"} of payroll`}
          >
            {rows.length ? (
              <SalaryHistoryTable rows={rows} />
            ) : (
              <EmptyState icon={Wallet} title="No regular payroll for this employee" description="Only regular monthly runs are shown here." />
            )}
          </Section>
        </>
      )}
    </div>
  );
}