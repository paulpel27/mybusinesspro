import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/neo/Inputs";
import { useData } from "@/lib/DataContext";
import { tasksOf } from "@/lib/projects";
import { fullName } from "@/lib/format";
import { todayIso } from "@/lib/accounting";

export default function TimeEntryDialog({ open, onOpenChange, defaultProjectId }) {
  const { projects, projectTasks, employees, save, logActivity } = useData();
  const [form, setForm] = useState({ projectId: "", taskId: "", employeeName: "", date: "", hours: "1", note: "", billable: true });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError("");
    setForm({
      projectId: defaultProjectId || projects[0]?.id || "",
      taskId: "",
      employeeName: employees[0] ? fullName(employees[0]) : "",
      date: todayIso(),
      hours: "1",
      note: "",
      billable: true,
    });
  }, [open, defaultProjectId, projects, employees]);

  const set = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));
  const tasks = tasksOf(projectTasks, form.projectId);

  const submit = async (event) => {
    event.preventDefault();
    const hours = Number(form.hours);
    if (!form.projectId) {
      setError("Pick the project you worked on.");
      return;
    }
    if (!(hours > 0)) {
      setError("Enter the hours you worked.");
      return;
    }
    setSaving(true);
    try {
      await save("projectTimeEntries", {
        projectId: form.projectId,
        taskId: form.taskId,
        employeeName: form.employeeName,
        date: form.date || todayIso(),
        hours,
        note: form.note,
        billable: form.billable,
      });
      await logActivity(`Logged ${hours} hours on ${projects.find((row) => row.id === form.projectId)?.name || "a project"}`, "project");
      onOpenChange(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="neo-panel neo-scroll max-h-[92dvh] overflow-y-auto border-0 p-6 sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl">Log hours</DialogTitle>
          <DialogDescription className="text-xs text-[color:var(--neo-ink-soft)]">
            Hours times the project's hourly rate count against its budget.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Project">
              <Select value={form.projectId} onChange={(event) => setForm((prev) => ({ ...prev, projectId: event.target.value, taskId: "" }))}>
                <option value="">Select a project</option>
                {projects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.code ? `${project.code} · ` : ""}
                    {project.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Task">
              <Select value={form.taskId} onChange={set("taskId")}>
                <option value="">No specific task</option>
                {tasks.map((task) => (
                  <option key={task.id} value={task.id}>
                    {task.title}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Team member">
              <Select value={form.employeeName} onChange={set("employeeName")}>
                <option value="">Unassigned</option>
                {employees.map((employee) => (
                  <option key={employee.id} value={fullName(employee)}>
                    {fullName(employee)}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Date">
              <Input type="date" value={form.date} onChange={set("date")} />
            </Field>
            <Field label="Hours">
              <Input type="number" step="0.25" min="0" value={form.hours} onChange={set("hours")} required />
            </Field>
            <Field label="Billable">
              <Select
                value={form.billable ? "yes" : "no"}
                onChange={(event) => setForm((prev) => ({ ...prev, billable: event.target.value === "yes" }))}
              >
                <option value="yes">Billable</option>
                <option value="no">Not billable</option>
              </Select>
            </Field>
            <Field label="Note" className="sm:col-span-2">
              <Textarea value={form.note} onChange={set("note")} placeholder="What did you work on?" />
            </Field>
          </div>

          {error ? <p className="text-xs font-medium text-[color:var(--neo-danger)]">{error}</p> : null}

          <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:justify-end">
            <button type="button" onClick={() => onOpenChange(false)} className="neo-btn px-5 py-2.5 text-sm font-semibold">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="neo-btn neo-btn-accent px-6 py-2.5 text-sm font-semibold">
              {saving ? "Saving…" : "Log hours"}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}