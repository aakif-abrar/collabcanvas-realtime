import { DndContext, DragOverlay, PointerSensor, useSensor, useSensors, type DragEndEvent, type DragStartEvent } from "@dnd-kit/core";
import { useDroppable } from "@dnd-kit/core";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useState } from "react";
import { Avatar, PriorityBadge } from "@/components/ui";
import type { Board as BoardType, BoardColumn, Card } from "@/types";

function CardTile({ card, onOpen }: { card: Card; onOpen: (card: Card) => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: card.id });
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.4 : 1 }}
      className="rounded-lg border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-700 dark:bg-slate-900"
      {...attributes}
      {...listeners}
    >
      <button type="button" onClick={() => onOpen(card)} className="w-full text-left">
        <p className="text-sm font-medium">{card.title}</p>
        <div className="mt-2 flex items-center justify-between">
          <PriorityBadge priority={card.priority} />
          {card.assignedTo ? <Avatar name={card.assignedTo.name} color={card.assignedTo.avatarColor} size={22} /> : null}
        </div>
      </button>
    </li>
  );
}

function Column({ column, onOpen }: { column: BoardColumn; onOpen: (card: Card) => void }) {
  const { setNodeRef, isOver } = useDroppable({ id: column.id });
  return (
    <section
      ref={setNodeRef}
      className={`flex w-72 shrink-0 flex-col rounded-xl border border-slate-200 bg-slate-100/60 dark:border-slate-800 dark:bg-slate-900/60 ${isOver ? "ring-2 ring-indigo-400" : ""}`}
    >
      <header className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-800">
        <h2 className="text-sm font-semibold">{column.title}</h2>
        <span className="text-xs text-slate-500">{column.cards.length}</span>
      </header>
      <ul className="flex flex-1 flex-col gap-2 p-3">
        {column.cards.map((card) => (
          <CardTile key={card.id} card={card} onOpen={onOpen} />
        ))}
      </ul>
    </section>
  );
}

interface BoardProps {
  board: BoardType;
  onOpenCard: (card: Card) => void;
  onMoveCard: (input: { cardId: string; columnId: string; position: number; version: number }) => void;
}

export function Board({ board, onOpenCard, onMoveCard }: BoardProps) {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));
  const [activeCard, setActiveCard] = useState<Card | null>(null);
  const [mobileColumnId, setMobileColumnId] = useState(board.columns[0]?.id ?? "");

  const allCards = board.columns.flatMap((column) => column.cards);

  function handleDragStart(event: DragStartEvent) {
    setActiveCard(allCards.find((card) => card.id === event.active.id) ?? null);
  }

  function handleDragEnd(event: DragEndEvent) {
    setActiveCard(null);
    const { active, over } = event;
    if (!over) return;

    const card = allCards.find((c) => c.id === active.id);
    if (!card) return;

    const targetColumn = board.columns.find((c) => c.id === over.id) ?? board.columns.find((c) => c.cards.some((cc) => cc.id === over.id));
    if (!targetColumn || targetColumn.id === card.columnId) return;

    onMoveCard({ cardId: card.id, columnId: targetColumn.id, position: targetColumn.cards.length, version: card.version });
  }

  const mobileColumn = board.columns.find((c) => c.id === mobileColumnId) ?? board.columns[0];

  return (
    <>
      {/* Mobile: a column selector rather than an unusable shrunken board. */}
      <div className="md:hidden">
        <label htmlFor="column-select" className="text-sm font-medium">
          Column
        </label>
        <select
          id="column-select"
          value={mobileColumnId}
          onChange={(event) => setMobileColumnId(event.target.value)}
          className="mt-1 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
        >
          {board.columns.map((column) => (
            <option key={column.id} value={column.id}>
              {column.title} ({column.cards.length})
            </option>
          ))}
        </select>
        {mobileColumn ? (
          <ul className="mt-4 flex flex-col gap-2">
            {mobileColumn.cards.map((card) => (
              <li key={card.id} className="rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
                <button type="button" onClick={() => onOpenCard(card)} className="w-full text-left">
                  <p className="text-sm font-medium">{card.title}</p>
                  <div className="mt-2">
                    <PriorityBadge priority={card.priority} />
                  </div>
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      <div className="hidden md:block">
        <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
          <div className="flex gap-4 overflow-x-auto pb-4">
            {board.columns.map((column) => (
              <Column key={column.id} column={column} onOpen={onOpenCard} />
            ))}
          </div>
          <DragOverlay>
            {activeCard ? (
              <div className="rounded-lg border border-indigo-400 bg-white p-3 shadow-lg dark:bg-slate-900">
                <p className="text-sm font-medium">{activeCard.title}</p>
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>
      </div>
    </>
  );
}
