import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/neo/Inputs";
import { useData } from "@/lib/DataContext";
import { TASK_PRIORITIES, TASK_STATUSES } from "@/lib/projects";
import { fullName } from "@/lib/format";

const EMPTY = {
  projectId: "",
  title: "",
  description: "",
  assignee: "",
  status: "todo",
  priority: "medium",
  dueDate: "",
  estimatedHours: "0",
};

export default function TaskDialog({ open, onOpenChange, record, defaultProjectId }) {
  const { projects, employees, save, logActivity } = useData();
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError("");
    if (record) {
      setForm({ ...EMPTY, ...record, estimatedHours: String(record.estimatedHours ?? 0) });
      return;
    }
    setForm({
      ...EMPTY,
      projectId: defaultProjectId || projects[0]?.id || "",
      assignee: employees[0] ? fullName(employees[0]) : "",
    });
  }, [open, record, projects, employees, defaultProjectId]);

  const set = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    if (!form.title.trim()) {
      setError("Describe the task in one line.");
      return;
    }
    if (!form.projectId) {
      setError("Pick the project this task belongs to.");
      return;
    }
    setSaving(true);
    try {
      await save("projectTasks", {
        ...(record || {}),
        ...form,
        title: form.title.trim(),
        estimatedHours: Number(form.estimatedHours) || 0,
        completedAt: form.status === "done" ? record?.completedAt || new Date().toISOString() : null,
      });
      await logActivity(`${record ? "Updated" : "Added"} task ${form.title.trim()}`, "project");
      onOpenChange(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="neo-panel neo-scroll max-h-[92dvh] overflow-y-auto border-0 p-6 sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl">{record ? "Edit task" : "New task"}</DialogTitle>
          <DialogDescription className="text-xs text-[color:var(--neo-ink-soft)]">
            Tasks drive the progress of a project; the board groups them by status.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Task" className="sm:col-span-2">
              <Input value={form.title} onChange={set("title")} placeholder="Import master data" required />
            </Field>
            <Field label="Project">
              <Select value={form.projectId} onChange={set("projectId")}>
                <option value="">Select a project</option>
                {projects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.code ? `${project.code} · ` : ""}
                    {project.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Assignee">
              <Select value={form.assignee} onChange={set("assignee")}>
                <option value="">Unassigned</option>
                {employees.map((employee) => (
                  <option key={employee.id} value={fullName(employee)}>
                    {fullName(employee)}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Status">
              <Select value={form.status} onChange={set("status")}>
                {Object.entries(TASK_STATUSES).map(([value, meta]) => (
                  <option key={value} value={value}>
                    {meta.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Priority">
              <Select value={form.priority} onChange={set("priority")}>
                {Object.entries(TASK_PRIORITIES).map(([value, meta]) => (
                  <option key={value} value={value}>
                    {meta.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Due date">
              <Input type="date" value={form.dueDate || ""} onChange={set("dueDate")} />
            </Field>
            <Field label="Estimated hours">
              <Input type="number" step="0.5" min="0" value={form.estimatedHours} onChange={set("estimatedHours")} />
            </Field>
            <Field label="Description" className="sm:col-span-2">
              <Textarea value={form.description} onChange={set("description")} />
            </Field>
          </div>

          {error ? <p className="text-xs font-medium text-[color:var(--neo-danger)]">{error}</p> : null}

          <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:justify-end">
            <button type="button" onClick={() => onOpenChange(false)} className="neo-btn px-5 py-2.5 text-sm font-semibold">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="neo-btn neo-btn-accent px-6 py-2.5 text-sm font-semibold">
              {saving ? "Saving…" : record ? "Save task" : "Add task"}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}