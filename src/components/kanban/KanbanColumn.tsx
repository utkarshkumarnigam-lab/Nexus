import React from 'react';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { cn } from '@/utils';
import { KanbanCard } from './KanbanCard';
import type { KanbanColumn as KanbanColumnType, Task } from '@/types';

interface KanbanColumnProps {
  column: KanbanColumnType;
  tasks: Task[];
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
  onCardClick: (id: string) => void;
}

export const KanbanColumn: React.FC<KanbanColumnProps> = ({
  column,
  tasks,
  onEdit,
  onDelete,
  onCardClick,
}) => {
  const { setNodeRef, isOver } = useDroppable({ id: column.id });

  const taskIds = tasks.map((t) => t.id);

  return (
    <div className="flex flex-col min-w-[280px] max-w-[320px] w-full flex-1">
      {/* Column header */}
      <div className="flex items-center gap-2.5 mb-3 px-1">
        <span
          className="w-2.5 h-2.5 rounded-full shrink-0"
          style={{ backgroundColor: column.color }}
        />
        <h3 className="text-sm font-semibold text-[var(--txt)] flex-1">{column.title}</h3>
        <span
          className="text-xs font-semibold px-2 py-0.5 rounded-full text-white"
          style={{ backgroundColor: column.color }}
        >
          {tasks.length}
        </span>
      </div>

      {/* Droppable task list */}
      <div
        ref={setNodeRef}
        className={cn(
          'flex-1 rounded-xl border-2 border-dashed transition-all duration-150 min-h-[120px]',
          'overflow-y-auto max-h-[calc(100vh-280px)] p-2 space-y-2',
          isOver
            ? 'border-[var(--accent)] bg-[var(--accent-s)]'
            : 'border-[var(--border)] bg-[var(--surface-el)]'
        )}
      >
        <SortableContext items={taskIds} strategy={verticalListSortingStrategy}>
          {tasks.map((task) => (
            <KanbanCard
              key={task.id}
              task={task}
              onEdit={onEdit}
              onDelete={onDelete}
              onClick={onCardClick}
            />
          ))}
        </SortableContext>

        {/* Empty state */}
        {tasks.length === 0 && (
          <div className="flex flex-col items-center justify-center py-10 text-center">
            <div
              className="w-8 h-8 rounded-full mb-2 flex items-center justify-center opacity-30"
              style={{ backgroundColor: column.color }}
            />
            <p className="text-xs text-[var(--txt-m)]">Drop tasks here</p>
          </div>
        )}
      </div>
    </div>
  );
};
