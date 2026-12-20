import { DragDropContext, Draggable, Droppable } from "@hello-pangea/dnd";
import { GripVertical } from "lucide-react";
import Badge from "@/components/neo/Badge";
import { TASK_PRIORITIES } from "@/lib/projects";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

const DOT = {
  todo: "bg-[#9aa4b6]",
  in_progress: "bg-[#4c63d2]",
  review: "bg-[#c4832a]",
  done: "bg-[#2f9e7a]",
};

// Kanban board: every column is a droppable status, every card a draggable task.
// Dropping a card in another column hands the new status to onMove.
export default function KanbanBoard({ columns, onMove, onEdit, projectName, showProject, today }) {
  const handleDragEnd = (result) => {
    const { source, destination, draggableId } = result;
    if (!destination) return;
    if (destination.droppableId === source.droppableId) return;
    onMove(draggableId, destination.droppableId);
  };

  return (
    <DragDropContext onDragEnd={handleDragEnd}>
      <div className="flex snap-x gap-3 overflow-x-auto neo-scroll pb-2 lg:grid lg:grid-cols-4 lg:gap-4 lg:overflow-visible">
        {columns.map((column) => (
          <div key={column.status} className="min-w-[268px] flex-1 snap-start lg:min-w-0">
            <div className="flex h-full flex-col rounded-3xl neo-inset-sm p-3">
              <div className="flex items-center justify-between gap-2 px-1">
                <div className="flex min-w-0 items-center gap-2">
                  <span className={cn("h-2 w-2 shrink-0 rounded-full", DOT[column.status] || DOT.todo)} />
                  <p className="truncate font-heading text-[13px] font-semibold text-[color:var(--neo-ink)]">{column.label}</p>
                </div>
                <span className="rounded-full bg-[color:var(--neo-bg)] px-2 py-0.5 text-[10px] font-semibold tnum text-[color:var(--neo-ink-soft)]">
                  {column.tasks.length}
                </span>
              </div>

              <Droppable droppableId={column.status}>
                {(provided, snapshot) => (
                  <div
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                    className={cn(
                      "mt-3 flex min-h-[140px] flex-1 flex-col gap-2 rounded-2xl transition-colors",
                      snapshot.isDraggingOver && "bg-[color:var(--neo-bg)]/70 ring-1 ring-[color:var(--neo-accent)]/40"
                    )}
                  >
                    {column.tasks.map((task, index) => {
                      const overdue = Boolean(task.dueDate) && task.dueDate < today && column.status !== "done";
                      return (
                        <Draggable key={task.id} draggableId={task.id} index={index}>
                          {(dragProvided, dragSnapshot) => (
                            <div
                              ref={dragProvided.innerRef}
                              {...dragProvided.draggableProps}
                              {...dragProvided.dragHandleProps}
                              className={cn(
                                "cursor-grab rounded-2xl neo-panel p-3 active:cursor-grabbing",
                                dragSnapshot.isDragging && "ring-2 ring-[color:var(--neo-accent)]"
                              )}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <p className="min-w-0 flex-1 text-xs font-semibold leading-snug text-[color:var(--neo-ink)]">{task.title}</p>
                                <GripVertical className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[color:var(--neo-ink-soft)]" />
                              </div>

                              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                                <Badge tone={TASK_PRIORITIES[task.priority || "medium"]?.tone || "neutral"}>
                                  {TASK_PRIORITIES[task.priority || "medium"]?.label || "Medium"}
                                </Badge>
                                {showProject ? (
                                  <span className="truncate text-[10px] text-[color:var(--neo-ink-soft)]">{projectName(task.projectId)}</span>
                                ) : null}
                              </div>

                              <p
                                className={cn(
                                  "mt-1.5 text-[10px]",
                                  overdue ? "font-semibold text-[color:var(--neo-danger)]" : "text-[color:var(--neo-ink-soft)]"
                                )}
                              >
                                {task.dueDate ? formatDate(task.dueDate, "short") : "No due date"}
                                {task.assignee ? ` · ${task.assignee}` : ""}
                              </p>

                              <div className="mt-2 flex items-center justify-end">
                                <button
                                  type="button"
                                  onPointerDown={(event) => event.stopPropagation()}
                                  onClick={() => onEdit(task)}
                                  className="neo-btn px-2.5 py-1 text-[10px] font-semibold text-[color:var(--neo-ink-soft)]"
                                >
                                  Edit
                                </button>
                              </div>
                            </div>
                          )}
                        </Draggable>
                      );
                    })}
                    {provided.placeholder}
                    {column.tasks.length === 0 ? (
                      <div className="grid flex-1 place-items-center rounded-2xl px-3 py-6 text-center text-[11px] text-[color:var(--neo-ink-soft)]">
                        Drop a task here
                      </div>
                    ) : null}
                  </div>
                )}
              </Droppable>
            </div>
          </div>
        ))}
      </div>
    </DragDropContext>
  );
}