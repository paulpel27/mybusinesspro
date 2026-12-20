// Project management logic: projects, their task boards and logged hours.

export const PROJECT_STATUSES = {
  planning: { label: "Planning", tone: "neutral" },
  active: { label: "Active", tone: "accent" },
  on_hold: { label: "On hold", tone: "warn" },
  completed: { label: "Completed", tone: "ok" },
  cancelled: { label: "Cancelled", tone: "danger" },
};

export const OPEN_PROJECT_STATUSES = ["planning", "active", "on_hold"];

export const TASK_STATUSES = {
  todo: { label: "To do", tone: "neutral" },
  in_progress: { label: "In progress", tone: "accent" },
  review: { label: "Review", tone: "warn" },
  done: { label: "Done", tone: "ok" },
};

export const TASK_STATUS_ORDER = ["todo", "in_progress", "review", "done"];

export const TASK_PRIORITIES = {
  low: { label: "Low", tone: "neutral" },
  medium: { label: "Medium", tone: "accent" },
  high: { label: "High", tone: "warn" },
  urgent: { label: "Urgent", tone: "danger" },
};

export const TASK_PRIORITY_ORDER = ["urgent", "high", "medium", "low"];

export function isOpenProject(project) {
  return OPEN_PROJECT_STATUSES.includes(project.status);
}

export function openProjects(projects) {
  return projects.filter(isOpenProject);
}

export function tasksOf(tasks, projectId) {
  return tasks.filter((task) => task.projectId === projectId);
}

export function isDoneTask(task) {
  return task.status === "done";
}

export function isOverdueTask(task, today) {
  return !isDoneTask(task) && Boolean(task.dueDate) && task.dueDate < today;
}

export function tasksDueSoon(tasks, today, days = 14) {
  const until = new Date(`${today}T00:00:00Z`);
  until.setUTCDate(until.getUTCDate() + days);
  const limit = until.toISOString().slice(0, 10);
  return tasks
    .filter((task) => !isDoneTask(task) && task.dueDate && task.dueDate <= limit)
    .sort((a, b) => String(a.dueDate).localeCompare(String(b.dueDate)));
}

export function taskCounts(tasks) {
  const total = tasks.length;
  const done = tasks.filter(isDoneTask).length;
  return { total, done, open: total - done };
}

export function projectProgress(tasks) {
  const { total, done } = taskCounts(tasks);
  if (!total) return 0;
  return Math.round((done / total) * 100);
}

export function hoursOf(entries) {
  return entries.reduce((sum, entry) => sum + (Number(entry.hours) || 0), 0);
}

export function hoursForProject(entries, projectId) {
  return hoursOf(entries.filter((entry) => entry.projectId === projectId));
}

export function hoursBetween(entries, from, to) {
  return hoursOf(entries.filter((entry) => (!from || entry.date >= from) && (!to || entry.date <= to)));
}

// Spent budget is the logged hours at the project's hourly rate.
export function budgetSpent(project, entries) {
  const rate = Number(project.hourlyRate) || 0;
  return hoursForProject(entries, project.id) * rate;
}

export function budgetUsedPercent(project, entries) {
  const budget = Number(project.budget) || 0;
  if (!budget) return 0;
  return Math.round((budgetSpent(project, entries) / budget) * 100);
}

export function isOverBudget(project, entries) {
  const budget = Number(project.budget) || 0;
  return budget > 0 && budgetSpent(project, entries) > budget;
}

// A task whose status is missing or unknown still belongs on the board, so it
// falls back to the first column instead of disappearing from every column.
function boardStatus(task) {
  return TASK_STATUSES[task.status] ? task.status : "todo";
}

export function projectBoard(tasks) {
  return TASK_STATUS_ORDER.map((status) => ({
    status,
    ...TASK_STATUSES[status],
    tasks: tasks
      .filter((task) => boardStatus(task) === status)
      .sort((a, b) => TASK_PRIORITY_ORDER.indexOf(a.priority || "medium") - TASK_PRIORITY_ORDER.indexOf(b.priority || "medium")),
  }));
}

export function sortTasks(tasks) {
  return [...tasks].sort((a, b) => {
    const priority = TASK_PRIORITY_ORDER.indexOf(a.priority || "medium") - TASK_PRIORITY_ORDER.indexOf(b.priority || "medium");
    if (priority !== 0) return priority;
    return String(a.dueDate || "9999").localeCompare(String(b.dueDate || "9999"));
  });
}

export function projectSummary({ projects, tasks, entries, today }) {
  const open = openProjects(projects);
  const openIds = new Set(open.map((project) => project.id));
  const openTasks = tasks.filter((task) => openIds.has(task.projectId) && !isDoneTask(task));
  const monthStart = `${today.slice(0, 7)}-01`;
  return {
    projects: projects.length,
    open: open.length,
    openTasks: openTasks.length,
    overdue: tasks.filter((task) => isOverdueTask(task, today)).length,
    hoursThisMonth: hoursBetween(entries, monthStart, today),
    budget: open.reduce((sum, project) => sum + (Number(project.budget) || 0), 0),
  };
}