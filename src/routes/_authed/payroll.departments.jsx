import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Banknote, Building2, TrendingUp, Wallet } from "lucide-react";
import PageHeader from "@/components/neo/PageHeader";
import Section from "@/components/neo/Section";
import Stat from "@/components/neo/Stat";
import EmptyState from "@/components/neo/EmptyState";
import Loading from "@/components/neo/Loading";
import { Select } from "@/components/neo/Inputs";
import DepartmentPicker from "@/components/payroll/DepartmentPicker";
import DepartmentSummaryCards from "@/components/payroll/DepartmentSummaryCards";
import DepartmentTrendChart from "@/components/payroll/DepartmentTrendChart";
import DepartmentMonthlyTable from "@/components/payroll/DepartmentMonthlyTable";
import { useData } from "@/lib/DataContext";
import { formatEUR, formatNumber } from "@/lib/format";
import { payrollYears } from "@/lib/payrollReports";
import { DEPARTMENT_METRICS, departmentList, departmentSummary } from "@/lib/departmentReports";

export const Route = createFileRoute("/_authed/payroll/departments")({ component: DepartmentSummariesPage });

function DepartmentSummariesPage() {
  const { payrollRuns, ready } = useData();
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [metric, setMetric] = useState("employerCost");
  const [picked, setPicked] = useState(null);

  if (!ready) return <Loading />;

  const years = payrollYears(payrollRuns);
  const options = departmentList(payrollRuns);
  const fallback = options.slice(0, 3).map((option) => option.name);
  const selected = (picked ?? fallback).filter((name) => options.some((option) => option.name === name));
  const metricOption = DEPARTMENT_METRICS.find((row) => row.key === metric) || DEPARTMENT_METRICS[0];
  const summary = departmentSummary(payrollRuns, year, selected);
  const { totals } = summary;

  const toggle = (name) =>
    setPicked(selected.includes(name) ? selected.filter((item) => item !== name) : [...selected, name]);

  return (
    <div className="space-y-6 neo-rise">
      <PageHeader
        eyebrow="Payroll"
        title="Department summaries"
        description={`Pick the departments you want and compare their costs and payroll trend for ${year}.`}
      >
        <Select value={year} onChange={(event) => setYear(event.target.value)} className="w-28">
          {years.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </Select>
        <Select value={metric} onChange={(event) => setMetric(event.target.value)} className="w-44">
          {DEPARTMENT_METRICS.map((row) => (
            <option key={row.key} value={row.key}>
              {row.label}
            </option>
          ))}
        </Select>
      </PageHeader>

      {options.length === 0 ? (
        <Section>
          <EmptyState
            icon={Building2}
            title="No payslips yet"
            description="Run payroll for a month to build department summaries."
          />
        </Section>
      ) : (
        <>
          <Section
            title="Departments in this report"
            description="Tap a department to include or exclude it. The three largest are selected to start with."
          >
            <DepartmentPicker
              options={options}
              selected={selected}
              onToggle={toggle}
              onSelectAll={() => setPicked(options.map((option) => option.name))}
              onClear={() => setPicked([])}
            />
          </Section>

          {selected.length === 0 ? (
            <Section>
              <EmptyState
                icon={Building2}
                title="Pick at least one department"
                description="Select a department above to see its total costs and monthly trend."
              />
            </Section>
          ) : summary.departments.length === 0 ? (
            <Section>
              <EmptyState
                icon={Building2}
                title={`No payroll in ${year}`}
                description="Choose another year, or run payroll for these departments."
              />
            </Section>
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Stat
                  label="Employer cost"
                  value={formatEUR(totals.employerCost)}
                  hint={`${summary.departments.length} ${
                    summary.departments.length === 1 ? "department" : "departments"
                  } in ${summary.months.length} ${summary.months.length === 1 ? "month" : "months"}`}
                  icon={TrendingUp}
                />
                <Stat
                  label="Gross wages"
                  value={formatEUR(totals.gross)}
                  hint={`${formatNumber(totals.employees)} ${totals.employees === 1 ? "person" : "people"} in this selection`}
                  icon={Wallet}
                />
                <Stat
                  label="Net paid"
                  value={formatEUR(totals.net)}
                  hint="After payroll tax and employee pension"
                  icon={Banknote}
                  tone="ok"
                />
                <Stat
                  label="Average per month"
                  value={formatEUR(totals.averageMonthly)}
                  hint={`Across ${formatNumber(totals.payslips)} payslips`}
                  icon={Building2}
                />
              </div>

              <Section
                title="Summary per department"
                description="Totals for the period, with each department's share of the selected employer cost."
              >
                <DepartmentSummaryCards rows={summary.departments} />
              </Section>

              <Section
                title={`${metricOption.label} per month`}
                description={`One line per department, so each group can be read on its own.`}
              >
                <DepartmentTrendChart
                  months={summary.months}
                  departments={summary.departments}
                  metric={metric}
                  metricLabel={metricOption.label}
                />
              </Section>

              <Section title="Monthly detail" description={`${metricOption.label} per department, month by month.`}>
                <DepartmentMonthlyTable
                  months={summary.months}
                  departments={summary.departments}
                  metric={metric}
                />
              </Section>
            </>
          )}
        </>
      )}
    </div>
  );
}