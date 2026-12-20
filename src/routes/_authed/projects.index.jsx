import { useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { CalendarClock, FolderKanban, ListChecks, Plus, Timer } from "lucide-react";
import PageHeader from "@/components/neo/PageHeader";
import Section from "@/components/neo/Section";
import Stat from "@/components/neo/Stat";
import Badge from "@/components/neo/Badge";
import Loading from "@/components/neo/Loading";
import EmptyState from "@/components/neo/EmptyState";
import ProjectDialog from "@/components/projects/ProjectDialog";
import { useData } from "@/lib/DataContext";
import {
  PROJECT_STATUSES,
  budgetSpent,
  budgetUsedPercent,
  hoursForProject,
  isOverBudget,
  projectProgress,
  projectSummary,
  tasksOf,
} from "@/lib/projects";
import { formatDate, formatEUR, formatNumber } from "@/lib/format";
import { todayIso } from "@/lib/accounting";

export const Route = createFileRoute("/_authed/projects/")({ component: ProjectsPage });

function ProjectsPage() {
  const { projects, projectTasks, projectTimeEntries, ready } = useData();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [status, setStatus] = useState("all");

  if (!ready) return <Loading />;

  const today = todayIso();
  const summary = projectSummary({ projects, tasks: projectTasks, entries: projectTimeEntries, today });
  const rows = projects.filter((project) => status === "all" || project.status === status);

  return (
    <div className="space-y-6 neo-rise">
      <PageHeader
        eyebrow="Project management"
        title="Projects"
        description="Client work with its own budget, task board and logged hours."
      >
        <Link to="/projects/tasks" className="neo-btn px-4 py-2.5 text-sm font-semibold">
          <ListChecks className="h-4 w-4" /> All tasks
        </Link>
        <button type="button" onClick={() => setDialogOpen(true)} className="neo-btn neo-btn-accent px-5 py-2.5 text-sm font-semibold">
          <Plus className="h-4 w-4" /> New project
        </button>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Open projects" value={formatNumber(summary.open)} hint={`${summary.projects} in total`} icon={FolderKanban} tone="accent" />
        <Stat label="Open tasks" value={formatNumber(summary.openTasks)} hint={`${summary.overdue} overdue`} icon={ListChecks} tone={summary.overdue ? "danger" : "warn"} />
        <Stat label="Hours this month" value={formatNumber(summary.hoursThisMonth, 2)} hint="Logged on all projects" icon={Timer} tone="ok" />
        <Stat label="Budget" value={formatEUR(summary.budget)} hint="On open projects" icon={CalendarClock} tone="neutral" />
      </div>

      <Section
        title="Project list"
        description="Progress follows the tasks; spent budget follows the logged hours times the hourly rate."
        action={
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setStatus("all")}
              className={
                status === "all" ? "chip chip-accent px-3 py-1.5 text-[11px] font-semibold" : "chip chip-neutral px-3 py-1.5 text-[11px] font-semibold"
              }
            >
              All
            </button>
            {Object.entries(PROJECT_STATUSES).map(([value, meta]) => (
              <button
                key={value}
                type="button"
                onClick={() => setStatus(value)}
                className={
                  status === value
                    ? "chip chip-accent px-3 py-1.5 text-[11px] font-semibold"
                    : "chip chip-neutral px-3 py-1.5 text-[11px] font-semibold"
                }
              >
                {meta.label}
              </button>
            ))}
          </div>
        }
      >
        {rows.length === 0 ? (
          <EmptyState
            icon={FolderKanban}
            title="No projects"
            description="Start a project to plan tasks, log hours and keep an eye on the budget."
            action={
              <button type="button" onClick={() => setDialogOpen(true)} className="neo-btn px-4 py-2 text-xs font-semibold">
                New project
              </button>
            }
          />
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {rows.map((project) => {
              const tasks = tasksOf(projectTasks, project.id);
              const progress = projectProgress(tasks);
              const spent = budgetSpent(project, projectTimeEntries);
              const used = budgetUsedPercent(project, projectTimeEntries);
              const hours = hoursForProject(projectTimeEntries, project.id);
              const over = isOverBudget(project, projectTimeEntries);
              return (
                <Link
                  key={project.id}
                  to="/projects/$projectId"
                  params={{ projectId: project.id }}
                  className="neo-panel-sm block p-4 transition-all duration-200 hover:-translate-y-0.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[color:var(--neo-ink-soft)]">
                        {project.code || "Project"}
                      </p>
                      <p className="mt-1 truncate font-heading text-sm font-semibold text-[color:var(--neo-ink)]">{project.name}</p>
                      <p className="mt-0.5 truncate text-[11px] text-[color:var(--neo-ink-soft)]">
                        {project.clientName || "Internal"} · {project.manager || "Unassigned"}
                      </p>
                    </div>
                    <Badge tone={PROJECT_STATUSES[project.status]?.tone || "neutral"}>
                      {PROJECT_STATUSES[project.status]?.label || project.status}
                    </Badge>
                  </div>

                  <div className="mt-3">
                    <div className="flex items-baseline justify-between text-[11px] text-[color:var(--neo-ink-soft)]">
                      <span>
                        {tasks.filter((task) => task.status === "done").length}/{tasks.length} tasks
                      </span>
                      <span className="font-semibold text-[color:var(--neo-ink)]">{progress}%</span>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full neo-inset-sm">
                      <div className="h-full rounded-full bg-[color:var(--neo-accent)]" style={{ width: `${progress}%` }} />
                    </div>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2 text-[11px]">
                    <div className="rounded-xl neo-inset-sm px-2.5 py-2">
                      <p className="text-[10px] text-[color:var(--neo-ink-soft)]">Hours</p>
                      <p className="font-semibold tnum text-[color:var(--neo-ink)]">{formatNumber(hours, 2)}</p>
                    </div>
                    <div className="rounded-xl neo-inset-sm px-2.5 py-2">
                      <p className="text-[10px] text-[color:var(--neo-ink-soft)]">Budget used</p>
                      <p className={`font-semibold tnum ${over ? "text-[color:var(--neo-danger)]" : "text-[color:var(--neo-ink)]"}`}>
                        {formatEUR(spent)} {project.budget ? `(${used}%)` : ""}
                      </p>
                    </div>
                  </div>

                  <p className="mt-2.5 text-[10px] text-[color:var(--neo-ink-soft)]">
                    {project.startDate ? formatDate(project.startDate, "short") : "—"} →{" "}
                    {project.endDate ? formatDate(project.endDate, "short") : "—"}
                  </p>
                </Link>
              );
            })}
          </div>
        )}
      </Section>

      <ProjectDialog open={dialogOpen} onOpenChange={setDialogOpen} />
    </div>
  );
}