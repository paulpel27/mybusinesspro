import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Banknote, Percent, TrendingUp, Wallet } from "lucide-react";
import PageHeader from "@/components/neo/PageHeader";
import Section from "@/components/neo/Section";
import Stat from "@/components/neo/Stat";
import EmptyState from "@/components/neo/EmptyState";
import Loading from "@/components/neo/Loading";
import { Select } from "@/components/neo/Inputs";
import MonthlyCostChart from "@/components/payroll/MonthlyCostChart";
import TaxSplitChart from "@/components/payroll/TaxSplitChart";
import TaxTrendChart from "@/components/payroll/TaxTrendChart";
import DepartmentCostChart from "@/components/payroll/DepartmentCostChart";
import EmployeeCostTable from "@/components/payroll/EmployeeCostTable";
import TaxDeclarationCard from "@/components/payroll/TaxDeclarationCard";
import { useData } from "@/lib/DataContext";
import { formatEUR, formatPercent } from "@/lib/format";
import { payrollReport, payrollYears } from "@/lib/payrollReports";

export const Route = createFileRoute("/_authed/payroll/reports")({ component: PayrollReportsPage });

function PayrollReportsPage() {
  const { payrollRuns, employees, settings, ready } = useData();
  const [year, setYear] = useState(String(new Date().getFullYear()));

  if (!ready) return <Loading />;

  const years = payrollYears(payrollRuns);
  const report = payrollReport(payrollRuns, year);
  const { totals } = report;
  const hasData = report.months.length > 0;

  return (
    <div className="space-y-6 neo-rise">
      <PageHeader
        eyebrow="Payroll"
        title="Payroll reports"
        description={`Salary costs and tax breakdowns for ${year}.`}
      >
        <Select value={year} onChange={(event) => setYear(event.target.value)} className="w-28">
          {years.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </Select>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat
          label="Gross wages"
          value={formatEUR(totals.gross)}
          hint={`${totals.payslips} payslips across ${totals.runs} runs`}
          icon={Wallet}
        />
        <Stat
          label="Payroll tax"
          value={formatEUR(totals.tax)}
          hint={`${formatPercent(totals.taxRate)} of gross wages`}
          icon={Percent}
          tone="warn"
        />
        <Stat
          label="Net paid"
          value={formatEUR(totals.net)}
          hint="After payroll tax and employee pension"
          icon={Banknote}
          tone="ok"
        />
        <Stat
          label="Employer cost"
          value={formatEUR(totals.employerCost)}
          hint={`${formatPercent(totals.employerLoad)} on top of gross`}
          icon={TrendingUp}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Section
          title="Monthly salary cost"
          description="Gross wages plus employer premiums per payroll month."
          className="lg:col-span-2"
        >
          {hasData ? (
            <MonthlyCostChart months={report.months} />
          ) : (
            <EmptyState title="No payroll in this year" description="Create a payroll run to see the monthly cost build-up." />
          )}
        </Section>

        <Section title="Where the gross goes" description={`Split of ${formatEUR(totals.gross)} in gross wages.`}>
          {hasData ? (
            <TaxSplitChart rows={report.taxSplit} total={totals.gross} />
          ) : (
            <EmptyState title="Nothing to split yet" />
          )}
        </Section>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="Taxes and premiums per month" description="Payroll tax, pension and social premiums stacked.">
          {hasData ? <TaxTrendChart months={report.months} /> : <EmptyState title="No payroll in this year" />}
        </Section>

        <Section title="Cost by department" description="Employer cost including premiums, year to date.">
          {report.byDepartment.length ? (
            <DepartmentCostChart rows={report.byDepartment} />
          ) : (
            <EmptyState title="No payslips to group" />
          )}
        </Section>
      </div>

      <TaxDeclarationCard
        runs={payrollRuns}
        employees={employees}
        settings={settings}
        year={year}
        report={report}
      />

      <Section title="Payroll per employee" description="Year to date, highest employer cost first.">
        {report.byEmployee.length ? (
          <EmployeeCostTable rows={report.byEmployee} />
        ) : (
          <EmptyState icon={Wallet} title="No payslips in this year" description="Run payroll to build up employee totals." />
        )}
      </Section>
    </div>
  );
}