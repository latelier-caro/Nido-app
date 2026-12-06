import { useCallback, useEffect, useRef, useState } from 'react';
import { isFirebaseConfigured } from '../firebase/firebaseConfig';
import { useFamilyNotifications } from './useFamilyNotifications';
import {
  ensureFamilyInitialized,
  FIRESTORE_COLLECTIONS,
  getRememberMePreference,
  registerFamilyAccount,
  removeEntity,
  resetSantaDraw,
  saveEntity,
  saveSantaWinner,
  signInFamily,
  signInWithGoogle,
  signOutFamily,
  subscribeToAuth,
  subscribeToFamilyDataset,
  toggleSantaCandidate,
  type FamilyAuthSession,
} from '../firebase/firebaseService';
import { isMarianoProfile } from '../components/modules/SantaRaffleCard';
import {
  extractDoctorName,
  isMedicalEventText,
} from '../utils/medicalDetection';
import type {
  AdultAvailability,
  FamilyDataset,
  FamilyEvent,
  FamilyMember,
  GiftItem,
  HouseholdTask,
  MedicalAppointment,
  ShoppingItem,
  TimeSlotKey,
  ToastNotification,
  TransportItem,
} from '../types/family';

const ACTIVE_MEMBER_KEY = 'nido_active_member_id';

function generateId(prefix: string, familyId: string): string {
  const rand = Math.random().toString(36).slice(2, 7);
  return `${familyId}_${prefix}-${Date.now()}-${rand}`;
}

function readStoredActiveMemberId(): string | null {
  try {
    return (
      window.localStorage.getItem(ACTIVE_MEMBER_KEY) ||
      window.sessionStorage.getItem(ACTIVE_MEMBER_KEY)
    );
  } catch {
    return null;
  }
}

function persistStoredActiveMemberId(
  memberId: string | null,
  rememberMe: boolean
): void {
  try {
    window.localStorage.removeItem(ACTIVE_MEMBER_KEY);
    window.sessionStorage.removeItem(ACTIVE_MEMBER_KEY);
    if (!memberId) return;
    if (rememberMe) {
      window.localStorage.setItem(ACTIVE_MEMBER_KEY, memberId);
    } else {
      window.sessionStorage.setItem(ACTIVE_MEMBER_KEY, memberId);
    }
  } catch {
    // Ignorar
  }
}

const EMPTY_DATASET: FamilyDataset = {
  family: {
    id: '',
    name: 'Mi Familia',
    email: '',
    createdAt: '',
  },
  members: [],
  availability: [],
  transports: [],
  events: [],
  medicalAppointments: [],
  shoppingList: [],
  giftList: [],
  tasks: [],
  santaDraw: null,
};

