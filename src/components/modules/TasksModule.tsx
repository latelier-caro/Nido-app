import {
  CheckSquare,
  Pencil,
  Plus,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type {
  FamilyMember,
  HouseholdTask,
  TaskFrequency,
} from '../../types/family';
import { ConfirmDialog, MemberAvatar } from '../common/UIPrimitives';

interface TasksModuleProps {
  members: FamilyMember[];
  tasks: HouseholdTask[];
  activeMember: FamilyMember;
  onToggleTask: (taskId: string) => Promise<void>;
  onSaveTask: (
    task: Omit<HouseholdTask, 'id' | 'familyId'> & { id?: string }
  ) => Promise<void>;
  onDeleteTask: (taskId: string) => Promise<void>;
}

export function TasksModule({
  members,
  tasks,
  activeMember,
  onToggleTask,
  onSaveTask,
  onDeleteTask,
}: TasksModuleProps) {
  const isAdmin = activeMember.role === 'admin';
  const [filter, setFilter] = useState<'todas' | 'mias' | 'diaria' | 'semanal'>('todas');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<HouseholdTask | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<HouseholdTask | null>(null);

  const [title, setTitle] = useState('');
  const [frequency, setFrequency] = useState<TaskFrequency>('diaria');
  const [assignedToId, setAssignedToId] = useState(members[0]?.id || '');
  const [dueLabel, setDueLabel] = useState('');

  const getMember = (id: string) => members.find((m) => m.id === id) || null;

  const filteredTasks = tasks
    .filter((t) => {
      if (filter === 'mias') return t.assignedToId === activeMember.id;
      if (filter === 'diaria') return t.frequency === 'diaria';
      if (filter === 'semanal') return t.frequency === 'semanal';
      return true;
    })
    .sort((a, b) => Number(a.completed) - Number(b.completed));

  function openNewForm() {
    setEditing(null);
    setTitle('');
    setFrequency('diaria');
    setAssignedToId(members[0]?.id || '');
    setDueLabel('Hoy');
    setFormOpen(true);
  }

  function openEditForm(task: HouseholdTask) {
    setEditing(task);
    setTitle(task.title);
    setFrequency(task.frequency);
    setAssignedToId(task.assignedToId);
    setDueLabel(task.dueLabel || '');
    setFormOpen(true);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    await onSaveTask({
      id: editing?.id,
      title: title.trim(),
      frequency,
      assignedToId,
      completed: editing?.completed ?? false,
      dueLabel: dueLabel.trim() || undefined,
    });
    setFormOpen(false);
  }

  return (
    <div className="space-y-7">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="nido-title font-display text-3xl sm:text-4xl font-bold text-[#1C2522]">
            Tareas de la Casa
          </h1>
          <p className="nido-body text-base text-[#4B5853] mt-1">
            {isAdmin
              ? 'Tocá cualquier casilla grande para marcar tareas diarias o semanales.'
              : 'Marcá tus tareas asignadas cuando las termines.'}
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={openNewForm}
            className="nido-btn min-h-[50px] px-5 py-3 rounded-2xl bg-[#2D6A4F] hover:bg-[#23543E] text-white font-semibold text-base flex items-center gap-2 self-start sm:self-auto whitespace-nowrap shrink-0"
          >
            <Plus className="w-5 h-5" aria-hidden="true" />
            <span>Agregar tarea</span>
          </button>
        )}
      </div>

      {/* Filtros */}
      <div className="flex flex-wrap gap-2 p-1.5 bg-[#F3EFE6] rounded-2xl w-fit">
        {[
          { id: 'todas', label: 'Todas' },
          { id: 'mias', label: 'Mis tareas' },
          { id: 'diaria', label: 'Diarias' },
          { id: 'semanal', label: 'Semanales' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id as typeof filter)}
            className={`min-h-[44px] px-4 py-2 rounded-xl font-semibold text-sm sm:text-base transition-colors ${
              filter === tab.id
                ? 'bg-white text-[#1C2522] shadow-xs'
                : 'text-[#4B5853] hover:text-[#1C2522]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {filteredTasks.length === 0 ? (
        <div className="nido-card bg-white rounded-3xl border border-[#E6E1D6] p-8 text-center">
          <p className="nido-subtitle text-xl font-bold text-[#1C2522]">
            No hay tareas en esta categoría
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredTasks.map((task) => {
            const owner = getMember(task.assignedToId);
            const canToggle = isAdmin || task.assignedToId === activeMember.id;

            return (
              <article
                key={task.id}
                className={`nido-card bg-white rounded-3xl border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
                  task.completed
                    ? 'border-[#EFECE4] bg-[#FBF9F5]/80'
                    : 'border-[#E6E1D6]'
                }`}
              >
                <button
                  type="button"
                  disabled={!canToggle}
                  onClick={() => onToggleTask(task.id)}
                  className={`flex-1 min-h-[56px] text-left flex items-center gap-4 ${
                    canToggle ? 'cursor-pointer' : 'cursor-default opacity-85'
                  }`}
                >
                  {task.completed ? (
                    <CheckSquare
                      className="w-8 h-8 text-[#2D6A4F] shrink-0"
                      aria-hidden="true"
                    />
                  ) : (
                    <Square
                      className="w-8 h-8 text-[#4B5853] shrink-0"
                      aria-hidden="true"
                    />
                  )}

                  <div className="flex-1 min-w-0">
                    <h2
                      className={`nido-subtitle text-lg sm:text-xl font-bold ${
                        task.completed
                          ? 'line-through text-[#4B5853]'
                          : 'text-[#1C2522]'
                      }`}
                    >
                      {task.title}
                    </h2>
                    <div className="flex flex-wrap items-center gap-2 mt-1 text-sm text-[#4B5853]">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[#1C2522]">
                        <MemberAvatar member={owner} size="sm" />
                        <span>{owner?.name || 'Familia'}</span>
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {task.frequency === 'diaria' ? 'Diaria' : 'Semanal'}
                      </span>
                      {task.dueLabel && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{task.dueLabel}</span>
                        </>
                      )}
                    </div>
                  </div>
                </button>

                {isAdmin && (
                  <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                    <button
                      type="button"
                      onClick={() => openEditForm(task)}
                      className="min-h-[44px] px-4 py-2 rounded-xl border border-[#D4CEC2] bg-[#FBF9F5] hover:bg-[#F3EFE6] text-[#1C2522] font-semibold text-sm flex items-center gap-1.5"
                    >
                      <Pencil className="w-4 h-4" aria-hidden="true" />
                      <span>Editar</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(task)}
                      className="min-h-[44px] px-4 py-2 rounded-xl border border-[#F5C2BE] bg-[#FEF3F2] hover:bg-[#FDE4E1] text-[#B42318] font-semibold text-sm flex items-center gap-1.5"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                      <span>Eliminar</span>
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Modal Agregar / Editar Tarea */}
      {formOpen && isAdmin && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="task-form-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1C2522]/45 backdrop-blur-xs"
        >
          <div className="w-full max-w-md bg-white rounded-3xl border border-[#E6E1D6] p-6 sm:p-7 shadow-xl">
            <div className="flex items-center justify-between pb-4 border-b border-[#E6E1D6]">
              <h2 id="task-form-title" className="text-2xl font-bold text-[#1C2522]">
                {editing ? 'Editar tarea' : 'Nueva tarea de la casa'}
              </h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="min-h-[44px] px-3 py-2 rounded-xl bg-[#F3EFE6] text-[#1C2522] font-semibold text-sm flex items-center gap-1"
              >
                <X className="w-4 h-4" aria-hidden="true" />
                <span>Cerrar</span>
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label className="block text-base font-semibold text-[#1C2522] mb-1.5">
                  Descripción de la tarea
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ej. Sacar la basura o regar las plantas"
                  className="w-full min-h-[50px] px-4 py-2.5 rounded-2xl border border-[#D4CEC2] bg-[#FBF9F5] text-base"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-base font-semibold text-[#1C2522] mb-1.5">
                    ¿Quién se encarga?
                  </label>
                  <select
                    value={assignedToId}
                    onChange={(e) => setAssignedToId(e.target.value)}
                    className="w-full min-h-[50px] px-4 py-2.5 rounded-2xl border border-[#D4CEC2] bg-[#FBF9F5] text-base"
                  >
                    {members.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} ({m.relation})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-base font-semibold text-[#1C2522] mb-1.5">
                    Frecuencia
                  </label>
                  <select
                    value={frequency}
                    onChange={(e) => setFrequency(e.target.value as TaskFrequency)}
                    className="w-full min-h-[50px] px-4 py-2.5 rounded-2xl border border-[#D4CEC2] bg-[#FBF9F5] text-base"
                  >
                    <option value="diaria">Diaria</option>
                    <option value="semanal">Semanal</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-base font-semibold text-[#1C2522] mb-1.5">
                  Momento sugerido (opcional)
                </label>
                <input
                  type="text"
                  value={dueLabel}
                  onChange={(e) => setDueLabel(e.target.value)}
                  placeholder="Ej. Hoy antes de las 20:00 hs"
                  className="w-full min-h-[50px] px-4 py-2.5 rounded-2xl border border-[#D4CEC2] bg-[#FBF9F5] text-base"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="min-h-[48px] px-5 py-2.5 rounded-2xl border border-[#D4CEC2] bg-[#FBF9F5] font-semibold text-base"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="min-h-[48px] px-6 py-2.5 rounded-2xl bg-[#2D6A4F] hover:bg-[#23543E] text-white font-semibold text-base"
                >
                  Guardar tarea
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmDelete !== null}
        title="¿Eliminar esta tarea?"
        description={`Se quitará "${confirmDelete?.title}" de la lista de tareas de la casa.`}
        onCancel={() => setConfirmDelete(null)}
        onConfirm={async () => {
          if (confirmDelete) {
            await onDeleteTask(confirmDelete.id);
            setConfirmDelete(null);
          }
        }}
      />
    </div>
  );
}
