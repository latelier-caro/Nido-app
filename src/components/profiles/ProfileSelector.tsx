import { Home, Lock, LogOut, Settings, ShieldCheck, UserPlus } from 'lucide-react';
import { useState } from 'react';
import type { NotificationPermissionState } from '../../hooks/useFamilyNotifications';
import type { Family, FamilyMember } from '../../types/family';
import {
  NotificationPermissionButton,
  PWAInstallButton,
} from '../common/PWAControls';
import { MemberAvatar } from '../common/UIPrimitives';
import { ManageProfilesModal } from './ManageProfilesModal';
import { PinModal } from './PinModal';

interface ProfileSelectorProps {
  family: Family;
  members: FamilyMember[];
  lastRoleSelected: 'admin' | 'child';
  notificationPermission: NotificationPermissionState;
  notificationsEnabled: boolean;
  onRequestNotificationsPermission: () => void;
  onSelectMember: (member: FamilyMember) => void;
  onSaveMember: (member: Omit<FamilyMember, 'familyId'>) => Promise<void>;
  onDeleteMember: (memberId: string) => Promise<void>;
  onLogout: () => Promise<void>;
}

export function ProfileSelector({
  family,
  members,
  lastRoleSelected,
  notificationPermission,
  notificationsEnabled,
  onRequestNotificationsPermission,
  onSelectMember,
  onSaveMember,
  onDeleteMember,
  onLogout,
}: ProfileSelectorProps) {
  const [pinTarget, setPinTarget] = useState<FamilyMember | null>(null);
  const [manageMode, setManageMode] = useState<'list' | 'add' | null>(null);
  const [adminUnlocked, setAdminUnlocked] = useState(lastRoleSelected === 'admin');
  const [unlockActionAfterPin, setUnlockActionAfterPin] = useState<'list' | 'add' | null>(
    null
  );

  function handleMemberCardClick(member: FamilyMember) {
    if (member.role === 'admin' && member.pinEnabled) {
      setUnlockActionAfterPin(null);
      setPinTarget(member);
      return;
    }
    onSelectMember(member);
  }

  function handleAdminUnlockRequest(desiredModal: 'list' | 'add') {
    const protectedAdmin = members.find((m) => m.role === 'admin' && m.pinEnabled);
    if (protectedAdmin) {
      setUnlockActionAfterPin(desiredModal);
      setPinTarget(protectedAdmin);
    } else {
      setAdminUnlocked(true);
      setManageMode(desiredModal);
    }
  }

  return (
    <div className="min-h-screen bg-[#FBF9F5] flex flex-col">
      {/* Cabecera simple */}
      <header className="w-full max-w-6xl mx-auto px-5 sm:px-8 py-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#E8F3ED] text-[#2D6A4F] flex items-center justify-center shrink-0">
            <Home className="w-6 h-6" aria-hidden="true" />
          </div>
          <div>
            <span className="font-display text-2xl font-bold text-[#1C2522] tracking-tight">
              Nido
            </span>
            <p className="text-sm text-[#4B5853]">{family.name}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <NotificationPermissionButton
            permission={notificationPermission}
            enabled={notificationsEnabled}
            onClick={onRequestNotificationsPermission}
            compact
          />
          <PWAInstallButton compact />
          <button
            type="button"
            onClick={onLogout}
            className="min-h-[44px] px-4 py-2 rounded-2xl border border-[#D4CEC2] bg-white hover:bg-[#F3EFE6] text-[#1C2522] font-semibold text-sm flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            <span>Cerrar sesión familiar</span>
          </button>
        </div>
      </header>

      {/* Selector de Perfiles estilo Streaming */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-5 sm:px-8 py-6 sm:py-10 flex flex-col items-center justify-center">
        <div className="text-center mb-10">
          <h1 className="font-display text-4xl sm:text-5xl font-bold text-[#1C2522] tracking-tight">
            ¿Quién sos?
          </h1>
          <p className="mt-3 text-lg text-[#4B5853] max-w-xl mx-auto">
            Tocá tu foto para ver tus traslados, tareas y el resumen familiar de hoy.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 w-full">
          {members.map((member) => (
            <button
              key={member.id}
              type="button"
              onClick={() => handleMemberCardClick(member)}
              className="group bg-white hover:bg-[#FAFDFB] rounded-3xl border-2 border-[#E6E1D6] hover:border-[#2D6A4F] p-6 flex flex-col items-center text-center transition-all duration-150 shadow-xs hover:shadow-md focus-visible:border-[#2D6A4F]"
            >
              <MemberAvatar member={member} size="xl" />
              <span
                translate="no"
                className="mt-5 font-display text-2xl font-bold text-[#1C2522] group-hover:text-[#2D6A4F] transition-colors notranslate"
              >
                {member.name}
              </span>
              <span className="mt-1 text-base font-medium text-[#4B5853]">
                {member.relation} · {member.role === 'admin' ? 'Adulto' : 'Juvenil'}
              </span>

              {(member.largeView || (member.role === 'admin' && member.pinEnabled)) && (
                <div className="mt-3 pt-3 border-t border-[#F0ECE2] w-full flex flex-col items-center gap-1 text-sm font-medium text-[#4B5853]">
                  {member.largeView && (
                    <span className="text-[#2B5B84]">Vista Grande activada</span>
                  )}
                  {member.role === 'admin' && member.pinEnabled && (
                    <span className="inline-flex items-center gap-1 text-[#2D6A4F]">
                      <Lock className="w-4 h-4" aria-hidden="true" />
                      <span>Entrada con PIN</span>
                    </span>
                  )}
                </div>
              )}
            </button>
          ))}
        </div>

        {/* Botones de Administración: visibles solo para Administradores */}
        <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
          {adminUnlocked ? (
            <>
              <button
                type="button"
                onClick={() => setManageMode('add')}
                className="min-h-[52px] px-6 py-3 rounded-2xl bg-[#2D6A4F] hover:bg-[#23543E] text-white font-semibold text-base flex items-center gap-2 transition-colors"
              >
                <UserPlus className="w-5 h-5" aria-hidden="true" />
                <span>Agregar integrante</span>
              </button>
              <button
                type="button"
                onClick={() => setManageMode('list')}
                className="min-h-[52px] px-6 py-3 rounded-2xl border border-[#D4CEC2] bg-white hover:bg-[#F3EFE6] text-[#1C2522] font-semibold text-base flex items-center gap-2 transition-colors"
              >
                <Settings className="w-5 h-5" aria-hidden="true" />
                <span>Administrar perfiles</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => handleAdminUnlockRequest('list')}
              className="min-h-[48px] px-5 py-3 rounded-2xl border border-[#D4CEC2] bg-white hover:bg-[#F3EFE6] text-[#4B5853] hover:text-[#1C2522] font-semibold text-base flex items-center gap-2 transition-colors"
            >
              <ShieldCheck className="w-5 h-5" aria-hidden="true" />
              <span>Soy adulto · Administrar perfiles</span>
            </button>
          )}
        </div>
      </main>

      <PinModal
        member={pinTarget}
        onCancel={() => {
          setPinTarget(null);
          setUnlockActionAfterPin(null);
        }}
        onSuccess={(verifiedMember) => {
          setPinTarget(null);
          if (unlockActionAfterPin) {
            setAdminUnlocked(true);
            setManageMode(unlockActionAfterPin);
            setUnlockActionAfterPin(null);
          } else {
            onSelectMember(verifiedMember);
          }
        }}
      />

      <ManageProfilesModal
        open={manageMode !== null}
        initialMode={manageMode || 'list'}
        members={members}
        onSaveMember={onSaveMember}
        onDeleteMember={onDeleteMember}
        onClose={() => setManageMode(null)}
      />
    </div>
  );
}
