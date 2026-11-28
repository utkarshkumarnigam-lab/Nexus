import React, { useState, useMemo } from 'react';
import {
  DndContext,
  DragOverlay,
  closestCorners,
  PointerSensor,
  KeyboardSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragStartEvent,
  type DragEndEvent,
  type DragOverEvent,
} from '@dnd-kit/core';
import { sortableKeyboardCoordinates, arrayMove } from '@dnd-kit/sortable';
import { useDashboardStore } from '@/stores';
import { KanbanColumn } from './KanbanColumn';
import { KanbanCardOverlay } from './KanbanCard';
import type { KanbanColumn as KanbanColumnType, KanbanFilters, Task, TaskStatus } from '@/types';

const COLUMNS: KanbanColumnType[] = [
  { id: 'todo', title: 'To Do', color: '#6366f1' },
  { id: 'in_progress', title: 'In Progress', color: '#f59e0b' },
  { id: 'review', title: 'In Review', color: '#8b5cf6' },
  { id: 'done', title: 'Completed', color: '#22c55e' },
];

interface KanbanBoardProps {
  filters: KanbanFilters;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
  onCardClick: (id: string) => void;
}

export const KanbanBoard: React.FC<KanbanBoardProps> = ({
  filters,
  onEdit,
  onDelete,
  onCardClick,
}) => {
  const { tasks, updateTask, kanbanOrder, setKanbanOrder } = useDashboardStore();
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 5 } })
  );

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Apply filters to tasks
  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (filters.search && !t.title.toLowerCase().includes(filters.search.toLowerCase())) return false;
      if (filters.projectId !== 'all' && t.projectId !== filters.projectId) return false;
      if (filters.priority !== 'all' && t.priority !== filters.priority) return false;
      if (filters.assigneeId !== 'all' && t.assignee.id !== filters.assigneeId) return false;
      if (filters.overdueOnly) {
        const due = t.dueDate ? new Date(t.dueDate) : null;
        if (due) due.setHours(0, 0, 0, 0);
        if (!due || t.status === 'done' || due >= today) return false;
      }
      return true;
    });
  }, [tasks, filters, today]);

  // Group tasks by status respecting persisted kanban order
  const columnTasks = useMemo(() => {
    const groups: Record<TaskStatus, Task[]> = {
      todo: [],
      in_progress: [],
      review: [],
      done: [],
    };

    // Build lookup
    const byId = new Map(filteredTasks.map((t) => [t.id, t]));

    (Object.keys(groups) as TaskStatus[]).forEach((status) => {
      const orderedIds = kanbanOrder[status];
      // First add tasks that have an explicit order
      const ordered = orderedIds.map((id) => byId.get(id)).filter((t): t is Task => t !== undefined && t.status === status);
      const orderedSet = new Set(ordered.map((t) => t.id));
      // Then add remaining tasks (new tasks not yet in order)
      const remaining = filteredTasks.filter((t) => t.status === status && !orderedSet.has(t.id));
      groups[status] = [...ordered, ...remaining];
    });

    return groups;
  }, [filteredTasks, kanbanOrder]);

  const activeTask = activeTaskId ? tasks.find((t) => t.id === activeTaskId) : null;

  function findColumn(taskId: string): TaskStatus | null {
    for (const col of COLUMNS) {
      if (columnTasks[col.id].some((t) => t.id === taskId)) return col.id;
    }
    return null;
  }

  function handleDragStart(event: DragStartEvent) {
    setActiveTaskId(String(event.active.id));
  }

  function handleDragOver(event: DragOverEvent) {
    const { active, over } = event;
    if (!over) return;

    const activeId = String(active.id);
    const overId = String(over.id);

    const activeCol = findColumn(activeId);
    // over could be a column id or a task id
    const overCol = (COLUMNS.find((c) => c.id === overId)?.id ?? findColumn(overId)) as TaskStatus | null;

    if (!activeCol || !overCol || activeCol === overCol) return;

    // Move task to new column in store (status update)
    updateTask(activeId, { status: overCol });
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    setActiveTaskId(null);
    if (!over) return;

    const activeId = String(active.id);
    const overId = String(over.id);

    // Find which column the task is in now (after potential drag-over status updates)
    const task = tasks.find((t) => t.id === activeId);
    if (!task) return;

    const col = task.status;
    const colTasks = columnTasks[col];
    const colIds = colTasks.map((t) => t.id);

    const oldIndex = colIds.indexOf(activeId);
    const newIndex = colIds.indexOf(overId) !== -1 ? colIds.indexOf(overId) : oldIndex;

    if (oldIndex !== -1 && newIndex !== -1 && oldIndex !== newIndex) {
      const reordered = arrayMove(colIds, oldIndex, newIndex);
      setKanbanOrder(col, reordered);
    }
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
    >
      <div className="flex gap-4 pb-4 overflow-x-auto min-h-0">
        {COLUMNS.map((column) => (
          <KanbanColumn
            key={column.id}
            column={column}
            tasks={columnTasks[column.id]}
            onEdit={onEdit}
            onDelete={onDelete}
            onCardClick={onCardClick}
          />
        ))}
      </div>

      <DragOverlay dropAnimation={{ duration: 150, easing: 'ease-out' }}>
        {activeTask ? <KanbanCardOverlay task={activeTask} /> : null}
      </DragOverlay>
    </DndContext>
  );
};
