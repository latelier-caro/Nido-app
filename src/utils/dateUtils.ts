import { addDays, formatIsoDate, getTodayIso } from '../data/seedData';
import type { FamilyMember } from '../types/family';

const WEEKDAYS_ES = [
  'domingo',
  'lunes',
  'martes',
  'miércoles',
  'jueves',
  'viernes',
  'sábado',
];

const MONTHS_ES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];

export function parseIsoLocal(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function formatSpanishDateLong(iso: string): string {
  const today = getTodayIso();
  const tomorrow = formatIsoDate(addDays(new Date(), 1));
  const d = parseIsoLocal(iso);
  const weekday = WEEKDAYS_ES[d.getDay()];
  const day = d.getDate();
  const month = MONTHS_ES[d.getMonth()];

  if (iso === today) {
    return `Hoy, ${weekday} ${day} de ${month}`;
  }
  if (iso === tomorrow) {
    return `Mañana, ${weekday} ${day} de ${month}`;
  }
  const capitalized = weekday.charAt(0).toUpperCase() + weekday.slice(1);
  return `${capitalized} ${day} de ${month}`;
}

export function formatShortDayLabel(iso: string): string {
  const today = getTodayIso();
  const tomorrow = formatIsoDate(addDays(new Date(), 1));
  if (iso === today) return 'Hoy';
  if (iso === tomorrow) return 'Mañana';
  const d = parseIsoLocal(iso);
  const shortDay = WEEKDAYS_ES[d.getDay()].slice(0, 3);
  const cap = shortDay.charAt(0).toUpperCase() + shortDay.slice(1);
  return `${cap} ${d.getDate()} ${MONTHS_ES[d.getMonth()].slice(0, 3)}`;
}

export interface UpcomingBirthday {
  member: FamilyMember;
  daysLeft: number;
  nextDateIso: string;
  formattedDate: string;
}

export function getUpcomingBirthdays(members: FamilyMember[]): UpcomingBirthday[] {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const list: UpcomingBirthday[] = [];

  for (const member of members) {
    if (!member.birthDate) continue;
    const [, monthStr, dayStr] = member.birthDate.split('-');
    const month = Number(monthStr);
    const day = Number(dayStr);
    if (!month || !day) continue;

    let candidate = new Date(todayStart.getFullYear(), month - 1, day);
    if (candidate.getTime() < todayStart.getTime()) {
      candidate = new Date(todayStart.getFullYear() + 1, month - 1, day);
    }

    const diffMs = candidate.getTime() - todayStart.getTime();
    const daysLeft = Math.round(diffMs / (1000 * 60 * 60 * 24));
    const nextDateIso = formatIsoDate(candidate);

    list.push({
      member,
      daysLeft,
      nextDateIso,
      formattedDate: `${day} de ${MONTHS_ES[month - 1]}`,
    });
  }

  return list.sort((a, b) => a.daysLeft - b.daysLeft);
}

export function formatCurrencyARS(value?: number): string {
  if (typeof value !== 'number' || Number.isNaN(value)) return '';
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(value);
}

export function getMonthCalendarCells(year: number, monthIndex: number): Array<{
  iso: string | null;
  dayNumber: number | null;
}> {
  const firstDay = new Date(year, monthIndex, 1);
  const startWeekday = (firstDay.getDay() + 6) % 7; // Lunes = 0
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();

  const cells: Array<{ iso: string | null; dayNumber: number | null }> = [];
  for (let i = 0; i < startWeekday; i++) {
    cells.push({ iso: null, dayNumber: null });
  }
  for (let day = 1; day <= daysInMonth; day++) {
    const iso = formatIsoDate(new Date(year, monthIndex, day));
    cells.push({ iso, dayNumber: day });
  }
  return cells;
}

export function getMonthYearLabel(year: number, monthIndex: number): string {
  const m = MONTHS_ES[monthIndex];
  return `${m.charAt(0).toUpperCase() + m.slice(1)} ${year}`;
}

/**
 * Compara una fecha YYYY-MM-DD y hora opcional HH:mm con la hora actual.
 * Si no tiene hora asignada (ej. eventos de todo el día), finaliza al terminar el día.
 */
export function isDateTimePast(
  dateIso: string,
  timeStr?: string | null,
  now: Date = new Date()
): boolean {
  if (!dateIso || typeof dateIso !== 'string') return false;
  const parts = dateIso.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return false;
  const [y, m, d] = parts;

  if (timeStr && /^\d{1,2}:\d{2}/.test(timeStr.trim())) {
    const [hh, mm] = timeStr.trim().split(':').map(Number);
    const target = new Date(y, m - 1, d, hh || 0, mm || 0, 0, 0);
    return now.getTime() > target.getTime();
  }

  const endOfDay = new Date(y, m - 1, d, 23, 59, 59, 999);
  return now.getTime() > endOfDay.getTime();
}
