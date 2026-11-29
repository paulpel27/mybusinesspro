import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Banknote, Building2, PiggyBank, Receipt } from "lucide-react";
import PageHeader from "@/components/neo/PageHeader";
import Section from "@/components/neo/Section";
import Stat from "@/components/neo/Stat";
import EmptyState from "@/components/neo/EmptyState";
import Loading from "@/components/neo/Loading";
import { Select } from "@/components/neo/Inputs";
import DepartmentPicker from "@/components/payroll/DepartmentPicker";
import YearTrendChart from "@/components/payroll/YearTrendChart";
import { useData } from "@/lib/DataContext";
import { formatEUR, formatNumber } from "@/lib/format";
import { payrollYears } from "@/lib/payrollReports";
import { departmentList } from "@/lib/departmentReports";
import { yearPayrollOverview } from "@/lib/payrollYearReport";

export const Route = createFileRoute("/_authed/payroll/dashboard")({ component: PayrollDashboardPage });

const COST_SERIES = [
  { key: "gross", label: "Gross wages", color: "#4c63d2" },
  { key: "social", label: "Employer social security", color: "#d9a44f" },
  { key: "pensionEmployer", label: "Employer pension", color: "#8b6fd6" },
];

const TAX_SERIES = [{ key: "tax", label: "Wage tax", color: "#6d84ee" }];

const PENSION_SERIES = [
  { key: "pensionEmployer", label: "Employer pension", color: "#8b6fd6" },
  { key: "pensionEmployee", label: "Employee pension", color: "#b9a4ea" },
];

function PayrollDashboardPage() {
  const { payrollRuns, ready } = useData();
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [picked, setPicked] = useState(null);

  if (!ready) return <Loading />;

  const years = payrollYears(payrollRuns);
  const options = departmentList(payrollRuns);
  const names = options.map((option) => option.name);
  const selected = (picked ?? names).filter((name) => names.includes(name));
  const overview = yearPayrollOverview(payrollRuns, year, selected);
  const { totals } = overview;

  const toggle = (name) =>
    setPicked(selected.includes(name) ? selected.filter((item) => item !== name) : [...selected, name]);

  return (
    <div className="space-y-6 neo-rise">
      <PageHeader
        eyebrow="Payroll"
        title="Payroll dashboard"
        description={`Payroll cost, wage tax and pension month by month in ${year}, for every department or just the ones you pick.`}
      >
        <Select value={year} onChange={(event) => setYear(event.target.value)} className="w-28">
          {years.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </Select>
      </PageHeader>

      {options.length === 0 ? (
        <Section>
          <EmptyState
            icon={Building2}
            title="No payslips yet"
            description="Run payroll for a month to build the payroll dashboard."
          />
        </Section>
      ) : (
        <>
          <Section
            title="Departments in these graphs"
            description="Tap a department to include or exclude it. Every department is included to start with."
          >
            <DepartmentPicker
              options={options}
              selected={selected}
              onToggle={toggle}
              onSelectAll={() => setPicked(names)}
              onClear={() => setPicked([])}
            />
          </Section>

          {selected.length === 0 ? (
            <Section>
              <EmptyState
                icon={Building2}
                title="Pick at least one department"
                description="Select a department above to see its payroll cost, wage tax and pension."
              />
            </Section>
          ) : totals.payslips === 0 ? (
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
                  label="Payroll cost"
                  value={formatEUR(totals.employerCost)}
                  hint={`${formatNumber(totals.employees)} ${totals.employees === 1 ? "person" : "people"} in ${totals.months} ${
                    totals.months === 1 ? "month" : "months"
                  }`}
                  icon={Banknote}
                />
                <Stat
                  label="Wage tax"
                  value={formatEUR(totals.tax)}
                  hint={totals.gross ? `${formatNumber((totals.tax / totals.gross) * 100, 1)}% of gross wages` : "No gross wages"}
                  icon={Receipt}
                  tone="warn"
                />
                <Stat
                  label="Pension"
                  value={formatEUR(totals.pension)}
                  hint={`${formatEUR(totals.pensionEmployer)} paid by the employer`}
                  icon={PiggyBank}
                  tone="accent"
                />
                <Stat
                  label="Average per month"
                  value={formatEUR(totals.averageMonthly)}
                  hint={`Across ${formatNumber(totals.payslips)} payslips`}
                  icon={Building2}
                  tone="ok"
                />
              </div>

              <Section
                title="Total payroll cost per month"
                description="Gross wages plus employer social security and pension. The three together are the employer cost."
              >
                <YearTrendChart data={overview.months} series={COST_SERIES} variant="stacked-bar" />
              </Section>

              <div className="grid gap-6 lg:grid-cols-2">
                <Section title="Wage tax per month" description="Payroll tax withheld and paid to the tax office.">
                  <YearTrendChart data={overview.months} series={TAX_SERIES} variant="bar" />
                </Section>

                <Section title="Pension per month" description="Employer and employee pension contributions together.">
                  <YearTrendChart data={overview.months} series={PENSION_SERIES} variant="area" />
                </Section>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}