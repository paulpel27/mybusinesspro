import { Suspense, lazy, useState } from "react";
import { ClientOnly, createFileRoute } from "@tanstack/react-router";
import { ListChecks, Plus } from "lucide-react";
import PageHeader from "@/components/neo/PageHeader";
import Section from "@/components/neo/Section";
import Stat from "@/components/neo/Stat";
import Loading from "@/components/neo/Loading";
import EmptyState from "@/components/neo/EmptyState";
import TaskDialog from "@/components/projects/TaskDialog";
import { useData } from "@/lib/DataContext";
import { isOverdueTask, projectBoard, tasksDueSoon } from "@/lib/projects";
import { formatNumber } from "@/lib/format";
import { todayIso } from "@/lib/accounting";

// The drag-and-drop library only runs in the browser, so the board loads on the client.
const KanbanBoard = lazy(() => import("@/components/projects/KanbanBoard"));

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

  const moveTask = async (taskId, status) => {
    const task = projectTasks.find((row) => row.id === taskId);
    if (!task || (task.status || "todo") === status) return;
    await save("projectTasks", {
      ...task,
      status,
      completedAt: status === "done" ? new Date().toISOString() : null,
    });
  };

  return (
    <div className="space-y-6 neo-rise">
      <PageHeader
        eyebrow="Project management"
        title="Task board"
        description="Drag a card to another column to change its status. Every task across all projects, sorted on priority."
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
        <ClientOnly fallback={<Loading label="Loading board…" />}>
          <Suspense fallback={<Loading label="Loading board…" />}>
            <KanbanBoard
              columns={board}
              onMove={moveTask}
              onEdit={setEditing}
              projectName={projectName}
              showProject={projectId === "all"}
              today={today}
            />
          </Suspense>
        </ClientOnly>
      )}

      <TaskDialog open={dialogOpen} onOpenChange={setDialogOpen} defaultProjectId={projectId === "all" ? undefined : projectId} />
      <TaskDialog open={Boolean(editing)} onOpenChange={(value) => setEditing(value ? editing : null)} record={editing} />
    </div>
  );
}