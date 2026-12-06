import {
  Cake,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  List,
  MapPin,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { getTodayIso, MEMBER_COLORS } from '../../data/seedData';
import { useNowTick } from '../../hooks/useNowTick';
import type {
  EventCategory,
  FamilyEvent,
  FamilyMember,
} from '../../types/family';
import {
  formatSpanishDateLong,
  getMonthCalendarCells,
  getMonthYearLabel,
  getUpcomingBirthdays,
  isDateTimePast,
} from '../../utils/dateUtils';
import { isMedicalEventText } from '../../utils/medicalDetection';
import {
  ConfirmDialog,
  FinishedHistoryAccordion,
  MemberAvatar,
} from '../common/UIPrimitives';

interface CalendarModuleProps {
  members: FamilyMember[];
  events: FamilyEvent[];
  activeMember: FamilyMember;
  onSaveEvent: (
    eventData: Omit<FamilyEvent, 'id' | 'familyId'> & { id?: string }
  ) => Promise<void>;
  onDeleteEvent: (eventId: string) => Promise<void>;
}

const CATEGORY_LABELS: Record<EventCategory, string> = {
  familia: 'Familia',
  colegio: 'Colegio',
  cumpleanos: 'Cumpleaños',
  actividad: 'Actividad',
};

export function CalendarModule({
  members,
  events,
  activeMember,
  onSaveEvent,
  onDeleteEvent,
}: CalendarModuleProps) {
  const isAdmin = activeMember.role === 'admin';
  const now = useNowTick();
  const todayIso = getTodayIso();

  const [viewMode, setViewMode] = useState<'agenda' | 'mensual'>('agenda');
  const [monthYear, setMonthYear] = useState({
    year: now.getFullYear(),
    month: now.getMonth(),
  });
  const [selectedDayIso, setSelectedDayIso] = useState(todayIso);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<FamilyEvent | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<FamilyEvent | null>(null);

  const [title, setTitle] = useState('');
  const [date, setDate] = useState(todayIso);
  const [time, setTime] = useState('18:00');
  const [memberId, setMemberId] = useState(members[0]?.id || '');
  const [category, setCategory] = useState<EventCategory>('familia');
  const [location, setLocation] = useState('');
  const [notes, setNotes] = useState('');

  const getMember = (id: string) => members.find((m) => m.id === id) || null;
  const birthdays = getUpcomingBirthdays(members);
  const nextBirthday = birthdays[0];

  const sortedEvents = [...events].sort((a, b) =>
    `${a.date} ${a.time || ''}`.localeCompare(`${b.date} ${b.time || ''}`)
  );

  const activeEvents = sortedEvents.filter(
    (ev) => !isDateTimePast(ev.date, ev.time, now)
  );
  const finishedEvents = sortedEvents
    .filter((ev) => isDateTimePast(ev.date, ev.time, now))
    .reverse();

  // Agrupar eventos por día para la agenda cronológica (incluye todos para puntos mensuales y activos para la lista principal)
  const eventsByDate = sortedEvents.reduce<Record<string, FamilyEvent[]>>(
    (acc, ev) => {
      if (!acc[ev.date]) acc[ev.date] = [];
      acc[ev.date].push(ev);
      return acc;
    },
    {}
  );

  const activeEventsByDate = activeEvents.reduce<Record<string, FamilyEvent[]>>(
    (acc, ev) => {
      if (!acc[ev.date]) acc[ev.date] = [];
      acc[ev.date].push(ev);
      return acc;
    },
    {}
  );

  const monthCells = getMonthCalendarCells(monthYear.year, monthYear.month);
  const selectedDayEvents = sortedEvents.filter((e) => e.date === selectedDayIso);
  const activeSelectedDayEvents = selectedDayEvents.filter(
    (ev) => !isDateTimePast(ev.date, ev.time, now)
  );
  const finishedSelectedDayEvents = selectedDayEvents.filter((ev) =>
    isDateTimePast(ev.date, ev.time, now)
  );

  function openNewForm() {
    setEditing(null);
    setTitle('');
    setDate(selectedDayIso || todayIso);
    setTime('18:00');
    setMemberId(activeMember.id);
    setCategory('familia');
    setLocation('');
    setNotes('');
    setFormOpen(true);
  }

  function openEditForm(ev: FamilyEvent) {
    setEditing(ev);
    setTitle(ev.title);
    setDate(ev.date);
    setTime(ev.time || '');
    setMemberId(ev.memberId);
    setCategory(ev.category);
    setLocation(ev.location || '');
    setNotes(ev.notes || '');
    setFormOpen(true);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    await onSaveEvent({
      id: editing?.id,
      title: title.trim(),
      date,
      time: time.trim() || undefined,
      memberId,
      category,
      location: location.trim() || undefined,
      notes: notes.trim() || undefined,
    });
    setFormOpen(false);
  }

  function shiftMonth(delta: number) {
    setMonthYear((prev) => {
      const next = new Date(prev.year, prev.month + delta, 1);
      return { year: next.getFullYear(), month: next.getMonth() };
    });
  }

  return (
    <div className="space-y-7">
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="nido-title font-display text-3xl sm:text-4xl font-bold text-[#1C2522]">
            Calendario y Cumpleaños
          </h1>
          <p className="nido-body text-base text-[#4B5853] mt-1">
            Agenda familiar ordenada por día y cuenta regresiva de cumpleaños.
          </p>
        </div>

        <button
          type="button"
          onClick={openNewForm}
          className="nido-btn min-h-[50px] px-5 py-3 rounded-2xl bg-[#2D6A4F] hover:bg-[#23543E] text-white font-semibold text-base flex items-center gap-2 self-start sm:self-auto whitespace-nowrap shrink-0"
        >
          <Plus className="w-5 h-5" aria-hidden="true" />
          <span>Agregar evento</span>
        </button>
      </div>

      {/* Widget destacado de Cumpleaños */}
      {nextBirthday && (
        <section className="nido-card bg-[#FEF4E6] border border-[#E6B87A] rounded-3xl p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-white text-[#9A5B13] flex items-center justify-center shrink-0">
                <Cake className="w-6 h-6" aria-hidden="true" />
              </div>
              <div>
                <h2 className="nido-subtitle text-xl sm:text-2xl font-bold text-[#5E3507]">
                  {nextBirthday.daysLeft === 0
                    ? `¡Hoy cumple años ${nextBirthday.member.name}!`
                    : nextBirthday.daysLeft === 1
                    ? `¡Mañana es el cumple de ${nextBirthday.member.name}!`
                    : `Faltan ${nextBirthday.daysLeft} días para el cumple de ${nextBirthday.member.name}`}
                </h2>
                <p className="nido-body text-base text-[#7C460B]">
                  {nextBirthday.formattedDate} · {nextBirthday.member.relation}
                </p>
              </div>
            </div>

            {birthdays.length > 1 && (
              <div className="text-sm text-[#7C460B] font-medium">
                Próximos:{' '}
                {birthdays
                  .slice(1, 3)
                  .map((b) => `${b.member.name} (${b.formattedDate})`)
                  .join(' · ')}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Selector de vista: Agenda o Mensual + Referencia de colores */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex gap-2 p-1.5 bg-[#F3EFE6] rounded-2xl w-fit">
          <button
            type="button"
            onClick={() => setViewMode('agenda')}
            className={`min-h-[44px] px-4 py-2 rounded-xl font-semibold text-base flex items-center gap-2 transition-colors ${
              viewMode === 'agenda'
                ? 'bg-white text-[#1C2522] shadow-xs'
                : 'text-[#4B5853] hover:text-[#1C2522]'
            }`}
          >
            <List className="w-5 h-5" aria-hidden="true" />
            <span>Agenda por día</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('mensual')}
            className={`min-h-[44px] px-4 py-2 rounded-xl font-semibold text-base flex items-center gap-2 transition-colors ${
              viewMode === 'mensual'
                ? 'bg-white text-[#1C2522] shadow-xs'
                : 'text-[#4B5853] hover:text-[#1C2522]'
            }`}
          >
            <CalendarDays className="w-5 h-5" aria-hidden="true" />
            <span>Vista mensual</span>
          </button>
        </div>

        {/* Referencia de colores por integrante */}
        <div className="flex flex-wrap items-center gap-4 text-sm font-medium text-[#4B5853]">
          {members.map((m) => (
            <span key={m.id} className="inline-flex items-center gap-2">
              <span
                className={`w-3.5 h-3.5 rounded-full ${MEMBER_COLORS[m.color].dot}`}
                aria-hidden="true"
              />
              <span className="text-[#1C2522] font-semibold">{m.name}</span>
            </span>
          ))}
        </div>
      </div>

      {viewMode === 'agenda' ? (
        <div className="space-y-6">
          {Object.keys(activeEventsByDate).length === 0 ? (
            <div className="nido-card bg-white rounded-3xl border border-[#E6E1D6] p-8 text-center">
              <p className="nido-subtitle text-xl font-bold text-[#1C2522]">
                {finishedEvents.length > 0
                  ? 'No hay eventos próximos o activos'
                  : 'Todavía no hay eventos cargados'}
              </p>
              {finishedEvents.length > 0 && (
                <p className="nido-body text-base text-[#4B5853] mt-1">
                  Podés revisar los eventos pasados en Finalizados / Historial.
                </p>
              )}
            </div>
          ) : (
            Object.entries(activeEventsByDate).map(([dayIso, dayEvents]) => (
              <section key={dayIso} className="space-y-3">
                <h2 className="nido-subtitle text-xl font-bold text-[#2D6A4F] px-1">
                  {formatSpanishDateLong(dayIso)}
                </h2>

                <div className="space-y-3">
                  {dayEvents.map((ev) => {
                    const member = getMember(ev.memberId);
                    const colorCfg = member
                      ? MEMBER_COLORS[member.color]
                      : MEMBER_COLORS.sage;

                    return (
                      <article
                        key={ev.id}
                        className="nido-card rounded-3xl border bg-white border-[#E6E1D6] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors"
                      >
                        <div className="flex items-start gap-4">
                          <div
                            className={`w-12 h-12 rounded-2xl ${colorCfg.softBg} ${colorCfg.softText} flex items-center justify-center shrink-0 font-bold text-base tabular-nums`}
                          >
                            {ev.time || 'Día'}
                          </div>
                          <div>
                            <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-[#4B5853]">
                              <span className="inline-flex items-center gap-1.5 text-[#1C2522]">
                                <span
                                  className={`w-3 h-3 rounded-full ${colorCfg.dot}`}
                                  aria-hidden="true"
                                />
                                <span translate="no" className="notranslate">
                                  {member?.name || 'Familia'}
                                </span>
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>{CATEGORY_LABELS[ev.category]}</span>
                            </div>
                            <h3 className="nido-subtitle text-xl font-bold mt-1 text-[#1C2522]">
                              {ev.title}
                            </h3>
                            {ev.location && (
                              <p className="nido-body text-base text-[#4B5853] flex items-center gap-1.5 mt-1">
                                <MapPin className="w-4 h-4 shrink-0" aria-hidden="true" />
                                <span>{ev.location}</span>
                              </p>
                            )}
                            {ev.notes && (
                              <p className="nido-meta text-sm text-[#4B5853] mt-1">
                                {ev.notes}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() => openEditForm(ev)}
                              className="min-h-[44px] px-4 py-2 rounded-xl border border-[#D4CEC2] bg-[#FBF9F5] hover:bg-[#F3EFE6] text-[#1C2522] font-semibold text-sm flex items-center gap-1.5"
                            >
                              <Pencil className="w-4 h-4" aria-hidden="true" />
                              <span>Editar</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setConfirmDelete(ev)}
                            className="min-h-[44px] px-4 py-2 rounded-xl border border-[#F5C2BE] bg-[#FEF3F2] hover:bg-[#FDE4E1] text-[#B42318] font-semibold text-sm flex items-center gap-1.5"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                            <span>Eliminar</span>
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            ))
          )}

          <FinishedHistoryAccordion count={finishedEvents.length}>
            <div className="space-y-3">
              {finishedEvents.map((ev) => {
                const member = getMember(ev.memberId);
                const colorCfg = member
                  ? MEMBER_COLORS[member.color]
                  : MEMBER_COLORS.sage;

                return (
                  <article
                    key={ev.id}
                    className="nido-card rounded-3xl border bg-white/80 border-[#D4CEC2] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 opacity-90"
                  >
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 rounded-2xl bg-[#E7E2D8] text-[#3B4440] flex items-center justify-center shrink-0 font-bold text-base tabular-nums">
                        {ev.time || 'Día'}
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-[#4B5853]">
                          <span className="inline-flex items-center gap-1.5 text-[#1C2522]">
                            <span
                              className={`w-3 h-3 rounded-full ${colorCfg.dot}`}
                              aria-hidden="true"
                            />
                            <span translate="no" className="notranslate">
                              {member?.name || 'Familia'}
                            </span>
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{formatSpanishDateLong(ev.date)}</span>
                          <span aria-hidden="true">·</span>
                          <span>{CATEGORY_LABELS[ev.category]}</span>
                          <span className="inline-flex items-center gap-1 rounded-lg bg-[#E7E2D8] text-[#3B4440] px-2.5 py-0.5 text-xs font-bold">
                            <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Finalizado</span>
                          </span>
                        </div>
                        <h3 className="nido-subtitle text-xl font-bold mt-1 text-[#3F4A46]">
                          {ev.title}
                        </h3>
                        {ev.location && (
                          <p className="nido-body text-base text-[#4B5853] flex items-center gap-1.5 mt-1">
                            <MapPin className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>{ev.location}</span>
                          </p>
                        )}
                        {ev.notes && (
                          <p className="nido-meta text-sm text-[#4B5853] mt-1">
                            {ev.notes}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(ev)}
                        className="min-h-[44px] px-4 py-2 rounded-xl border border-[#F5C2BE] bg-[#FEF3F2] hover:bg-[#FDE4E1] text-[#B42318] font-semibold text-sm flex items-center gap-1.5"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                        <span>Eliminar</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </FinishedHistoryAccordion>
        </div>
      ) : (
        /* Vista Mensual */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded-3xl border border-[#E6E1D6] p-5 sm:p-6">
            <div className="flex items-center justify-between mb-5">
              <h2 className="nido-subtitle text-2xl font-bold text-[#1C2522]">
                {getMonthYearLabel(monthYear.year, monthYear.month)}
              </h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => shiftMonth(-1)}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#D4CEC2] bg-[#FBF9F5] hover:bg-[#F3EFE6] font-semibold text-sm flex items-center gap-1"
                >
                  <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                  <span>Anterior</span>
                </button>
                <button
                  type="button"
                  onClick={() => shiftMonth(1)}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#D4CEC2] bg-[#FBF9F5] hover:bg-[#F3EFE6] font-semibold text-sm flex items-center gap-1"
                >
                  <span>Siguiente</span>
                  <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1.5 text-center text-sm font-bold text-[#4B5853] mb-2">
              {['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map((d) => (
                <div key={d} className="py-1.5">
                  {d}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1.5">
              {monthCells.map((cell, idx) => {
                if (!cell.iso || !cell.dayNumber) {
                  return <div key={`empty-${idx}`} className="min-h-[64px]" />;
                }
                const dayEvents = eventsByDate[cell.iso] || [];
                const isSelected = cell.iso === selectedDayIso;
                const isToday = cell.iso === todayIso;

                return (
                  <button
                    key={cell.iso}
                    type="button"
                    onClick={() => setSelectedDayIso(cell.iso!)}
                    className={`min-h-[68px] p-2 rounded-2xl border text-left flex flex-col justify-between transition-colors ${
                      isSelected
                        ? 'border-[#2D6A4F] bg-[#E8F3ED]'
                        : isToday
                        ? 'border-[#2B5B84] bg-[#EBF3FA]'
                        : 'border-[#EFECE4] bg-[#FBF9F5] hover:bg-[#F3EFE6]'
                    }`}
                  >
                    <span className="text-sm sm:text-base font-bold tabular-nums text-[#1C2522]">
                      {cell.dayNumber}
                    </span>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {dayEvents.slice(0, 4).map((ev) => {
                        const m = getMember(ev.memberId);
                        const dot = m ? MEMBER_COLORS[m.color].dot : 'bg-[#2D6A4F]';
                        return (
                          <span
                            key={ev.id}
                            className={`w-2.5 h-2.5 rounded-full ${dot}`}
                            aria-hidden="true"
                          />
                        );
                      })}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Detalle del día seleccionado */}
          <div className="bg-white rounded-3xl border border-[#E6E1D6] p-6 space-y-4">
            <h3 className="nido-subtitle text-xl font-bold text-[#1C2522]">
              {formatSpanishDateLong(selectedDayIso)}
            </h3>
            {activeSelectedDayEvents.length === 0 ? (
              <p className="nido-body text-base text-[#4B5853]">
                {finishedSelectedDayEvents.length > 0
                  ? 'No hay eventos próximos para este día.'
                  : 'No hay eventos agendados para este día.'}
              </p>
            ) : (
              <div className="space-y-3">
                {activeSelectedDayEvents.map((ev) => {
                  const m = getMember(ev.memberId);
                  return (
                    <div
                      key={ev.id}
                      className="p-4 rounded-2xl border space-y-2.5 transition-colors bg-[#FBF9F5] border-[#E6E1D6]"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <MemberAvatar member={m} size="sm" />
                          <span className="text-sm font-bold text-[#1C2522]">
                            <span translate="no" className="notranslate">
                              {m?.name}
                            </span>{' '}
                            · {ev.time || 'Todo el día'}
                          </span>
                        </div>
                      </div>
                      <p className="text-base font-bold text-[#1C2522]">
                        {ev.title}
                      </p>
                      {ev.location && (
                        <p className="text-sm text-[#4B5853]">{ev.location}</p>
                      )}
                      <div className="flex justify-end pt-1">
                        <button
                          type="button"
                          onClick={() => setConfirmDelete(ev)}
                          className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#F5C2BE] bg-[#FEF3F2] hover:bg-[#FDE4E1] text-[#B42318] font-semibold text-sm flex items-center gap-1.5"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                          <span>Eliminar</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <FinishedHistoryAccordion
              count={finishedSelectedDayEvents.length}
              compact
            >
              <div className="space-y-3">
                {finishedSelectedDayEvents.map((ev) => {
                  const m = getMember(ev.memberId);
                  return (
                    <div
                      key={ev.id}
                      className="p-4 rounded-2xl border space-y-2.5 bg-white/80 border-[#D4CEC2] opacity-90"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <MemberAvatar member={m} size="sm" />
                          <span className="text-sm font-bold text-[#1C2522]">
                            <span translate="no" className="notranslate">
                              {m?.name}
                            </span>{' '}
                            · {ev.time || 'Todo el día'}
                          </span>
                        </div>
                        <span className="inline-flex items-center gap-1 rounded-lg bg-[#E7E2D8] text-[#3B4440] px-2 py-0.5 text-xs font-bold">
                          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Finalizado</span>
                        </span>
                      </div>
                      <p className="text-base font-bold text-[#3F4A46]">
                        {ev.title}
                      </p>
                      {ev.location && (
                        <p className="text-sm text-[#4B5853]">{ev.location}</p>
                      )}
                      <div className="flex justify-end pt-1">
                        <button
                          type="button"
                          onClick={() => setConfirmDelete(ev)}
                          className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#F5C2BE] bg-[#FEF3F2] hover:bg-[#FDE4E1] text-[#B42318] font-semibold text-sm flex items-center gap-1.5"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                          <span>Eliminar</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </FinishedHistoryAccordion>
          </div>
        </div>
      )}

      {/* Modal Agregar / Editar Evento */}
      {formOpen && (isAdmin || !editing) && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="event-form-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1C2522]/45 backdrop-blur-xs overflow-y-auto"
        >
          <div className="w-full max-w-lg bg-white rounded-3xl border border-[#E6E1D6] p-6 sm:p-7 shadow-xl my-8">
            <div className="flex items-center justify-between pb-4 border-b border-[#E6E1D6]">
              <h2 id="event-form-title" className="text-2xl font-bold text-[#1C2522]">
                {editing ? 'Editar evento' : 'Nuevo evento familiar'}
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
                  Título del evento
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ej. Almuerzo familiar o acto escolar"
                  className="w-full min-h-[50px] px-4 py-2.5 rounded-2xl border border-[#D4CEC2] bg-[#FBF9F5] text-base"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-base font-semibold text-[#1C2522] mb-1.5">
                    Integrante principal
                  </label>
                  <select
                    value={memberId}
                    onChange={(e) => setMemberId(e.target.value)}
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
                    Tipo de evento
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as EventCategory)}
                    className="w-full min-h-[50px] px-4 py-2.5 rounded-2xl border border-[#D4CEC2] bg-[#FBF9F5] text-base"
                  >
                    <option value="familia">Familia</option>
                    <option value="colegio">Colegio</option>
                    <option value="cumpleanos">Cumpleaños</option>
                    <option value="actividad">Actividad</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-base font-semibold text-[#1C2522] mb-1.5">
                    Fecha
                  </label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full min-h-[50px] px-4 py-2.5 rounded-2xl border border-[#D4CEC2] bg-[#FBF9F5] text-base"
                  />
                </div>
                <div>
                  <label className="block text-base font-semibold text-[#1C2522] mb-1.5">
                    Hora (opcional)
                  </label>
                  <input
                    type="time"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className="w-full min-h-[50px] px-4 py-2.5 rounded-2xl border border-[#D4CEC2] bg-[#FBF9F5] text-base"
                  />
                </div>
              </div>

              <div>
                <label className="block text-base font-semibold text-[#1C2522] mb-1.5">
                  Lugar (opcional)
                </label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Ej. Casa de la Abuela"
                  className="w-full min-h-[50px] px-4 py-2.5 rounded-2xl border border-[#D4CEC2] bg-[#FBF9F5] text-base"
                />
              </div>

              <div>
                <label className="block text-base font-semibold text-[#1C2522] mb-1.5">
                  Notas (opcional)
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Detalles útiles para la familia"
                  className="w-full min-h-[50px] px-4 py-2.5 rounded-2xl border border-[#D4CEC2] bg-[#FBF9F5] text-base"
                />
              </div>

              {!editing && isMedicalEventText(title, notes) && (
                <div
                  role="status"
                  className="rounded-2xl border border-[#A6C8E5] bg-[#EBF3FA] px-4 py-3 text-sm font-semibold text-[#163652]"
                >
                  Parece un turno médico: al guardar se enviará directamente a la sección Salud y Turnos Médicos.
                </div>
              )}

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
                  className="min-h-[48px] px-6 py-2.5 rounded-2xl bg-[#2D6A4F] hover:bg-[#23543E] text-white font-semibold text-base"
                >
                  Guardar evento
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmDelete !== null}
        title="¿Eliminar este evento?"
        description={`Se borrará "${confirmDelete?.title}" del calendario familiar.`}
        onCancel={() => setConfirmDelete(null)}
        onConfirm={async () => {
          if (confirmDelete) {
            await onDeleteEvent(confirmDelete.id);
            setConfirmDelete(null);
          }
        }}
      />
    </div>
  );
}
