import { useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowLeft, Clock, FolderKanban, ListChecks, Pencil, Plus, Trash2 } from "lucide-react";
import PageHeader from "@/components/neo/PageHeader";
import Section from "@/components/neo/Section";
import Stat from "@/components/neo/Stat";
import Badge from "@/components/neo/Badge";
import Loading from "@/components/neo/Loading";
import EmptyState from "@/components/neo/EmptyState";
import ProjectDialog from "@/components/projects/ProjectDialog";
import TaskDialog from "@/components/projects/TaskDialog";
import TimeEntryDialog from "@/components/projects/TimeEntryDialog";
import { useData } from "@/lib/DataContext";
import {
  PROJECT_STATUSES,
  TASK_PRIORITIES,
  TASK_STATUSES,
  budgetSpent,
  budgetUsedPercent,
  hoursForProject,
  isOverBudget,
  isOverdueTask,
  projectProgress,
  sortTasks,
  tasksOf,
} from "@/lib/projects";
import { formatDate, formatEUR, formatNumber } from "@/lib/format";
import { todayIso } from "@/lib/accounting";

export const Route = createFileRoute("/_authed/projects/$projectId")({ component: ProjectDetail });

function ProjectDetail() {
  const { projectId } = Route.useParams();
  const { projects, projectTasks, projectTimeEntries, save, removeRecord, logActivity, ready } = useData();
  const [editOpen, setEditOpen] = useState(false);
  const [taskOpen, setTaskOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [timeOpen, setTimeOpen] = useState(false);

  if (!ready) return <Loading />;

  const project = projects.find((row) => row.id === projectId);
  if (!project) {
    return (
      <Section title="Project not found">
        <EmptyState
          icon={FolderKanban}
          title="This project no longer exists"
          description="It may have been deleted. Open the project list to pick another one."
          action={
            <Link to="/projects" className="neo-btn px-4 py-2 text-xs font-semibold">
              Back to projects
            </Link>
          }
        />
      </Section>
    );
  }

  const today = todayIso();
  const tasks = sortTasks(tasksOf(projectTasks, project.id));
  const entries = projectTimeEntries.filter((entry) => entry.projectId === project.id);
  const progress = projectProgress(tasks);
  const hours = hoursForProject(projectTimeEntries, project.id);
  const spent = budgetSpent(project, projectTimeEntries);
  const used = budgetUsedPercent(project, projectTimeEntries);
  const over = isOverBudget(project, projectTimeEntries);
  const budget = Number(project.budget) || 0;

  const changeStatus = async (task, status) => {
    await save("projectTasks", { ...task, status, completedAt: status === "done" ? new Date().toISOString() : null });
  };

  const removeTask = async (task) => {
    if (typeof window !== "undefined" && !window.confirm(`Delete task “${task.title}”? Logged hours stay in the history.`)) return;
    await removeRecord("projectTasks", task.id);
    await logActivity(`Deleted task ${task.title}`, "project");
  };

  const removeEntry = async (entry) => {
    if (typeof window !== "undefined" && !window.confirm(`Delete the ${formatNumber(entry.hours, 2)} hours of ${formatDate(entry.date)}?`)) return;
    await removeRecord("projectTimeEntries", entry.id);
    await logActivity(`Removed hours from ${project.name}`, "project");
  };

  return (
    <div className="space-y-6 neo-rise">
      <Link to="/projects" className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[color:var(--neo-ink-soft)]">
        <ArrowLeft className="h-3.5 w-3.5" /> All projects
      </Link>

      <PageHeader
        eyebrow={`${project.code || "Project"} · ${project.clientName || "Internal"}`}
        title={project.name}
        description={project.description || "No description yet."}
      >
        <button type="button" onClick={() => setEditOpen(true)} className="neo-btn px-4 py-2.5 text-sm font-semibold">
          <Pencil className="h-4 w-4" /> Edit
        </button>
        <button type="button" onClick={() => setTimeOpen(true)} className="neo-btn px-4 py-2.5 text-sm font-semibold">
          <Clock className="h-4 w-4" /> Log hours
        </button>
        <button type="button" onClick={() => setTaskOpen(true)} className="neo-btn neo-btn-accent px-5 py-2.5 text-sm font-semibold">
          <Plus className="h-4 w-4" /> New task
        </button>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Progress" value={`${progress}%`} hint={`${tasks.filter((task) => task.status === "done").length} of ${tasks.length} tasks done`} icon={ListChecks} tone="accent" />
        <Stat label="Hours logged" value={formatNumber(hours, 2)} hint={`${entries.length} entries`} icon={Clock} tone="ok" />
        <Stat label="Budget used" value={formatEUR(spent)} hint={budget ? `of ${formatEUR(budget)}` : "No budget set"} tone={over ? "danger" : "warn"} />
        <Stat
          label="Status"
          value={PROJECT_STATUSES[project.status]?.label || project.status}
          hint={`${formatDate(project.startDate, "short")} → ${formatDate(project.endDate, "short")}`}
          tone="neutral"
        />
      </div>

      <Section title="Budget" description={`Logged hours times the hourly rate of ${formatEUR(project.hourlyRate, 2)}.`}>
        <div className="flex items-baseline justify-between text-xs">
          <span className="text-[color:var(--neo-ink-soft)]">
            {formatEUR(spent)} spent{budget ? ` of ${formatEUR(budget)}` : ""}
          </span>
          <span className={`font-semibold ${over ? "text-[color:var(--neo-danger)]" : "text-[color:var(--neo-ink)]"}`}>
            {budget ? `${used}%` : "—"}
          </span>
        </div>
        <div className="mt-2 h-2.5 overflow-hidden rounded-full neo-inset-sm">
          <div
            className={`h-full rounded-full ${over ? "bg-[color:var(--neo-danger)]" : "bg-[color:var(--neo-accent)]"}`}
            style={{ width: `${Math.min(100, used)}%` }}
          />
        </div>
        <div className="mt-3 grid gap-2 text-[11px] text-[color:var(--neo-ink-soft)] sm:grid-cols-3">
          <p>
            Manager: <span className="font-semibold text-[color:var(--neo-ink)]">{project.manager || "Unassigned"}</span>
          </p>
          <p>
            Client: <span className="font-semibold text-[color:var(--neo-ink)]">{project.clientName || "Internal"}</span>
          </p>
          <p>
            Deadline: <span className="font-semibold text-[color:var(--neo-ink)]">{formatDate(project.endDate)}</span>
          </p>
        </div>
      </Section>

      <Section title="Tasks" description="Change the status inline; the progress above follows immediately.">
        {tasks.length === 0 ? (
          <EmptyState
            icon={ListChecks}
            title="No tasks yet"
            description="Break the work down into tasks so progress and deadlines stay visible."
            action={
              <button type="button" onClick={() => setTaskOpen(true)} className="neo-btn px-4 py-2 text-xs font-semibold">
                New task
              </button>
            }
          />
        ) : (
          <div className="overflow-x-auto neo-scroll">
            <table className="w-full min-w-[820px] text-sm">
              <thead>
                <tr className="text-[10px] uppercase tracking-[0.12em] text-[color:var(--neo-ink-soft)]">
                  <th className="pb-2 text-left font-semibold">Task</th>
                  <th className="pb-2 text-left font-semibold">Assignee</th>
                  <th className="pb-2 text-left font-semibold">Priority</th>
                  <th className="pb-2 text-left font-semibold">Due</th>
                  <th className="pb-2 text-left font-semibold">Status</th>
                  <th className="pb-2 text-right font-semibold">Est.</th>
                  <th className="pb-2 text-right font-semibold" />
                </tr>
              </thead>
              <tbody>
                {tasks.map((task) => {
                  const overdue = isOverdueTask(task, today);
                  return (
                    <tr key={task.id} className="border-t border-white/60">
                      <td className="py-2.5">
                        <span className="block text-[color:var(--neo-ink)]">{task.title}</span>
                        {task.description ? (
                          <span className="block max-w-[380px] text-[10px] leading-relaxed text-[color:var(--neo-ink-soft)]">{task.description}</span>
                        ) : null}
                      </td>
                      <td className="py-2.5 text-[11px] text-[color:var(--neo-ink-soft)]">{task.assignee || "—"}</td>
                      <td className="py-2.5">
                        <Badge tone={TASK_PRIORITIES[task.priority || "medium"]?.tone || "neutral"}>
                          {TASK_PRIORITIES[task.priority || "medium"]?.label || "Medium"}
                        </Badge>
                      </td>
                      <td className={`py-2.5 text-[11px] ${overdue ? "font-semibold text-[color:var(--neo-danger)]" : "text-[color:var(--neo-ink-soft)]"}`}>
                        {task.dueDate ? formatDate(task.dueDate) : "—"}
                      </td>
                      <td className="py-2.5">
                        <select
                          value={task.status || "todo"}
                          onChange={(event) => changeStatus(task, event.target.value)}
                          className="neo-input w-auto cursor-pointer py-1 text-[11px]"
                        >
                          {Object.entries(TASK_STATUSES).map(([value, meta]) => (
                            <option key={value} value={value}>
                              {meta.label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-2.5 text-right tnum text-[color:var(--neo-ink-soft)]">{formatNumber(task.estimatedHours, 1)}</td>
                      <td className="py-2.5">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setEditingTask(task)}
                            className="neo-btn px-2.5 py-1 text-[10px] font-semibold text-[color:var(--neo-ink-soft)]"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => removeTask(task)}
                            className="neo-btn h-7 w-7 text-[color:var(--neo-danger)]"
                            aria-label="Delete task"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Section>

      <Section
        title="Logged hours"
        description="Hours times the hourly rate count against the budget."
        action={
          <button type="button" onClick={() => setTimeOpen(true)} className="neo-btn px-3 py-1.5 text-[11px] font-semibold">
            <Plus className="h-3 w-3" /> Log hours
          </button>
        }
      >
        {entries.length === 0 ? (
          <EmptyState icon={Clock} title="No hours logged" description="Log the hours you work on this project to follow the budget." />
        ) : (
          <div className="overflow-x-auto neo-scroll">
            <table className="w-full min-w-[680px] text-sm">
              <thead>
                <tr className="text-[10px] uppercase tracking-[0.12em] text-[color:var(--neo-ink-soft)]">
                  <th className="pb-2 text-left font-semibold">Date</th>
                  <th className="pb-2 text-left font-semibold">Team member</th>
                  <th className="pb-2 text-left font-semibold">Task</th>
                  <th className="pb-2 text-left font-semibold">Note</th>
                  <th className="pb-2 text-right font-semibold">Hours</th>
                  <th className="pb-2 text-right font-semibold" />
                </tr>
              </thead>
              <tbody>
                {entries.map((entry) => {
                  const task = projectTasks.find((row) => row.id === entry.taskId);
                  return (
                    <tr key={entry.id} className="border-t border-white/60">
                      <td className="py-2.5 text-[11px] text-[color:var(--neo-ink-soft)]">{formatDate(entry.date)}</td>
                      <td className="py-2.5 text-[color:var(--neo-ink)]">{entry.employeeName || "—"}</td>
                      <td className="py-2.5 text-[11px] text-[color:var(--neo-ink-soft)]">{task?.title || "—"}</td>
                      <td className="py-2.5 text-[11px] text-[color:var(--neo-ink-soft)]">{entry.note || "—"}</td>
                      <td className="py-2.5 text-right font-semibold tnum text-[color:var(--neo-ink)]">
                        {formatNumber(entry.hours, 2)}
                        {entry.billable === false ? <span className="ml-1 text-[10px] font-normal text-[color:var(--neo-ink-soft)]">non-billable</span> : null}
                      </td>
                      <td className="py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => removeEntry(entry)}
                          className="neo-btn h-7 w-7 text-[color:var(--neo-danger)]"
                          aria-label="Delete hours"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Section>

      <ProjectDialog open={editOpen} onOpenChange={setEditOpen} record={project} />
      <TaskDialog open={taskOpen} onOpenChange={setTaskOpen} defaultProjectId={project.id} />
      <TaskDialog open={Boolean(editingTask)} onOpenChange={(value) => setEditingTask(value ? editingTask : null)} record={editingTask} />
      <TimeEntryDialog open={timeOpen} onOpenChange={setTimeOpen} defaultProjectId={project.id} />
    </div>
  );
}