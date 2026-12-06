import {
  AlertCircle,
  ArrowRight,
  Award,
  Cake,
  CalendarDays,
  Car,
  CheckCircle2,
  CheckSquare,
  HeartPulse,
  MapPin,
  ShoppingBasket,
  Square,
} from 'lucide-react';
import { getTodayIso } from '../../data/seedData';
import type {
  AppSection,
  FamilyDataset,
  FamilyMember,
} from '../../types/family';
import {
  formatShortDayLabel,
  formatSpanishDateLong,
  getUpcomingBirthdays,
} from '../../utils/dateUtils';
import {
  formatTaskAssigneesLabel,
  isTaskVisibleForMember,
  resolveTaskAssignees,
} from '../../utils/taskUtils';
import { MemberAvatar } from '../common/UIPrimitives';

interface TodayDashboardProps {
  dataset: FamilyDataset;
  activeMember: FamilyMember;
  onNavigate: (section: AppSection) => void;
  onOpenSantaRaffle: () => void;
  onClaimTransport: (transportId: string, memberId: string) => Promise<void>;
  onToggleTask: (taskId: string) => Promise<void>;
}

export function TodayDashboard({
  dataset,
  activeMember,
  onNavigate,
  onOpenSantaRaffle,
  onClaimTransport,
  onToggleTask,
}: TodayDashboardProps) {
  const todayIso = getTodayIso();
  const isAdmin = activeMember.role === 'admin';

  const todayTransports = dataset.transports
    .filter((t) => t.date === todayIso)
    .sort((a, b) => a.time.localeCompare(b.time));

  const upcomingAppts = [...dataset.medicalAppointments]
    .filter((m) => m.date >= todayIso)
    .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`))
    .slice(0, 2);

  const pendingTasks = dataset.tasks.filter((t) => !t.completed);
  const myPendingTasks = pendingTasks.filter((t) =>
    isTaskVisibleForMember(t, activeMember.id)
  );
  const displayTasks =
    myPendingTasks.length > 0 ? myPendingTasks.slice(0, 3) : pendingTasks.slice(0, 3);

  const pendingGroceries = dataset.shoppingList.filter((i) => !i.checked);
  const todayEvents = dataset.events.filter((e) => e.date === todayIso);
  const nextBirthday = getUpcomingBirthdays(dataset.members)[0];

  const santaWinner = dataset.santaDraw?.winnerId
    ? dataset.members.find((m) => m.id === dataset.santaDraw?.winnerId) || null
    : null;
  const santaCandidateCount = (dataset.santaDraw?.candidateIds || []).filter((id) =>
    dataset.members.some((m) => m.id === id)
  ).length;

  const getMember = (id?: string | null) =>
    dataset.members.find((m) => m.id === id) || null;

  return (
    <div className="space-y-6">
      {/* Encabezado de bienvenida */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="nido-meta text-base font-semibold text-[#2D6A4F]">
            {formatSpanishDateLong(todayIso)}
          </p>
          <h1 className="nido-title font-display text-3xl sm:text-4xl font-bold text-[#1C2522] mt-1">
            Hola, {activeMember.name}. ¿Qué pasa hoy?
          </h1>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('calendario')}
          className="nido-btn min-h-[48px] px-5 py-2.5 rounded-2xl border border-[#D4CEC2] bg-white hover:bg-[#F3EFE6] text-[#1C2522] font-semibold text-base flex items-center gap-2 self-start sm:self-auto whitespace-nowrap shrink-0"
        >
          <CalendarDays className="w-5 h-5 text-[#2D6A4F]" aria-hidden="true" />
          <span>Ver agenda completa</span>
        </button>
      </section>

      {/* Widget destacado de Cumpleaños */}
      {nextBirthday && nextBirthday.daysLeft <= 45 && (
        <section
          aria-label="Próximo cumpleaños familiar"
          className="nido-card bg-[#FEF4E6] border border-[#E6B87A] rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-white text-[#9A5B13] flex items-center justify-center shrink-0">
              <Cake className="w-6 h-6" aria-hidden="true" />
            </div>
            <div>
              <h2 className="nido-subtitle text-xl font-bold text-[#5E3507]">
                {nextBirthday.daysLeft === 0
                  ? `¡Hoy es el cumpleaños de ${nextBirthday.member.name}!`
                  : nextBirthday.daysLeft === 1
                  ? `¡Mañana es el cumple de ${nextBirthday.member.name}!`
                  : `Faltan ${nextBirthday.daysLeft} días para el cumple de ${nextBirthday.member.name}`}
              </h2>
              <p className="nido-body text-base text-[#7C460B]">
                Fecha: {nextBirthday.formattedDate} · Podés revisar ideas de regalo o el festejo.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('listas')}
            className="nido-btn min-h-[48px] px-5 py-2.5 rounded-2xl bg-white hover:bg-[#FAF4EA] border border-[#E6B87A] text-[#5E3507] font-semibold text-base flex items-center gap-2 shrink-0 whitespace-nowrap"
          >
            <span>Ver regalos</span>
            <ArrowRight className="w-5 h-5" aria-hidden="true" />
          </button>
        </section>
      )}

      {/* Grilla principal de Hoy (2 columnas balanceadas) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* Tarjeta 1: Traslados de hoy */}
        <section className="nido-card bg-white rounded-3xl border border-[#E6E1D6] p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-3 mb-5">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-[#E8F3ED] text-[#2D6A4F] flex items-center justify-center shrink-0">
                  <Car className="w-6 h-6" aria-hidden="true" />
                </div>
                <h2 className="nido-subtitle text-xl font-bold text-[#1C2522]">
                  Traslados de hoy
                </h2>
              </div>
              <span className="nido-meta text-sm font-semibold text-[#4B5853] tabular-nums">
                {todayTransports.length} programados
              </span>
            </div>

            {todayTransports.length === 0 ? (
              <p className="nido-body text-base text-[#4B5853] py-4">
                No hay traslados cargados para hoy.
              </p>
            ) : (
              <div className="divide-y divide-[#EFECE4]">
                {todayTransports.map((tr) => {
                  const driver = getMember(tr.assignedToId);
                  const passenger = getMember(tr.forMemberId);
                  return (
                    <div key={tr.id} className="py-4 first:pt-0 last:pb-0 space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="nido-meta text-sm font-bold text-[#2D6A4F] tabular-nums">
                            {tr.time} hs · Para {passenger?.name || 'Familia'}
                          </p>
                          <h3 className="nido-body text-lg font-bold text-[#1C2522] mt-0.5">
                            {tr.title}
                          </h3>
                          <p className="nido-meta text-sm text-[#4B5853] flex items-center gap-1.5 mt-1">
                            <MapPin className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>{tr.location}</span>
                          </p>
                        </div>
                      </div>

                      {driver ? (
                        <div className="flex items-center gap-2.5 text-base font-semibold text-[#1E4B37]">
                          <MemberAvatar member={driver} size="sm" />
                          <span>Se encarga: {driver.name}</span>
                        </div>
                      ) : isAdmin ? (
                        <button
                          type="button"
                          onClick={() => onClaimTransport(tr.id, activeMember.id)}
                          className="nido-btn w-full min-h-[50px] px-5 py-3 rounded-2xl bg-[#2D6A4F] hover:bg-[#23543E] text-white font-bold text-base flex items-center justify-center gap-2 transition-colors"
                        >
                          <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
                          <span>Yo me encargo</span>
                        </button>
                      ) : (
                        <p className="text-base font-semibold text-[#9A5B13]">
                          Todavía falta confirmar quién lleva/busca
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => onNavigate('traslados')}
            className="nido-btn mt-6 w-full min-h-[48px] px-4 py-2.5 rounded-2xl border border-[#D4CEC2] bg-[#FBF9F5] hover:bg-[#F3EFE6] text-[#1C2522] font-semibold text-base flex items-center justify-center gap-2"
          >
            <span>Abrir Traslados y Disponibilidad</span>
            <ArrowRight className="w-5 h-5" aria-hidden="true" />
          </button>
        </section>

        {/* Tarjeta 2: Próximos Turnos Médicos */}
        <section className="nido-card bg-white rounded-3xl border border-[#E6E1D6] p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-3 mb-5">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-[#EBF3FA] text-[#2B5B84] flex items-center justify-center shrink-0">
                  <HeartPulse className="w-6 h-6" aria-hidden="true" />
                </div>
                <h2 className="nido-subtitle text-xl font-bold text-[#1C2522]">
                  Turnos médicos próximos
                </h2>
              </div>
              <span className="nido-meta text-sm font-semibold text-[#4B5853] tabular-nums">
                {upcomingAppts.length} cercanos
              </span>
            </div>

            {upcomingAppts.length === 0 ? (
              <p className="nido-body text-base text-[#4B5853] py-4">
                No hay turnos médicos próximos agendados.
              </p>
            ) : (
              <div className="divide-y divide-[#EFECE4]">
                {upcomingAppts.map((appt) => {
                  const patient = getMember(appt.patientId);
                  const companion = getMember(appt.companionId);
                  return (
                    <div key={appt.id} className="py-4 first:pt-0 last:pb-0 space-y-2.5">
                      <div className="flex items-center gap-3">
                        <MemberAvatar member={patient} size="sm" />
                        <div>
                          <p className="nido-meta text-sm font-bold text-[#2B5B84] tabular-nums">
                            {formatShortDayLabel(appt.date)}
                            {appt.time ? ` · ${appt.time} hs` : ''}
                          </p>
                          <h3 className="nido-body text-lg font-bold text-[#1C2522]">
                            {patient?.name}: {appt.specialty}
                          </h3>
                        </div>
                      </div>
                      <p className="nido-meta text-sm text-[#4B5853]">
                        {appt.doctorName}
                        {companion ? ` · Acompaña: ${companion.name}` : ''}
                      </p>
                      {appt.importantReminder && (
                        <div className="p-3 rounded-2xl bg-[#FEF4E6] text-[#7C460B] text-sm font-semibold flex items-start gap-2">
                          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                          <span>{appt.importantReminder}</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => onNavigate('salud')}
            className="nido-btn mt-6 w-full min-h-[48px] px-4 py-2.5 rounded-2xl border border-[#D4CEC2] bg-[#FBF9F5] hover:bg-[#F3EFE6] text-[#1C2522] font-semibold text-base flex items-center justify-center gap-2"
          >
            <span>Ver Salud y Turnos Médicos</span>
            <ArrowRight className="w-5 h-5" aria-hidden="true" />
          </button>
        </section>

        {/* Tarjeta 3: Tareas pendientes */}
        <section className="nido-card bg-white rounded-3xl border border-[#E6E1D6] p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-3 mb-5">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-[#E8F3ED] text-[#2D6A4F] flex items-center justify-center shrink-0">
                  <CheckSquare className="w-6 h-6" aria-hidden="true" />
                </div>
                <h2 className="nido-subtitle text-xl font-bold text-[#1C2522]">
                  Tareas de la casa
                </h2>
              </div>
              <span className="nido-meta text-sm font-semibold text-[#4B5853] tabular-nums">
                {pendingTasks.length} pendientes
              </span>
            </div>

            {displayTasks.length === 0 ? (
              <p className="nido-body text-base text-[#2D6A4F] font-semibold py-4">
                ¡Todas las tareas están al día!
              </p>
            ) : (
              <div className="space-y-3">
                {displayTasks.map((task) => {
                  const { isAny, assignedMembers } = resolveTaskAssignees(
                    task,
                    dataset.members
                  );
                  const assigneesLabel = formatTaskAssigneesLabel(
                    task,
                    dataset.members
                  );
                  const canToggle =
                    isAdmin || isTaskVisibleForMember(task, activeMember.id);
                  return (
                    <button
                      key={task.id}
                      type="button"
                      disabled={!canToggle}
                      onClick={() => onToggleTask(task.id)}
                      className={`w-full min-h-[56px] p-3.5 rounded-2xl border border-[#E6E1D6] bg-[#FBF9F5] text-left flex items-center gap-3.5 transition-colors ${
                        canToggle ? 'hover:bg-[#F3EFE6]' : 'opacity-80 cursor-default'
                      }`}
                    >
                      {task.completed ? (
                        <CheckSquare className="w-6 h-6 text-[#2D6A4F] shrink-0" aria-hidden="true" />
                      ) : (
                        <Square className="w-6 h-6 text-[#4B5853] shrink-0" aria-hidden="true" />
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="nido-body text-base font-bold text-[#1C2522] truncate">
                          {task.title}
                        </p>
                        <p className="nido-meta text-sm text-[#4B5853] truncate">
                          {isAny
                            ? 'Abierta: Cualquiera'
                            : `${assignedMembers.length > 1 ? 'Encargados' : 'Encargado'}: ${assigneesLabel}`}
                          {task.dueLabel ? ` · ${task.dueLabel}` : ''}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => onNavigate('tareas')}
            className="nido-btn mt-6 w-full min-h-[48px] px-4 py-2.5 rounded-2xl border border-[#D4CEC2] bg-[#FBF9F5] hover:bg-[#F3EFE6] text-[#1C2522] font-semibold text-base flex items-center justify-center gap-2"
          >
            <span>Ir a Tareas de la Casa</span>
            <ArrowRight className="w-5 h-5" aria-hidden="true" />
          </button>
        </section>

        {/* Tarjeta 4: Supermercado y Eventos de Hoy */}
        <section className="nido-card bg-white rounded-3xl border border-[#E6E1D6] p-6 flex flex-col justify-between">
          <div className="space-y-6">
            <div>
              <div className="flex items-center justify-between gap-3 mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-[#FEF4E6] text-[#9A5B13] flex items-center justify-center shrink-0">
                    <ShoppingBasket className="w-6 h-6" aria-hidden="true" />
                  </div>
                  <h2 className="nido-subtitle text-xl font-bold text-[#1C2522]">
                    Lista del supermercado
                  </h2>
                </div>
                <span className="nido-meta text-sm font-semibold text-[#4B5853] tabular-nums">
                  {pendingGroceries.length} por comprar
                </span>
              </div>

              {pendingGroceries.length === 0 ? (
                <p className="nido-body text-base text-[#4B5853]">
                  No hay productos pendientes en la lista.
                </p>
              ) : (
                <p className="nido-body text-base text-[#4B5853]">
                  Falta comprar:{' '}
                  <span className="font-semibold text-[#1C2522]">
                    {pendingGroceries
                      .slice(0, 4)
                      .map((i) => i.name)
                      .join(', ')}
                    {pendingGroceries.length > 4
                      ? ` y ${pendingGroceries.length - 4} más`
                      : ''}
                  </span>
                </p>
              )}
            </div>

            <div className="pt-5 border-t border-[#EFECE4]">
              <h3 className="nido-subtitle text-lg font-bold text-[#1C2522] mb-2">
                Eventos de hoy
              </h3>
              {todayEvents.length === 0 ? (
                <p className="nido-body text-base text-[#4B5853]">
                  Hoy no hay eventos en el calendario.
                </p>
              ) : (
                <ul className="space-y-2">
                  {todayEvents.map((ev) => {
                    const who = getMember(ev.memberId);
                    return (
                      <li key={ev.id} className="nido-body text-base text-[#1C2522]">
                        <span className="font-bold tabular-nums">
                          {ev.time ? `${ev.time} hs · ` : ''}
                        </span>
                        <span className="font-semibold">{ev.title}</span>
                        {who ? ` (${who.name})` : ''}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('listas')}
            className="nido-btn mt-6 w-full min-h-[48px] px-4 py-2.5 rounded-2xl border border-[#D4CEC2] bg-[#FBF9F5] hover:bg-[#F3EFE6] text-[#1C2522] font-semibold text-base flex items-center justify-center gap-2"
          >
            <span>Abrir Listas Simples</span>
            <ArrowRight className="w-5 h-5" aria-hidden="true" />
          </button>
        </section>
      </div>

      {/* Tarjeta navideña: Acceso directo al Sorteo de Papá Noel */}
      <section
        aria-label="Sorteo de Papá Noel"
        className="nido-card bg-white rounded-3xl border border-[#E6E1D6] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#FEF4E6] text-[#B42318] flex items-center justify-center shrink-0">
            <Award className="w-6 h-6" aria-hidden="true" />
          </div>
          <div>
            <h2 className="nido-subtitle text-xl font-bold text-[#1C2522]">
              Sorteo de Papá Noel
            </h2>
            <p className="nido-body text-base text-[#4B5853]">
              {santaWinner ? (
                <>
                  ¡<span translate="no" className="font-bold text-[#1C2522] notranslate">{santaWinner.name}</span> será Papá Noel esta Navidad {dataset.santaDraw?.year}!
                </>
              ) : (
                `${santaCandidateCount} postulados · Postulate y girá la ruleta en tiempo real.`
              )}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenSantaRaffle}
          className="nido-btn min-h-[48px] px-5 py-2.5 rounded-2xl bg-[#B42318] hover:bg-[#931C13] text-white font-semibold text-base flex items-center justify-center gap-2 shrink-0 whitespace-nowrap"
        >
          <span>Abrir Sorteo de Papá Noel</span>
          <ArrowRight className="w-5 h-5" aria-hidden="true" />
        </button>
      </section>
    </div>
  );
}
