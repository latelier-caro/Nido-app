import type { FamilyMember, HouseholdTask } from '../types/family';

/**
 * Resuelve los responsables de una tarea manteniendo compatibilidad
 * con tareas antiguas guardadas solo con `assignedToId`.
 */
export function resolveTaskAssignees(
  task: Pick<HouseholdTask, 'assignedTo' | 'assignedToId'>,
  members: FamilyMember[]
): {
  isAny: boolean;
  memberIds: string[];
  assignedMembers: FamilyMember[];
} {
  let rawIds: string[] = [];

  if (Array.isArray(task.assignedTo)) {
    if (task.assignedTo.length === 0 || task.assignedTo.includes('any')) {
      return { isAny: true, memberIds: [], assignedMembers: [] };
    }
    rawIds = task.assignedTo.filter(
      (id): id is string => typeof id === 'string' && id.trim().length > 0
    );
  } else if (
    typeof task.assignedToId === 'string' &&
    task.assignedToId.trim().length > 0
  ) {
    if (task.assignedToId === 'any') {
      return { isAny: true, memberIds: [], assignedMembers: [] };
    }
    rawIds = [task.assignedToId];
  } else {
    return { isAny: true, memberIds: [], assignedMembers: [] };
  }

  const assignedMembers = rawIds
    .map((id) => members.find((m) => m.id === id) || null)
    .filter((m): m is FamilyMember => m !== null);

  if (assignedMembers.length === 0 && rawIds.length === 0) {
    return { isAny: true, memberIds: [], assignedMembers: [] };
  }

  return {
    isAny: false,
    memberIds: rawIds,
    assignedMembers,
  };
}

export function isTaskVisibleForMember(
  task: Pick<HouseholdTask, 'assignedTo' | 'assignedToId'>,
  memberId: string
): boolean {
  if (Array.isArray(task.assignedTo)) {
    if (task.assignedTo.length === 0 || task.assignedTo.includes('any')) {
      return true;
    }
    return task.assignedTo.includes(memberId);
  }
  if (
    typeof task.assignedToId === 'string' &&
    task.assignedToId.trim().length > 0
  ) {
    return task.assignedToId === 'any' || task.assignedToId === memberId;
  }
  return true;
}

export function formatTaskAssigneesLabel(
  task: Pick<HouseholdTask, 'assignedTo' | 'assignedToId'>,
  members: FamilyMember[]
): string {
  const { isAny, assignedMembers } = resolveTaskAssignees(task, members);
  if (isAny) return 'Cualquiera';
  if (assignedMembers.length === 0) return 'Familia';
  return assignedMembers.map((m) => m.name).join(', ');
}
