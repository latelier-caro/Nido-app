import {
  AlertCircle,
  Clock,
  ExternalLink,
  HeartPulse,
  MapPin,
  Pencil,
  Plus,
  Stethoscope,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { getTodayIso } from '../../data/seedData';
import { useNowTick } from '../../hooks/useNowTick';
import type { FamilyMember, MedicalAppointment } from '../../types/family';
import { formatSpanishDateLong, isDateTimePast } from '../../utils/dateUtils';
import {
  ConfirmDialog,
  FinishedHistoryAccordion,
  MemberAvatar,
} from '../common/UIPrimitives';

interface MedicalModuleProps {
  members: FamilyMember[];
  appointments: MedicalAppointment[];
  activeMember: FamilyMember;
  onSaveAppointment: (
    appt: Omit<MedicalAppointment, 'id' | 'familyId'> & { id?: string }
  ) => Promise<void>;
  onDeleteAppointment: (apptId: string) => Promise<void>;
}

export function MedicalModule({
  members,
  appointments,
  activeMember,
  onSaveAppointment,
  onDeleteAppointment,
}: MedicalModuleProps) {
  const isAdmin = activeMember.role === 'admin';
  const now = useNowTick();
  const todayIso = getTodayIso();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<MedicalAppointment | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<MedicalAppointment | null>(null);

  const [patientId, setPatientId] = useState(members[0]?.id || '');
  const [doctorName, setDoctorName] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [date, setDate] = useState(todayIso);
  const [time, setTime] = useState('09:30');
  const [address, setAddress] = useState('');
  const [companionId, setCompanionId] = useState('');
  const [importantReminder, setImportantReminder] = useState('');

  const adults = members.filter((m) => m.role === 'admin');
  const getMember = (id?: string | null) => members.find((m) => m.id === id) || null;

  const sortedAppointments = [...appointments].sort((a, b) =>
    `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`)
  );

  const activeAppointments = sortedAppointments.filter(
    (appt) => !isDateTimePast(appt.date, appt.time, now)
  );
  const finishedAppointments = sortedAppointments
    .filter((appt) => isDateTimePast(appt.date, appt.time, now))
    .reverse();

  function openNewForm() {
    setEditing(null);
    setPatientId(members[0]?.id || '');
    setDoctorName('');
    setSpecialty('');
    setDate(todayIso);
    setTime('09:30');
    setAddress('');
    setCompanionId(activeMember.id);
    setImportantReminder('');
    setFormOpen(true);
  }

  function openEditForm(appt: MedicalAppointment) {
    setEditing(appt);
    setPatientId(appt.patientId);
    setDoctorName(appt.doctorName);
    setSpecialty(appt.specialty);
    setDate(appt.date);
    setTime(appt.time);
    setAddress(appt.address);
    setCompanionId(appt.companionId || '');
    setImportantReminder(appt.importantReminder || '');
    setFormOpen(true);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!doctorName.trim() || !specialty.trim() || !address.trim()) return;
    await onSaveAppointment({
      id: editing?.id,
      patientId,
      doctorName: doctorName.trim(),
      specialty: specialty.trim(),
      date,
      time,
      address: address.trim(),
      companionId: companionId || null,
      importantReminder: importantReminder.trim() || undefined,
    });
    setFormOpen(false);
  }

  return (
    <div className="space-y-7">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="nido-title font-display text-3xl sm:text-4xl font-bold text-[#1C2522]">
            Salud y Turnos Médicos
          </h1>
          <p className="nido-body text-base text-[#4B5853] mt-1">
            Toda la información de cada consulta en fichas claras, con acceso directo al mapa.
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={openNewForm}
            className="nido-btn min-h-[50px] px-5 py-3 rounded-2xl bg-[#2D6A4F] hover:bg-[#23543E] text-white font-semibold text-base flex items-center gap-2 self-start sm:self-auto whitespace-nowrap shrink-0"
          >
            <Plus className="w-5 h-5" aria-hidden="true" />
            <span>Agregar turno médico</span>
          </button>
        )}
      </div>

      {(() => {
        const renderAppointmentCard = (
          appt: MedicalAppointment,
          isFinished: boolean
        ) => {
          const patient = getMember(appt.patientId);
          const companion = getMember(appt.companionId);
          const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
            appt.address
          )}`;

          return (
            <article
              key={appt.id}
              className={`nido-card rounded-3xl border p-6 flex flex-col justify-between gap-5 transition-colors ${
                isFinished
                  ? 'bg-white/85 border-[#D4CEC2] opacity-90'
                  : 'bg-white border-[#E6E1D6]'
              }`}
            >
              <div className="space-y-4">
                {/* Paciente y Fecha/Hora */}
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#EFECE4]">
                  <div className="flex items-center gap-3">
                    <MemberAvatar member={patient} size="md" />
                    <div>
                      <p className="text-sm font-semibold text-[#4B5853]">
                        Paciente
                      </p>
                      <h2
                        translate="no"
                        className="nido-subtitle text-xl font-bold text-[#1C2522] notranslate"
                      >
                        {patient?.name || 'Integrante'}
                      </h2>
                    </div>
                  </div>

                  <div className="text-left sm:text-right">
                    {isFinished && (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-[#E7E2D8] text-[#3B4440] px-2.5 py-0.5 text-xs font-bold mb-1">
                        <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Finalizado</span>
                      </span>
                    )}
                    <p className="nido-meta text-base font-bold text-[#2B5B84] tabular-nums">
                      {formatSpanishDateLong(appt.date)}
                    </p>
                    <p
                      className={`nido-subtitle text-2xl font-bold tabular-nums ${
                        isFinished ? 'text-[#3F4A46]' : 'text-[#1C2522]'
                      }`}
                    >
                      {appt.time ? `${appt.time} hs` : 'Horario a confirmar'}
                    </p>
                  </div>
                </div>

                {/* Médico / Especialidad */}
                <div className="flex items-start gap-3">
                  <Stethoscope
                    className="w-6 h-6 text-[#2D6A4F] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="nido-body text-lg font-bold text-[#1C2522]">
                      {appt.specialty}
                    </p>
                    <p className="nido-body text-base text-[#4B5853]">
                      {appt.doctorName}
                    </p>
                  </div>
                </div>

                {/* Dirección */}
                <div className="flex items-start gap-3">
                  <MapPin
                    className="w-6 h-6 text-[#2B5B84] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div className="space-y-2 flex-1">
                    <p className="nido-body text-base font-medium text-[#1C2522]">
                      {appt.address}
                    </p>
                    {appt.address !== 'Dirección a confirmar' && (
                      <a
                        href={mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="nido-btn inline-flex items-center gap-2 min-h-[46px] px-4 py-2 rounded-2xl bg-[#EBF3FA] hover:bg-[#DCEAF7] text-[#1D4363] font-bold text-base transition-colors"
                      >
                        <MapPin className="w-5 h-5" aria-hidden="true" />
                        <span>Abrir en Google Maps</span>
                        <ExternalLink className="w-4 h-4" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </div>

                {/* Quién acompaña */}
                {companion && (
                  <div className="flex items-center gap-2.5 text-base font-semibold text-[#1C2522]">
                    <UserCheck
                      className="w-5 h-5 text-[#2D6A4F]"
                      aria-hidden="true"
                    />
                    <span>Acompaña: {companion.name}</span>
                  </div>
                )}

                {/* Recordatorio importante resaltado */}
                {appt.importantReminder && (
                  <div className="p-4 rounded-2xl bg-[#FEF4E6] border border-[#E6B87A] text-[#5E3507] flex items-start gap-3">
                    <AlertCircle
                      className="w-6 h-6 shrink-0 mt-0.5 text-[#9A5B13]"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-sm font-bold">Recordatorio importante</p>
                      <p className="nido-body text-base font-semibold mt-0.5">
                        {appt.importantReminder}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-[#EFECE4] flex justify-end gap-2">
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => openEditForm(appt)}
                    className="min-h-[44px] px-4 py-2 rounded-xl border border-[#D4CEC2] bg-[#FBF9F5] hover:bg-[#F3EFE6] text-[#1C2522] font-semibold text-sm flex items-center gap-1.5"
                  >
                    <Pencil className="w-4 h-4" aria-hidden="true" />
                    <span>Editar</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setConfirmDelete(appt)}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-[#F5C2BE] bg-[#FEF3F2] hover:bg-[#FDE4E1] text-[#B42318] font-semibold text-sm flex items-center gap-1.5"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                  <span>Eliminar</span>
                </button>
              </div>
            </article>
          );
        };

        return (
          <div className="space-y-6">
            {activeAppointments.length === 0 ? (
              <div className="nido-card bg-white rounded-3xl border border-[#E6E1D6] p-8 text-center">
                <HeartPulse
                  className="w-10 h-10 text-[#2B5B84] mx-auto mb-3"
                  aria-hidden="true"
                />
                <p className="nido-subtitle text-xl font-bold text-[#1C2522]">
                  {finishedAppointments.length > 0
                    ? 'No hay turnos médicos próximos'
                    : 'No hay turnos médicos registrados'}
                </p>
                {finishedAppointments.length > 0 && (
                  <p className="nido-body text-base text-[#4B5853] mt-1">
                    Podés consultar o borrar turnos anteriores en Finalizados / Historial.
                  </p>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {activeAppointments.map((appt) =>
                  renderAppointmentCard(appt, false)
                )}
              </div>
            )}

            <FinishedHistoryAccordion count={finishedAppointments.length}>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {finishedAppointments.map((appt) =>
                  renderAppointmentCard(appt, true)
                )}
              </div>
            </FinishedHistoryAccordion>
          </div>
        );
      })()}

      {/* Modal Agregar / Editar Turno Médico */}
      {formOpen && isAdmin && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="medical-form-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1C2522]/45 backdrop-blur-xs overflow-y-auto"
        >
          <div className="w-full max-w-lg bg-white rounded-3xl border border-[#E6E1D6] p-6 sm:p-7 shadow-xl my-8">
            <div className="flex items-center justify-between pb-4 border-b border-[#E6E1D6]">
              <h2 id="medical-form-title" className="text-2xl font-bold text-[#1C2522]">
                {editing ? 'Editar turno médico' : 'Nuevo turno médico'}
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
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-base font-semibold text-[#1C2522] mb-1.5">
                    ¿Quién tiene el turno?
                  </label>
                  <select
                    value={patientId}
                    onChange={(e) => setPatientId(e.target.value)}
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
                    ¿Quién acompaña?
                  </label>
                  <select
                    value={companionId}
                    onChange={(e) => setCompanionId(e.target.value)}
                    className="w-full min-h-[50px] px-4 py-2.5 rounded-2xl border border-[#D4CEC2] bg-[#FBF9F5] text-base"
                  >
                    <option value="">Sin acompañante</option>
                    {adults.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-base font-semibold text-[#1C2522] mb-1.5">
                    Especialidad
                  </label>
                  <input
                    type="text"
                    required
                    value={specialty}
                    onChange={(e) => setSpecialty(e.target.value)}
                    placeholder="Ej. Cardiología"
                    className="w-full min-h-[50px] px-4 py-2.5 rounded-2xl border border-[#D4CEC2] bg-[#FBF9F5] text-base"
                  />
                </div>
                <div>
                  <label className="block text-base font-semibold text-[#1C2522] mb-1.5">
                    Médico / Profesional
                  </label>
                  <input
                    type="text"
                    required
                    value={doctorName}
                    onChange={(e) => setDoctorName(e.target.value)}
                    autoComplete="off"
                    autoCorrect="off"
                    autoCapitalize="words"
                    spellCheck={false}
                    translate="no"
                    placeholder="Ej. Dra. Beatriz Gómez"
                    className="w-full min-h-[50px] px-4 py-2.5 rounded-2xl border border-[#D4CEC2] bg-[#FBF9F5] text-base notranslate"
                  />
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
                    Hora
                  </label>
                  <input
                    type="time"
                    required
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className="w-full min-h-[50px] px-4 py-2.5 rounded-2xl border border-[#D4CEC2] bg-[#FBF9F5] text-base"
                  />
                </div>
              </div>

              <div>
                <label className="block text-base font-semibold text-[#1C2522] mb-1.5">
                  Dirección del consultorio
                </label>
                <input
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Ej. Av. Santa Fe 2840, Consultorio 4"
                  className="w-full min-h-[50px] px-4 py-2.5 rounded-2xl border border-[#D4CEC2] bg-[#FBF9F5] text-base"
                />
              </div>

              <div>
                <label className="block text-base font-semibold text-[#1C2522] mb-1.5">
                  Recordatorio importante (opcional)
                </label>
                <input
                  type="text"
                  value={importantReminder}
                  onChange={(e) => setImportantReminder(e.target.value)}
                  placeholder="Ej. Ir en ayunas y llevar estudios anteriores"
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
                  className="min-h-[48px] px-6 py-2.5 rounded-2xl bg-[#2D6A4F] hover:bg-[#23543E] text-white font-semibold text-base"
                >
                  Guardar turno
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmDelete !== null}
        title="¿Eliminar este turno médico?"
        description={`Se quitará el turno de ${confirmDelete?.specialty} con ${confirmDelete?.doctorName}.`}
        onCancel={() => setConfirmDelete(null)}
        onConfirm={async () => {
          if (confirmDelete) {
            await onDeleteAppointment(confirmDelete.id);
            setConfirmDelete(null);
          }
        }}
      />
    </div>
  );
}
