import {
  Calendar,
  Car,
  Check,
  CheckCircle2,
  Clock,
  MapPin,
  Pencil,
  Plus,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { addDays, formatIsoDate, getTodayIso } from '../../data/seedData';
import { useNowTick } from '../../hooks/useNowTick';
import type {
  AdultAvailability,
  FamilyMember,
  TimeSlotKey,
  TransportItem,
} from '../../types/family';
import {
  formatShortDayLabel,
  formatSpanishDateLong,
  isDateTimePast,
} from '../../utils/dateUtils';
import {
  ConfirmDialog,
  FinishedHistoryAccordion,
  MemberAvatar,
} from '../common/UIPrimitives';

interface TransportsModuleProps {
  members: FamilyMember[];
  transports: TransportItem[];
  availability: AdultAvailability[];
  activeMember: FamilyMember;
  onClaimTransport: (transportId: string, memberId: string) => Promise<void>;
  onToggleCompleted: (transportId: string) => Promise<void>;
  onSaveTransport: (
    transport: Omit<TransportItem, 'id' | 'familyId'> & { id?: string }
  ) => Promise<void>;
  onDeleteTransport: (transportId: string) => Promise<void>;
  onToggleAvailability: (
    memberId: string,
    date: string,
    slot: TimeSlotKey
  ) => Promise<void>;
}

const SLOT_LABELS: Record<TimeSlotKey, string> = {
  manana: 'Mañana (8–13h)',
  tarde: 'Tarde (13–18h)',
  noche: 'Noche (18–22h)',
};

export function TransportsModule({
  members,
  transports,
  availability,
  activeMember,
  onClaimTransport,
  onToggleCompleted,
  onSaveTransport,
  onDeleteTransport,
  onToggleAvailability,
}: TransportsModuleProps) {
  const isAdmin = activeMember.role === 'admin';
  const now = useNowTick();
  const todayIso = getTodayIso();

  const [filter, setFilter] = useState<'todos' | 'hoy' | 'sin_asignar'>('todos');
  const [selectedAvailDate, setSelectedAvailDate] = useState(todayIso);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<TransportItem | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<TransportItem | null>(null);

  // Estado del formulario
  const [title, setTitle] = useState('');
  const [forMemberId, setForMemberId] = useState(members[0]?.id || '');
  const [assignedToId, setAssignedToId] = useState<string>('');
  const [date, setDate] = useState(todayIso);
  const [time, setTime] = useState('16:30');
  const [slot, setSlot] = useState<TimeSlotKey>('tarde');
  const [location, setLocation] = useState('');
  const [notes, setNotes] = useState('');

  const adults = members.filter((m) => m.role === 'admin');
  const getMember = (id?: string | null) => members.find((m) => m.id === id) || null;

  const availDates = [0, 1, 2, 3, 4].map((offset) =>
    formatIsoDate(addDays(new Date(), offset))
  );

  const filteredTransports = [...transports]
    .filter((t) => {
      if (filter === 'hoy') return t.date === todayIso;
      if (filter === 'sin_asignar') return !t.assignedToId && !t.completed;
      return true;
    })
    .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));

  const activeTransports = filteredTransports.filter(
    (tr) => !isDateTimePast(tr.date, tr.time, now)
  );
  const finishedTransports = filteredTransports
    .filter((tr) => isDateTimePast(tr.date, tr.time, now))
    .reverse();

  function getAvailableAdultsFor(targetDate: string, targetSlot: TimeSlotKey) {
    return adults.filter((adult) => {
      const rec = availability.find(
        (a) => a.memberId === adult.id && a.date === targetDate
      );
      return rec?.slots[targetSlot] === true;
    });
  }

  function openNewForm() {
    setEditing(null);
    setTitle('');
    setForMemberId(members.find((m) => m.role === 'child')?.id || members[0]?.id || '');
    setAssignedToId('');
    setDate(todayIso);
    setTime('16:30');
    setSlot('tarde');
    setLocation('');
    setNotes('');
    setFormOpen(true);
  }

  function openEditForm(item: TransportItem) {
    setEditing(item);
    setTitle(item.title);
    setForMemberId(item.forMemberId);
    setAssignedToId(item.assignedToId || '');
    setDate(item.date);
    setTime(item.time);
    setSlot(item.slot);
    setLocation(item.location);
    setNotes(item.notes || '');
    setFormOpen(true);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!title.trim() || !location.trim()) return;
    await onSaveTransport({
      id: editing?.id,
      title: title.trim(),
      forMemberId,
      assignedToId: assignedToId || null,
      date,
      time,
      slot,
      location: location.trim(),
      notes: notes.trim() || undefined,
      completed: editing?.completed ?? false,
    });
    setFormOpen(false);
  }

  return (
    <div className="space-y-8">
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="nido-title font-display text-3xl sm:text-4xl font-bold text-[#1C2522]">
            Traslados y Disponibilidad
          </h1>
          <p className="nido-body text-base text-[#4B5853] mt-1">
            ¿Quién lleva o busca a cada integrante y en qué horarios pueden los adultos?
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={openNewForm}
            className="nido-btn min-h-[50px] px-5 py-3 rounded-2xl bg-[#2D6A4F] hover:bg-[#23543E] text-white font-semibold text-base flex items-center gap-2 self-start sm:self-auto whitespace-nowrap shrink-0"
          >
            <Plus className="w-5 h-5" aria-hidden="true" />
            <span>Agregar traslado</span>
          </button>
        )}
      </div>

      {/* Filtros claros */}
      <div className="flex flex-wrap gap-2 p-1.5 bg-[#F3EFE6] rounded-2xl w-fit">
        {[
          { id: 'todos', label: 'Todos los traslados' },
          { id: 'hoy', label: 'Solo hoy' },
          { id: 'sin_asignar', label: 'Sin responsable' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id as typeof filter)}
            className={`min-h-[44px] px-4 py-2 rounded-xl font-semibold text-sm sm:text-base transition-colors whitespace-nowrap ${
              filter === tab.id
                ? 'bg-white text-[#1C2522] shadow-xs'
                : 'text-[#4B5853] hover:text-[#1C2522]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Lista de Traslados activos / próximos + Historial colapsable */}
      {(() => {
        const renderTransportCard = (tr: TransportItem, isPast: boolean) => {
          const passenger = getMember(tr.forMemberId);
          const driver = getMember(tr.assignedToId);
          const availableAdults = getAvailableAdultsFor(tr.date, tr.slot);
          const isAttenuated = tr.completed || isPast;

          return (
            <article
              key={tr.id}
              className={`nido-card rounded-3xl border p-6 flex flex-col justify-between gap-4 transition-colors ${
                isAttenuated
                  ? 'bg-[#F7F4ED] border-[#D4CEC2] opacity-90'
                  : 'bg-white border-[#E6E1D6]'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="nido-meta text-sm font-bold text-[#2D6A4F] tabular-nums">
                        {formatSpanishDateLong(tr.date)} · {tr.time} hs
                      </p>
                      {isPast && (
                        <span className="inline-flex items-center gap-1 rounded-lg bg-[#E7E2D8] text-[#3B4440] px-2.5 py-0.5 text-xs font-bold">
                          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Finalizado</span>
                        </span>
                      )}
                    </div>
                    <h2
                      className={`nido-subtitle text-xl font-bold mt-1 ${
                        tr.completed
                          ? 'line-through text-[#4B5853]'
                          : isPast
                          ? 'text-[#3F4A46]'
                          : 'text-[#1C2522]'
                      }`}
                    >
                      {tr.title}
                    </h2>
                  </div>
                  {passenger && (
                    <div className="flex items-center gap-2 shrink-0">
                      <MemberAvatar member={passenger} size="sm" />
                      <span
                        translate="no"
                        className="text-sm font-semibold text-[#4B5853] notranslate"
                      >
                        {passenger.name}
                      </span>
                    </div>
                  )}
                </div>

                <p className="nido-body text-base text-[#4B5853] flex items-start gap-2">
                  <MapPin
                    className="w-5 h-5 shrink-0 mt-0.5 text-[#2B5B84]"
                    aria-hidden="true"
                  />
                  <span>{tr.location}</span>
                </p>

                {tr.notes && (
                  <p className="nido-meta text-sm text-[#4B5853] bg-[#FBF9F5] p-3 rounded-2xl border border-[#EFECE4]">
                    {tr.notes}
                  </p>
                )}
              </div>

              <div className="pt-4 border-t border-[#EFECE4] space-y-3">
                {driver ? (
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <MemberAvatar member={driver} size="sm" />
                      <div>
                        <p className="text-xs font-semibold text-[#4B5853]">
                          Responsable
                        </p>
                        <p className="text-base font-bold text-[#1E4B37]">
                          Se encarga {driver.name}
                        </p>
                      </div>
                    </div>

                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => onToggleCompleted(tr.id)}
                        className={`min-h-[44px] px-4 py-2 rounded-2xl font-semibold text-sm flex items-center gap-1.5 transition-colors ${
                          tr.completed
                            ? 'bg-[#E8F3ED] text-[#1E4B37]'
                            : 'border border-[#D4CEC2] bg-[#FBF9F5] hover:bg-[#F3EFE6] text-[#1C2522]'
                        }`}
                      >
                        <Check className="w-4 h-4" aria-hidden="true" />
                        <span>{tr.completed ? 'Realizado' : 'Marcar listo'}</span>
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {isPast ? (
                      <div className="p-3.5 rounded-2xl bg-[#EFECE4] text-[#4B5853] text-sm font-medium">
                        <p className="font-bold">
                          Horario pasado · Sin responsable asignado
                        </p>
                      </div>
                    ) : (
                      <>
                        <div className="p-3.5 rounded-2xl bg-[#FEF4E6] text-[#7C460B] text-sm font-medium">
                          <p className="font-bold">
                            Todavía sin responsable asignado
                          </p>
                          <p className="mt-0.5">
                            {availableAdults.length > 0
                              ? `Disponibles en este horario (${SLOT_LABELS[tr.slot]}): ${availableAdults
                                  .map((a) => a.name)
                                  .join(', ')}`
                              : `Ningún adulto marcó disponible en ${SLOT_LABELS[tr.slot]} todavía.`}
                          </p>
                        </div>

                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => onClaimTransport(tr.id, activeMember.id)}
                            className="nido-btn w-full min-h-[54px] px-5 py-3 rounded-2xl bg-[#2D6A4F] hover:bg-[#23543E] text-white font-bold text-lg flex items-center justify-center gap-2 transition-colors"
                          >
                            <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
                            <span>Yo me encargo</span>
                          </button>
                        )}
                      </>
                    )}
                  </div>
                )}

                <div className="flex flex-wrap justify-end gap-2 pt-1">
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => openEditForm(tr)}
                      className="min-h-[44px] px-4 py-2 rounded-xl border border-[#D4CEC2] bg-[#FBF9F5] hover:bg-[#F3EFE6] text-[#1C2522] font-semibold text-sm flex items-center gap-1.5"
                    >
                      <Pencil className="w-4 h-4" aria-hidden="true" />
                      <span>Editar</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(tr)}
                    className="min-h-[44px] px-4 py-2 rounded-xl border border-[#F5C2BE] bg-[#FEF3F2] hover:bg-[#FDE4E1] text-[#B42318] font-semibold text-sm flex items-center gap-1.5"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                    <span>Eliminar</span>
                  </button>
                </div>
              </div>
            </article>
          );
        };

        return (
          <div className="space-y-6">
            {activeTransports.length === 0 ? (
              <div className="nido-card bg-white rounded-3xl border border-[#E6E1D6] p-8 text-center">
                <Car className="w-10 h-10 text-[#4B5853] mx-auto mb-3" aria-hidden="true" />
                <p className="nido-subtitle text-xl font-bold text-[#1C2522]">
                  {finishedTransports.length > 0
                    ? 'No hay traslados próximos o activos'
                    : 'No hay traslados en esta vista'}
                </p>
                <p className="nido-body text-base text-[#4B5853] mt-1">
                  {finishedTransports.length > 0
                    ? 'Podés revisar los traslados anteriores en Finalizados / Historial.'
                    : 'Probá seleccionando "Todos los traslados" o agregá uno nuevo.'}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {activeTransports.map((tr) => renderTransportCard(tr, false))}
              </div>
            )}

            <FinishedHistoryAccordion count={finishedTransports.length}>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {finishedTransports.map((tr) => renderTransportCard(tr, true))}
              </div>
            </FinishedHistoryAccordion>
          </div>
        );
      })()}

      {/* Sección de Disponibilidad Horaria de los Adultos */}
      <section className="nido-card bg-white rounded-3xl border border-[#E6E1D6] p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#EBF3FA] text-[#2B5B84] flex items-center justify-center shrink-0">
              <Clock className="w-6 h-6" aria-hidden="true" />
            </div>
            <div>
              <h2 className="nido-subtitle text-2xl font-bold text-[#1C2522]">
                Disponibilidad de los adultos
              </h2>
              <p className="nido-meta text-sm text-[#4B5853]">
                {isAdmin
                  ? 'Tocá cada franja para avisar cuándo podés llevar o buscar.'
                  : 'Horarios en los que los adultos están libres para traslados.'}
              </p>
            </div>
          </div>
        </div>

        {/* Selector de día */}
        <div className="flex flex-wrap gap-2">
          {availDates.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setSelectedAvailDate(d)}
              className={`min-h-[44px] px-4 py-2 rounded-2xl border font-semibold text-sm sm:text-base transition-colors ${
                selectedAvailDate === d
                  ? 'bg-[#2B5B84] border-[#2B5B84] text-white'
                  : 'bg-[#FBF9F5] border-[#D4CEC2] text-[#1C2522] hover:bg-[#F3EFE6]'
              }`}
            >
              {formatShortDayLabel(d)}
            </button>
          ))}
        </div>

        <div className="divide-y divide-[#EFECE4]">
          {adults.map((adult) => {
            const record = availability.find(
              (a) => a.memberId === adult.id && a.date === selectedAvailDate
            );
            return (
              <div
                key={adult.id}
                className="py-4 first:pt-0 last:pb-0 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3">
                  <MemberAvatar member={adult} size="md" />
                  <div>
                    <p className="text-lg font-bold text-[#1C2522]">{adult.name}</p>
                    <p className="text-sm text-[#4B5853]">{adult.relation}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 flex-1 md:max-w-xl">
                  {(['manana', 'tarde', 'noche'] as TimeSlotKey[]).map((slotKey) => {
                    const available = record?.slots[slotKey] === true;
                    return (
                      <button
                        key={slotKey}
                        type="button"
                        disabled={!isAdmin}
                        onClick={() =>
                          onToggleAvailability(adult.id, selectedAvailDate, slotKey)
                        }
                        className={`min-h-[52px] px-3.5 py-2.5 rounded-2xl border font-semibold text-sm flex flex-col items-center justify-center transition-colors ${
                          available
                            ? 'bg-[#E8F3ED] border-[#2D6A4F] text-[#1E4B37]'
                            : 'bg-[#FBF9F5] border-[#D4CEC2] text-[#4B5853]'
                        } ${!isAdmin ? 'cursor-default' : 'hover:opacity-90'}`}
                      >
                        <span>{SLOT_LABELS[slotKey]}</span>
                        <span className="text-xs font-bold mt-0.5 flex items-center gap-1">
                          {available ? (
                            <>
                              <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Disponible</span>
                            </>
                          ) : (
                            <span>Ocupado</span>
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Modal Agregar / Editar Traslado */}
      {formOpen && isAdmin && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="transport-form-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1C2522]/45 backdrop-blur-xs overflow-y-auto"
        >
          <div className="w-full max-w-lg bg-white rounded-3xl border border-[#E6E1D6] p-6 sm:p-7 shadow-xl my-8">
            <div className="flex items-center justify-between pb-4 border-b border-[#E6E1D6]">
              <h2 id="transport-form-title" className="text-2xl font-bold text-[#1C2522]">
                {editing ? 'Editar traslado' : 'Nuevo traslado'}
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
                  ¿Qué hay que hacer?
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ej. Buscar a Mateo en el colegio"
                  className="w-full min-h-[50px] px-4 py-2.5 rounded-2xl border border-[#D4CEC2] bg-[#FBF9F5] text-base"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-base font-semibold text-[#1C2522] mb-1.5">
                    ¿Para quién es?
                  </label>
                  <select
                    value={forMemberId}
                    onChange={(e) => setForMemberId(e.target.value)}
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
                    ¿Quién se encarga?
                  </label>
                  <select
                    value={assignedToId}
                    onChange={(e) => setAssignedToId(e.target.value)}
                    className="w-full min-h-[50px] px-4 py-2.5 rounded-2xl border border-[#D4CEC2] bg-[#FBF9F5] text-base"
                  >
                    <option value="">Sin asignar todavía</option>
                    {adults.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-base font-semibold text-[#1C2522] mb-1.5">
                    Fecha
                  </label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full min-h-[50px] px-3 py-2.5 rounded-2xl border border-[#D4CEC2] bg-[#FBF9F5] text-base"
                  />
                </div>
                <div>
                  <label className="block text-base font-semibold text-[#1C2522] mb-1.5">
                    Hora
                  </label>
                  <input
                    type="time"
                    required
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className="w-full min-h-[50px] px-3 py-2.5 rounded-2xl border border-[#D4CEC2] bg-[#FBF9F5] text-base"
                  />
                </div>
                <div>
                  <label className="block text-base font-semibold text-[#1C2522] mb-1.5">
                    Franja
                  </label>
                  <select
                    value={slot}
                    onChange={(e) => setSlot(e.target.value as TimeSlotKey)}
                    className="w-full min-h-[50px] px-3 py-2.5 rounded-2xl border border-[#D4CEC2] bg-[#FBF9F5] text-base"
                  >
                    <option value="manana">Mañana</option>
                    <option value="tarde">Tarde</option>
                    <option value="noche">Noche</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-base font-semibold text-[#1C2522] mb-1.5">
                  Lugar o dirección
                </label>
                <input
                  type="text"
                  required
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Ej. Escuela San Martín · Av. Libertador 1420"
                  className="w-full min-h-[50px] px-4 py-2.5 rounded-2xl border border-[#D4CEC2] bg-[#FBF9F5] text-base"
                />
              </div>

              <div>
                <label className="block text-base font-semibold text-[#1C2522] mb-1.5">
                  Notas adicionales (opcional)
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Ej. Llevar mochila de deportes"
                  className="w-full min-h-[50px] px-4 py-2.5 rounded-2xl border border-[#D4CEC2] bg-[#FBF9F5] text-base"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="min-h-[48px] px-5 py-2.5 rounded-2xl border border-[#D4CEC2] bg-[#FBF9F5] font-semibold text-base"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="min-h-[48px] px-6 py-2.5 rounded-2xl bg-[#2D6A4F] hover:bg-[#23543E] text-white font-semibold text-base flex items-center gap-2"
                >
                  <Calendar className="w-5 h-5" aria-hidden="true" />
                  <span>Guardar traslado</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmDelete !== null}
        title="¿Eliminar este traslado?"
        description={`Se borrará "${confirmDelete?.title}" de la organización familiar.`}
        onCancel={() => setConfirmDelete(null)}
        onConfirm={async () => {
          if (confirmDelete) {
            await onDeleteTransport(confirmDelete.id);
            setConfirmDelete(null);
          }
        }}
      />
    </div>
  );
}