export function useFamilyData() {
  const [session, setSession] = useState<FamilyAuthSession | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [dataLoading, setDataLoading] = useState(true);
  const [dataset, setDataset] = useState<FamilyDataset>(EMPTY_DATASET);
  const [activeMemberId, setActiveMemberId] = useState<string | null>(() =>
    readStoredActiveMemberId()
  );
  const [lastRoleSelected, setLastRoleSelected] = useState<'admin' | 'child'>(
    'admin'
  );
  const [toasts, setToasts] = useState<ToastNotification[]>([]);

  const showToast = useCallback(
    (
      message: string,
      type: ToastNotification['type'] = 'success',
      durationMs = 3600
    ) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev, { id, message, type }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, durationMs);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const {
    permission: notificationPermission,
    notificationsEnabled,
    requestNotificationsPermission,
    notifyRemoteChange,
  } = useFamilyNotifications(showToast);

  const activeMemberIdRef = useRef<string | null>(activeMemberId);
  activeMemberIdRef.current = activeMemberId;

  const membersRef = useRef<FamilyMember[]>(dataset.members);
  membersRef.current = dataset.members;

  const notifyRemoteChangeRef = useRef(notifyRemoteChange);
  notifyRemoteChangeRef.current = notifyRemoteChange;

  useEffect(() => {
    const unsub = subscribeToAuth((nextSession) => {
      setSession(nextSession);
      setAuthReady(true);
      if (!nextSession) {
        setDataset(EMPTY_DATASET);
        setDataLoading(false);
      }
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (!session) return;
    let active = true;
    let unsubDataset: (() => void) | undefined;
    setDataLoading(true);

    ensureFamilyInitialized(session.familyId, session.email)
      .then(() => {
        if (!active) return;
        unsubDataset = subscribeToFamilyDataset(
          session.familyId,
          session.email,
          (nextData) => {
            if (active) setDataset(nextData);
          },
          () => {
            if (active) setDataLoading(false);
          },
          () => {
            if (active) {
              setDataLoading(false);
              showToast(
                'No pudimos leer los datos de Cloud Firestore. Revisá los permisos o tu conexión.',
                'warning'
              );
            }
          },
          (change) => {
            if (!active) return;
            notifyRemoteChangeRef.current(
              change,
              membersRef.current,
              activeMemberIdRef.current
            );
          }
        );
      })
      .catch(() => {
        if (active) {
          setDataLoading(false);
          showToast(
            'Error al conectar con Cloud Firestore. Revisá los permisos o la red.',
            'warning'
          );
        }
      });

    return () => {
      active = false;
      unsubDataset?.();
    };
  }, [session, showToast]);

  const persistRemote = useCallback(
    async (action: () => Promise<void>) => {
      try {
        await action();
        return true;
      } catch {
        showToast(
          'No se pudo guardar en Cloud Firestore. Verificá tu conexión.',
          'warning'
        );
        return false;
      }
    },
    [showToast]
  );

  const activeMember =
    dataset.members.find((m) => m.id === activeMemberId) ?? null;

  const isAdmin = activeMember?.role === 'admin';

  const selectMember = useCallback(
    (member: FamilyMember) => {
      setActiveMemberId(member.id);
      setLastRoleSelected(member.role);
      const remember = session?.rememberMe ?? getRememberMePreference();
      persistStoredActiveMemberId(member.id, remember);
    },
    [session?.rememberMe]
  );

  const clearActiveMember = useCallback(() => {
    setActiveMemberId(null);
    persistStoredActiveMemberId(null, true);
  }, []);

  const loginWithGoogle = useCallback(
    async (rememberMe: boolean) => {
      const nextSession = await signInWithGoogle(rememberMe);
      setSession(nextSession);
      showToast('¡Bienvenido a Nido!');
      return nextSession;
    },
    [showToast]
  );

  const login = useCallback(
    async (email: string, password: string, rememberMe: boolean) => {
      const nextSession = await signInFamily(email, password, rememberMe);
      setSession(nextSession);
      showToast('¡Bienvenido de nuevo a Nido!');
      return nextSession;
    },
    [showToast]
  );

  const register = useCallback(
    async (
      familyName: string,
      email: string,
      password: string,
      rememberMe: boolean
    ) => {
      const nextSession = await registerFamilyAccount(
        familyName,
        email,
        password,
        rememberMe
      );
      setSession(nextSession);
      showToast('¡Cuenta familiar creada con éxito!');
      return nextSession;
    },
    [showToast]
  );

  const logout = useCallback(async () => {
    await signOutFamily();
    setSession(null);
    clearActiveMember();
    showToast('Sesión familiar cerrada.', 'info');
  }, [clearActiveMember, showToast]);

  // --- Integrantes ---
  const saveMember = useCallback(
    async (member: Omit<FamilyMember, 'familyId'>) => {
      const familyId = session?.familyId || dataset.family.id;
      const scopedId =
        member.id && member.id.startsWith(`${familyId}_`)
          ? member.id
          : generateId('m', familyId);
      const formattedName = member.name
        .trim()
        .replace(/\s+/g, ' ')
        .split(' ')
        .filter(Boolean)
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ');
      const full: FamilyMember = {
        ...member,
        name: formattedName,
        id: scopedId,
        familyId,
      };
      const ok = await persistRemote(() =>
        saveEntity(FIRESTORE_COLLECTIONS.members, full)
      );
      if (ok) showToast(`¡Listo! Perfil de ${full.name} guardado.`);
    },
    [dataset.family.id, persistRemote, session?.familyId, showToast]
  );

  const deleteMember = useCallback(
    async (memberId: string) => {
      const target = dataset.members.find((m) => m.id === memberId);
      const ok = await persistRemote(() =>
        removeEntity(FIRESTORE_COLLECTIONS.members, memberId)
      );
      if (activeMemberId === memberId) clearActiveMember();
      if (ok) {
        showToast(`Perfil de ${target?.name || 'integrante'} eliminado.`, 'info');
      }
    },
    [activeMemberId, clearActiveMember, dataset.members, persistRemote, showToast]
  );

  const toggleLargeView = useCallback(
    async (memberId: string) => {
      const current = dataset.members.find((m) => m.id === memberId);
      if (!current) return;
      const updated: FamilyMember = { ...current, largeView: !current.largeView };
      const ok = await persistRemote(() =>
        saveEntity(FIRESTORE_COLLECTIONS.members, updated)
      );
      if (ok) {
        showToast(
          updated.largeView
            ? 'Vista Grande activada: letras más grandes y claras.'
            : 'Vista estándar activada.',
          'info'
        );
      }
    },
    [dataset.members, persistRemote, showToast]
  );

  // --- Traslados y Disponibilidad ---
  const claimTransport = useCallback(
    async (transportId: string, memberId: string) => {
      const item = dataset.transports.find((t) => t.id === transportId);
      if (!item) return;
      const updated: TransportItem = {
        ...item,
        assignedToId: memberId,
        updatedById: activeMemberId || memberId || undefined,
      };
      const ok = await persistRemote(() =>
        saveEntity(FIRESTORE_COLLECTIONS.transports, updated)
      );
      if (ok) {
        const who = dataset.members.find((m) => m.id === memberId)?.name || 'Vos';
        showToast(`¡Gracias ${who}! Te encargás de "${item.title}".`);
      }
    },
    [activeMemberId, dataset.members, dataset.transports, persistRemote, showToast]
  );

  const toggleTransportCompleted = useCallback(
    async (transportId: string) => {
      const item = dataset.transports.find((t) => t.id === transportId);
      if (!item) return;
      const updated: TransportItem = {
        ...item,
        completed: !item.completed,
        updatedById: activeMemberId || undefined,
      };
      const ok = await persistRemote(() =>
        saveEntity(FIRESTORE_COLLECTIONS.transports, updated)
      );
      if (ok) {
        showToast(
          updated.completed
            ? '¡Traslado marcado como realizado!'
            : 'Traslado marcado como pendiente.'
        );
      }
    },
    [activeMemberId, dataset.transports, persistRemote, showToast]
  );

  const saveTransport = useCallback(
    async (
      transport: Omit<TransportItem, 'id' | 'familyId'> & { id?: string }
    ) => {
      const familyId = session?.familyId || dataset.family.id;
      const full: TransportItem = {
        ...transport,
        id: transport.id || generateId('tr', familyId),
        familyId,
        updatedById: activeMemberId || undefined,
      };
      const ok = await persistRemote(() =>
        saveEntity(FIRESTORE_COLLECTIONS.transports, full)
      );
      if (ok) showToast('¡Listo! Traslado guardado.');
    },
    [activeMemberId, dataset.family.id, persistRemote, session?.familyId, showToast]
  );

  const deleteTransport = useCallback(
    async (transportId: string) => {
      const ok = await persistRemote(() =>
        removeEntity(FIRESTORE_COLLECTIONS.transports, transportId)
      );
      if (ok) showToast('Traslado eliminado.', 'info');
    },
    [persistRemote, showToast]
  );

  const toggleAvailability = useCallback(
    async (memberId: string, date: string, slot: TimeSlotKey) => {
      const familyId = session?.familyId || dataset.family.id;
      const existing = dataset.availability.find(
        (a) => a.memberId === memberId && a.date === date
      );
      const nextItem: AdultAvailability = existing
        ? {
            ...existing,
            slots: { ...existing.slots, [slot]: !existing.slots[slot] },
          }
        : {
            id: generateId('av', familyId),
            familyId,
            memberId,
            date,
            slots: {
              manana: slot === 'manana',
              tarde: slot === 'tarde',
              noche: slot === 'noche',
            },
          };

      const ok = await persistRemote(() =>
        saveEntity(FIRESTORE_COLLECTIONS.availability, nextItem)
      );
      if (ok) showToast('Disponibilidad actualizada.');
    },
    [
      dataset.availability,
      dataset.family.id,
      persistRemote,
      session?.familyId,
      showToast,
    ]
  );

  // --- Eventos y Cumpleaños ---
  const saveEvent = useCallback(
    async (
      eventData: Omit<FamilyEvent, 'id' | 'familyId'> & { id?: string }
    ) => {
      const familyId = session?.familyId || dataset.family.id;

      // Derivación automática de eventos nuevos relacionados con salud hacia Salud y Turnos Médicos
      if (!eventData.id && isMedicalEventText(eventData.title, eventData.notes)) {
        const cleanTitle = eventData.title.trim();
        const extractedDoctor = extractDoctorName(cleanTitle, eventData.notes);
        const medicalAppt: MedicalAppointment = {
          id: generateId('med', familyId),
          familyId,
          patientId: eventData.memberId,
          doctorName: extractedDoctor || 'Profesional a confirmar',
          specialty: cleanTitle.slice(0, 120) || 'Consulta médica',
          date: eventData.date,
          time: (eventData.time || '').trim().slice(0, 10),
          address:
            eventData.location?.trim().slice(0, 240) || 'Dirección a confirmar',
          companionId: null,
          importantReminder: eventData.notes?.trim().slice(0, 400) || undefined,
          updatedById: activeMemberId || eventData.memberId || undefined,
        };
        const ok = await persistRemote(() =>
          saveEntity(FIRESTORE_COLLECTIONS.medicalAppointments, medicalAppt)
        );
        if (ok) {
          showToast(
            'Detectamos que es un turno médico y lo guardamos directamente en la sección Salud y Turnos Médicos',
            'info',
            7000
          );
        }
        return;
      }

      const full: FamilyEvent = {
        ...eventData,
        id: eventData.id || generateId('ev', familyId),
        familyId,
        updatedById: activeMemberId || undefined,
      };
      const ok = await persistRemote(() =>
        saveEntity(FIRESTORE_COLLECTIONS.events, full)
      );
      if (ok) showToast('¡Listo! Evento guardado en el calendario.');
    },
    [activeMemberId, dataset.family.id, persistRemote, session?.familyId, showToast]
  );

  const deleteEvent = useCallback(
    async (eventId: string) => {
      const ok = await persistRemote(() =>
        removeEntity(FIRESTORE_COLLECTIONS.events, eventId)
      );
      if (ok) showToast('Evento eliminado del calendario.', 'info');
    },
    [persistRemote, showToast]
  );

  // --- Turnos Médicos ---
  const saveMedicalAppointment = useCallback(
    async (
      appt: Omit<MedicalAppointment, 'id' | 'familyId'> & { id?: string }
    ) => {
      const familyId = session?.familyId || dataset.family.id;
      const full: MedicalAppointment = {
        ...appt,
        id: appt.id || generateId('med', familyId),
        familyId,
        updatedById: activeMemberId || undefined,
      };
      const ok = await persistRemote(() =>
        saveEntity(FIRESTORE_COLLECTIONS.medicalAppointments, full)
      );
      if (ok) showToast('¡Listo! Turno médico guardado.');
    },
    [activeMemberId, dataset.family.id, persistRemote, session?.familyId, showToast]
  );

  const deleteMedicalAppointment = useCallback(
    async (apptId: string) => {
      const ok = await persistRemote(() =>
        removeEntity(FIRESTORE_COLLECTIONS.medicalAppointments, apptId)
      );
      if (ok) showToast('Turno médico eliminado.', 'info');
    },
    [persistRemote, showToast]
  );

  // --- Supermercado ---
  const addShoppingItem = useCallback(
    async (name: string, addedById: string) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      const familyId = session?.familyId || dataset.family.id;
      const full: ShoppingItem = {
        id: generateId('shop', familyId),
        familyId,
        name: trimmed,
        checked: false,
        addedById,
        updatedById: activeMemberId || addedById || undefined,
        createdAt: new Date().toISOString(),
      };
      const ok = await persistRemote(() =>
        saveEntity(FIRESTORE_COLLECTIONS.lists, full, { listType: 'shopping' })
      );
      if (ok) showToast(`¡Listo! "${trimmed}" agregado a la lista del súper.`);
    },
    [activeMemberId, dataset.family.id, persistRemote, session?.familyId, showToast]
  );

  const toggleShoppingItem = useCallback(
    async (itemId: string) => {
      const item = dataset.shoppingList.find((i) => i.id === itemId);
      if (!item) return;
      const updated: ShoppingItem = {
        ...item,
        checked: !item.checked,
        updatedById: activeMemberId || undefined,
      };
      await persistRemote(() =>
        saveEntity(FIRESTORE_COLLECTIONS.lists, updated, { listType: 'shopping' })
      );
    },
    [activeMemberId, dataset.shoppingList, persistRemote]
  );

  const deleteShoppingItem = useCallback(
    async (itemId: string) => {
      const ok = await persistRemote(() =>
        removeEntity(FIRESTORE_COLLECTIONS.lists, itemId)
      );
      if (ok) showToast('Producto quitado de la lista.', 'info');
    },
    [persistRemote, showToast]
  );

  const clearCheckedShoppingItems = useCallback(async () => {
    const checkedIds = dataset.shoppingList
      .filter((i) => i.checked)
      .map((i) => i.id);
    const ok = await persistRemote(async () => {
      await Promise.all(
        checkedIds.map((id) => removeEntity(FIRESTORE_COLLECTIONS.lists, id))
      );
    });
    if (ok) showToast('Productos ya comprados quitados de la lista.', 'info');
  }, [dataset.shoppingList, persistRemote, showToast]);

  // --- Regalos ---
  const saveGiftItem = useCallback(
    async (gift: Omit<GiftItem, 'id' | 'familyId'> & { id?: string }) => {
      const familyId = session?.familyId || dataset.family.id;
      const full: GiftItem = {
        ...gift,
        id: gift.id || generateId('gift', familyId),
        familyId,
        buyerId: null,
        updatedById: null,
      };
      const ok = await persistRemote(() =>
        saveEntity(FIRESTORE_COLLECTIONS.lists, full, { listType: 'gift' })
      );
      if (ok) {
        showToast(
          full.status === 'comprado'
            ? '¡Listo! Regalo marcado como comprado de forma anónima.'
            : '¡Listo! Idea de regalo guardada.'
        );
      }
    },
    [dataset.family.id, persistRemote, session?.familyId, showToast]
  );

  const deleteGiftItem = useCallback(
    async (giftId: string) => {
      const ok = await persistRemote(() =>
        removeEntity(FIRESTORE_COLLECTIONS.lists, giftId)
      );
      if (ok) showToast('Regalo eliminado de la lista.', 'info');
    },
    [persistRemote, showToast]
  );

  // --- Tareas de la Casa ---
  const toggleTask = useCallback(
    async (taskId: string) => {
      const task = dataset.tasks.find((t) => t.id === taskId);
      if (!task) return;
      const nextCompleted = !task.completed;
      const completerName =
        dataset.members.find((m) => m.id === activeMemberId)?.name || null;
      const updated: HouseholdTask = {
        ...task,
        completed: nextCompleted,
        completedByName: nextCompleted ? completerName : null,
        completedAt: nextCompleted ? new Date().toISOString() : null,
        updatedById: activeMemberId || undefined,
      };
      const ok = await persistRemote(() =>
        saveEntity(FIRESTORE_COLLECTIONS.tasks, updated)
      );
      if (ok) {
        showToast(
          updated.completed
            ? `¡Genial! Tarea "${task.title}" completada.`
            : 'Tarea marcada como pendiente.'
        );
      }
    },
    [activeMemberId, dataset.members, dataset.tasks, persistRemote, showToast]
  );

  const saveTask = useCallback(
    async (
      task: Omit<HouseholdTask, 'id' | 'familyId'> & { id?: string }
    ) => {
      const familyId = session?.familyId || dataset.family.id;
      const rawAssignees = Array.isArray(task.assignedTo)
        ? task.assignedTo
        : task.assignedToId && task.assignedToId !== 'any'
        ? [task.assignedToId]
        : ['any'];
      const cleanAssignees =
        rawAssignees.length === 0 || rawAssignees.includes('any')
          ? ['any']
          : Array.from(new Set(rawAssignees)).slice(0, 30);

      const full: HouseholdTask = {
        ...task,
        id: task.id || generateId('task', familyId),
        familyId,
        assignedTo: cleanAssignees,
        assignedToId:
          cleanAssignees.length === 1 && cleanAssignees[0] !== 'any'
            ? cleanAssignees[0]
            : null,
        completedByName: task.completed ? task.completedByName ?? null : null,
        completedAt: task.completed ? task.completedAt ?? null : null,
        updatedById: activeMemberId || undefined,
      };
      const ok = await persistRemote(() =>
        saveEntity(FIRESTORE_COLLECTIONS.tasks, full)
      );
      if (ok) showToast('¡Listo! Tarea guardada.');
    },
    [activeMemberId, dataset.family.id, persistRemote, session?.familyId, showToast]
  );

  const deleteTask = useCallback(
    async (taskId: string) => {
      const ok = await persistRemote(() =>
        removeEntity(FIRESTORE_COLLECTIONS.tasks, taskId)
      );
      if (ok) showToast('Tarea eliminada.', 'info');
    },
    [persistRemote, showToast]
  );

  // --- Sorteo de Papá Noel ---
  const handleToggleSantaCandidate = useCallback(
    async (memberId: string) => {
      const familyId = session?.familyId || dataset.family.id;
      if (!familyId) return;
      try {
        const result = await toggleSantaCandidate(
          familyId,
          memberId,
          activeMemberId || memberId
        );
        if (result.locked) {
          showToast(
            'Ya hay un Papá Noel elegido. Reiniciá el sorteo para modificar los postulados.',
            'info'
          );
        } else {
          showToast(
            result.joined
              ? '¡Te postulaste para el sorteo de Papá Noel!'
              : 'Te bajaste del sorteo de Papá Noel.',
            'info'
          );
        }
      } catch {
        showToast(
          'No se pudo actualizar tu postulación en Cloud Firestore.',
          'warning'
        );
      }
    },
    [activeMemberId, dataset.family.id, session?.familyId, showToast]
  );

  const handleSaveSantaWinner = useCallback(
    async (candidateIds: string[], winnerId: string) => {
      const familyId = session?.familyId || dataset.family.id;
      if (!familyId) return;
      if (!isMarianoProfile(activeMember)) {
        showToast('Solo Mariano puede girar la ruleta.', 'warning');
        return;
      }
      try {
        const result = await saveSantaWinner(
          familyId,
          candidateIds,
          winnerId,
          activeMemberId || winnerId
        );
        if (!result.saved) {
          showToast('Límite de 2 giros alcanzado.', 'warning');
          return;
        }
        const winnerName =
          dataset.members.find((m) => m.id === winnerId)?.name || 'Integrante';
        showToast(
          `¡${winnerName} será Papá Noel esta Navidad! (Giro ${result.spinCount} de 2)`
        );
      } catch {
        showToast(
          'No se pudo guardar el resultado en Cloud Firestore.',
          'warning'
        );
      }
    },
    [
      activeMember,
      activeMemberId,
      dataset.family.id,
      dataset.members,
      session?.familyId,
      showToast,
    ]
  );

  const handleResetSantaDraw = useCallback(async () => {
    const familyId = session?.familyId || dataset.family.id;
    if (!familyId) return;
    if (!isMarianoProfile(activeMember)) {
      showToast('Solo Mariano puede reiniciar el sorteo.', 'warning');
      return;
    }
    const validIds = (dataset.santaDraw?.candidateIds || []).filter((id) =>
      dataset.members.some((m) => m.id === id)
    );
    const ok = await persistRemote(() =>
      resetSantaDraw(familyId, validIds, activeMemberId || undefined)
    );
    if (ok) {
      showToast('Sorteo reiniciado. ¡Ya pueden volver a girar la ruleta!', 'info');
    }
  }, [
    activeMember,
    activeMemberId,
    dataset.family.id,
    dataset.members,
    dataset.santaDraw?.candidateIds,
    persistRemote,
    session?.familyId,
    showToast,
  ]);

  return {
    session,
    authReady,
    dataLoading,
    isUsingFirebase: isFirebaseConfigured(),
    dataset,
    activeMember,
    isAdmin,
    lastRoleSelected,
    toasts,
    dismissToast,
    showToast,
    notificationPermission,
    notificationsEnabled,
    requestNotificationsPermission,
    loginWithGoogle,
    login,
    register,
    logout,
    selectMember,
    clearActiveMember,
    saveMember,
    deleteMember,
    toggleLargeView,
    claimTransport,
    toggleTransportCompleted,
    saveTransport,
    deleteTransport,
    toggleAvailability,
    saveEvent,
    deleteEvent,
    saveMedicalAppointment,
    deleteMedicalAppointment,
    addShoppingItem,
    toggleShoppingItem,
    deleteShoppingItem,
    clearCheckedShoppingItems,
    saveGiftItem,
    deleteGiftItem,
    toggleTask,
    saveTask,
    deleteTask,
    toggleSantaCandidate: handleToggleSantaCandidate,
    saveSantaWinner: handleSaveSantaWinner,
    resetSantaDraw: handleResetSantaDraw,
  };
}
