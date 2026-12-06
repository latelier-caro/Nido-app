import { useCallback, useEffect, useRef, useState } from 'react';
import type { RemoteFamilyChange } from '../firebase/firebaseService';
import type { FamilyMember, ToastNotification } from '../types/family';

export type NotificationPermissionState = NotificationPermission | 'unsupported';

const NOTIFICATIONS_ENABLED_KEY = 'nido_notifications_enabled';

function readInitialEnabled(): boolean {
  try {
    const raw = window.localStorage.getItem(NOTIFICATIONS_ENABLED_KEY);
    return raw === null ? true : raw === 'true';
  } catch {
    return true;
  }
}

function getCurrentPermission(): NotificationPermissionState {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function dispatchNativeNotification(
  title: string,
  body: string,
  tag: string
): Promise<void> {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;

  const options: NotificationOptions = {
    body,
    icon: '/pwa-192x192.png',
    badge: '/pwa-192x192.png',
    tag,
  };

  try {
    if ('serviceWorker' in navigator) {
      const registration = await navigator.serviceWorker.getRegistration();
      if (registration && typeof registration.showNotification === 'function') {
        await registration.showNotification(title, options);
        return;
      }
    }
  } catch {
    // Fallback a new Notification
  }

  try {
    new Notification(title, options);
  } catch {
    // Algunos navegadores móviles solo permiten showNotification vía Service Worker
  }
}

export function useFamilyNotifications(
  showToast: (message: string, type?: ToastNotification['type']) => void
) {
  const [permission, setPermission] = useState<NotificationPermissionState>(
    () => getCurrentPermission()
  );
  const [notificationsEnabled, setNotificationsEnabled] = useState<boolean>(() =>
    readInitialEnabled()
  );

  const notificationsEnabledRef = useRef(notificationsEnabled);
  notificationsEnabledRef.current = notificationsEnabled;

  const recentEventsRef = useRef<Map<string, number>>(new Map());

  useEffect(() => {
    setPermission(getCurrentPermission());
  }, []);

  const persistEnabled = useCallback((next: boolean) => {
    setNotificationsEnabled(next);
    try {
      window.localStorage.setItem(NOTIFICATIONS_ENABLED_KEY, String(next));
    } catch {
      // Ignorar
    }
  }, []);

  const requestNotificationsPermission = useCallback(async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setPermission('unsupported');
      showToast(
        'Para activar notificaciones en iPhone, instalá Nido en tu pantalla de inicio (Compartir → Agregar a inicio).',
        'info'
      );
      return;
    }

    if (Notification.permission === 'denied') {
      setPermission('denied');
      showToast(
        'Las notificaciones están bloqueadas en tu navegador. Habilitalas desde la configuración del sitio.',
        'warning'
      );
      return;
    }

    if (Notification.permission === 'granted') {
      const next = !notificationsEnabledRef.current;
      persistEnabled(next);
      showToast(
        next
          ? '¡Listo! Notificaciones familiares activadas.'
          : 'Notificaciones pausadas en este dispositivo.',
        next ? 'success' : 'info'
      );
      return;
    }

    try {
      const result = await Notification.requestPermission();
      setPermission(result);
      if (result === 'granted') {
        persistEnabled(true);
        showToast('¡Listo! Notificaciones familiares activadas.');
        void dispatchNativeNotification(
          'Nido · Notificaciones activas',
          'Te avisaremos cuando otro integrante sume o cambie tareas, compras o turnos.',
          'nido-notifications-ready'
        );
      } else if (result === 'denied') {
        showToast(
          'Permiso rechazado. Podés activar las notificaciones más tarde desde la configuración del navegador.',
          'warning'
        );
      }
    } catch {
      showToast(
        'No pudimos solicitar permiso de notificaciones en este navegador.',
        'warning'
      );
    }
  }, [persistEnabled, showToast]);

  const notifyRemoteChange = useCallback(
    (
      change: RemoteFamilyChange,
      members: FamilyMember[],
      currentMemberId: string | null
    ) => {
      if (!currentMemberId) return;

      const { collectionName, docId, changeType, data } = change;

      // Determinar quién realizó el cambio
      const fallbackActorId =
        collectionName === 'lists'
          ? (data.addedById as string | undefined)
          : collectionName === 'transports'
          ? ((data.assignedToId as string | undefined) ??
            (data.forMemberId as string | undefined))
          : collectionName === 'events'
          ? (data.memberId as string | undefined)
          : collectionName === 'medicalAppointments'
          ? ((data.companionId as string | undefined) ??
            (data.patientId as string | undefined))
          : collectionName === 'tasks'
          ? Array.isArray(data.assignedTo) &&
            typeof data.assignedTo[0] === 'string' &&
            data.assignedTo[0] !== 'any'
            ? (data.assignedTo[0] as string)
            : (data.assignedToId as string | undefined)
          : undefined;

      const actorId =
        (typeof data.updatedById === 'string' && data.updatedById) ||
        fallbackActorId;

      // Ignorar cambios hechos por el mismo usuario actual
      if (actorId && actorId === currentMemberId) {
        return;
      }

      const actorName =
        members.find((m) => m.id === actorId)?.name || 'Un integrante';

      let title = '';
      let body = '';

      if (collectionName === 'tasks') {
        const taskTitle = String(data.title || 'Tarea del hogar');
        title = changeType === 'added' ? 'Nido · Nueva tarea' : 'Nido · Tarea actualizada';
        const action =
          changeType === 'added'
            ? 'agregó una tarea'
            : data.completed
            ? 'completó la tarea'
            : 'actualizó la tarea';
        body = `${actorName} ${action}: "${taskTitle}"`;
      } else if (collectionName === 'lists') {
        if (data.listType !== 'shopping') return;
        const itemName = String(data.name || 'Producto');
        title =
          changeType === 'added'
            ? 'Nido · Lista del súper'
            : 'Nido · Súper actualizado';
        const action =
          changeType === 'added'
            ? 'agregó a la lista de compras'
            : data.checked
            ? 'tachó de la lista de compras'
            : 'actualizó en la lista de compras';
        body = `${actorName} ${action}: "${itemName}"`;
      } else if (collectionName === 'medicalAppointments') {
        const label = String(
          data.specialty || data.doctorName || 'Turno médico'
        );
        title =
          changeType === 'added'
            ? 'Nido · Nuevo turno médico'
            : 'Nido · Turno médico actualizado';
        const action =
          changeType === 'added'
            ? 'agendó un turno médico'
            : 'modificó un turno médico';
        body = `${actorName} ${action}: "${label}"`;
      } else if (collectionName === 'events') {
        const eventTitle = String(data.title || 'Evento familiar');
        title =
          changeType === 'added' ? 'Nido · Nuevo evento' : 'Nido · Evento actualizado';
        const action =
          changeType === 'added'
            ? 'agregó un evento'
            : 'actualizó un evento';
        body = `${actorName} ${action}: "${eventTitle}"`;
      } else if (collectionName === 'transports') {
        const transportTitle = String(data.title || 'Traslado');
        title =
          changeType === 'added'
            ? 'Nido · Nuevo traslado'
            : 'Nido · Traslado actualizado';
        const action =
          changeType === 'added'
            ? 'agregó un traslado'
            : data.completed
            ? 'completó el traslado'
            : data.assignedToId && data.assignedToId === actorId
            ? 'se encargó del traslado'
            : 'actualizó el traslado';
        body = `${actorName} ${action}: "${transportTitle}"`;
      } else if (collectionName === 'santaDraws') {
        if (typeof data.winnerId !== 'string' || !data.winnerId) return;
        const winnerName =
          members.find((m) => m.id === data.winnerId)?.name || 'Un integrante';
        const yearLabel =
          typeof data.year === 'number' ? ` ${data.year}` : '';
        title = 'Nido · Sorteo de Papá Noel';
        body = `¡${winnerName} será Papá Noel esta Navidad${yearLabel}!`;
      } else {
        return;
      }

      // Evitar duplicados inmediatos para el mismo cambio
      const signature = `${collectionName}:${docId}:${changeType}:${body}`;
      const now = Date.now();
      const prevTs = recentEventsRef.current.get(signature);
      if (prevTs && now - prevTs < 3000) return;
      recentEventsRef.current.set(signature, now);

      showToast(body, 'info');

      if (
        getCurrentPermission() === 'granted' &&
        notificationsEnabledRef.current
      ) {
        void dispatchNativeNotification(title, body, `${collectionName}-${docId}`);
      }
    },
    [showToast]
  );

  return {
    permission,
    notificationsEnabled: permission === 'granted' && notificationsEnabled,
    requestNotificationsPermission,
    notifyRemoteChange,
  };
}
