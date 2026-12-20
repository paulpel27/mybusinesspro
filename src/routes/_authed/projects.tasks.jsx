import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ArrowRight, ListChecks, Plus } from "lucide-react";
import PageHeader from "@/components/neo/PageHeader";
import Section from "@/components/neo/Section";
import Stat from "@/components/neo/Stat";
import Badge from "@/components/neo/Badge";
import Loading from "@/components/neo/Loading";
import EmptyState from "@/components/neo/EmptyState";
import TaskDialog from "@/components/projects/TaskDialog";
import { useData } from "@/lib/DataContext";
import {
  TASK_PRIORITIES,
  TASK_STATUSES,
  TASK_STATUS_ORDER,
  isOverdueTask,
  projectBoard,
  tasksDueSoon,
} from "@/lib/projects";
import { formatDate, formatNumber } from "@/lib/format";
import { todayIso } from "@/lib/accounting";

export const Route = createFileRoute("/_authed/projects/tasks")({ component: TasksPage });

function TasksPage() {
  const { projectTasks, projects, save, ready } = useData();
  const [projectId, setProjectId] = useState("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  if (!ready) return <Loading />;

  const today = todayIso();
  const rows = projectTasks.filter((task) => projectId === "all" || task.projectId === projectId);
  const board = projectBoard(rows);
  const projectName = (id) => projects.find((project) => project.id === id)?.name || "—";

  const advance = async (task) => {
    const index = TASK_STATUS_ORDER.indexOf(task.status || "todo");
    const next = TASK_STATUS_ORDER[index + 1] || "done";
    await save("projectTasks", {
      ...task,
      status: next,
      completedAt: next === "done" ? new Date().toISOString() : null,
    });
  };

  return (
    <div className="space-y-6 neo-rise">
      <PageHeader
        eyebrow="Project management"
        title="Task board"
        description="Every task across all projects, grouped by status and sorted on priority."
      >
        <select value={projectId} onChange={(event) => setProjectId(event.target.value)} className="neo-input w-auto cursor-pointer">
          <option value="all">All projects</option>
          {projects.map((project) => (
            <option key={project.id} value={project.id}>
              {project.code ? `${project.code} · ` : ""}
              {project.name}
            </option>
          ))}
        </select>
        <button type="button" onClick={() => setDialogOpen(true)} className="neo-btn neo-btn-accent px-5 py-2.5 text-sm font-semibold">
          <Plus className="h-4 w-4" /> New task
        </button>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Open tasks" value={formatNumber(rows.filter((task) => task.status !== "done").length)} hint="Not done yet" icon={ListChecks} tone="accent" />
        <Stat
          label="Overdue"
          value={formatNumber(rows.filter((task) => isOverdueTask(task, today)).length)}
          hint="Due date has passed"
          tone="danger"
        />
        <Stat label="Due in 14 days" value={formatNumber(tasksDueSoon(rows, today, 14).length)} hint="Coming up" tone="warn" />
      </div>

      {rows.length === 0 ? (
        <Section title="Task board">
          <EmptyState
            icon={ListChecks}
            title="No tasks"
            description="Add a task to a project to start planning the work."
            action={
              <button type="button" onClick={() => setDialogOpen(true)} className="neo-btn px-4 py-2 text-xs font-semibold">
                New task
              </button>
            }
          />
        </Section>
      ) : (
        <div className="grid gap-4 lg:grid-cols-4">
          {board.map((column) => (
            <Section key={column.status} title={column.label} description={`${column.tasks.length} task(s)`}>
              {column.tasks.length === 0 ? (
                <p className="py-6 text-center text-[11px] text-[color:var(--neo-ink-soft)]">Nothing here.</p>
              ) : (
                <ul className="space-y-2">
                  {column.tasks.map((task) => {
                    const overdue = isOverdueTask(task, today);
                    return (
                      <li key={task.id} className="rounded-2xl neo-inset-sm p-3">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-xs font-semibold leading-snug text-[color:var(--neo-ink)]">{task.title}</p>
                          <Badge tone={TASK_PRIORITIES[task.priority || "medium"]?.tone || "neutral"}>
                            {TASK_PRIORITIES[task.priority || "medium"]?.label || "Medium"}
                          </Badge>
                        </div>
                        <p className="mt-1 truncate text-[10px] text-[color:var(--neo-ink-soft)]">{projectName(task.projectId)}</p>
                        <p className={`mt-1.5 text-[10px] ${overdue ? "font-semibold text-[color:var(--neo-danger)]" : "text-[color:var(--neo-ink-soft)]"}`}>
                          {task.dueDate ? formatDate(task.dueDate, "short") : "No due date"}
                          {task.assignee ? ` · ${task.assignee}` : ""}
                        </p>
                        <div className="mt-2 flex items-center gap-1.5">
                          {column.status !== "done" ? (
                            <button
                              type="button"
                              onClick={() => advance(task)}
                              className="neo-btn flex-1 px-2 py-1 text-[10px] font-semibold text-[color:var(--neo-accent)]"
                            >
                              <ArrowRight className="h-3 w-3" /> {TASK_STATUSES[TASK_STATUS_ORDER[TASK_STATUS_ORDER.indexOf(column.status) + 1] || "done"].label}
                            </button>
                          ) : null}
                          <button
                            type="button"
                            onClick={() => setEditing(task)}
                            className="neo-btn px-2 py-1 text-[10px] font-semibold text-[color:var(--neo-ink-soft)]"
                          >
                            Edit
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Section>
          ))}
        </div>
      )}

      <TaskDialog open={dialogOpen} onOpenChange={setDialogOpen} defaultProjectId={projectId === "all" ? undefined : projectId} />
      <TaskDialog open={Boolean(editing)} onOpenChange={(value) => setEditing(value ? editing : null)} record={editing} />
    </div>
  );
}