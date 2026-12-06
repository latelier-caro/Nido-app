export type MemberRole = 'admin' | 'child';

export type AppSection =
  | 'inicio'
  | 'traslados'
  | 'calendario'
  | 'salud'
  | 'listas'
  | 'tareas';

export type MemberColorKey = 'sage' | 'blue' | 'amber' | 'plum' | 'teal';

export interface Family {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

export interface FamilyMember {
  id: string;
  familyId: string;
  name: string;
  relation: string; // ej: "Mamá", "Papá", "Abuela", "Hijo"
  role: MemberRole;
  avatarUrl?: string;
  color: MemberColorKey;
  largeView: boolean; // Modo Lectura Grande / Vista Simple
  pinEnabled: boolean;
  pinCode: string; // 4 dígitos
  birthDate?: string; // YYYY-MM-DD para cuenta regresiva de cumpleaños
}

export type TimeSlotKey = 'manana' | 'tarde' | 'noche';

export interface AdultAvailability {
  id: string;
  familyId: string;
  memberId: string;
  date: string; // YYYY-MM-DD
  slots: Record<TimeSlotKey, boolean>;
}

export interface TransportItem {
  id: string;
  familyId: string;
  title: string; // ej: "Buscar a Mateo en el colegio"
  forMemberId: string;
  assignedToId: string | null; // null = nadie se encargó todavía
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  slot: TimeSlotKey;
  location: string;
  notes?: string;
  completed: boolean;
  updatedById?: string;
}

export type EventCategory = 'familia' | 'colegio' | 'cumpleanos' | 'actividad';

export interface FamilyEvent {
  id: string;
  familyId: string;
  title: string;
  date: string; // YYYY-MM-DD
  time?: string;
  memberId: string;
  category: EventCategory;
  location?: string;
  notes?: string;
  updatedById?: string;
}

export interface MedicalAppointment {
  id: string;
  familyId: string;
  patientId: string;
  doctorName: string;
  specialty: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  address: string;
  companionId?: string | null;
  importantReminder?: string; // ej: "Ir en ayunas"
  updatedById?: string;
}

export interface ShoppingItem {
  id: string;
  familyId: string;
  name: string;
  category?: string;
  checked: boolean;
  addedById: string;
  createdAt: string;
  updatedById?: string;
}

export type GiftStatus = 'idea' | 'comprado';

export interface GiftItem {
  id: string;
  familyId: string;
  recipientId: string;
  title: string;
  occasion: string; // ej: "Cumpleaños", "Navidad"
  budget?: number; // Solo visible para Adultos
  status: GiftStatus;
  buyerId?: string | null;
  addedById: string;
  notes?: string;
  updatedById?: string | null;
}

export type TaskFrequency = 'diaria' | 'semanal';

export interface HouseholdTask {
  id: string;
  familyId: string;
  title: string;
  frequency: TaskFrequency;
  assignedTo?: string[]; // ['any'] para Cualquiera, o IDs de integrantes
  assignedToId?: string | null; // Compatibilidad con tareas anteriores
  completed: boolean;
  completedByName?: string | null;
  completedAt?: string | null;
  dueLabel?: string; // ej: "Hoy", "Lunes y Jueves"
  updatedById?: string;
}

export interface SantaDrawState {
  id: string;
  familyId: string;
  year: number;
  candidateIds: string[];
  winnerId: string | null;
  drawnAt: string | null;
  spinCount?: number;
  updatedById?: string | null;
}

export interface FamilyDataset {
  family: Family;
  members: FamilyMember[];
  availability: AdultAvailability[];
  transports: TransportItem[];
  events: FamilyEvent[];
  medicalAppointments: MedicalAppointment[];
  shoppingList: ShoppingItem[];
  giftList: GiftItem[];
  tasks: HouseholdTask[];
  santaDraw: SantaDrawState | null;
}

export interface ToastNotification {
  id: string;
  message: string;
  type: 'success' | 'info' | 'warning';
}
