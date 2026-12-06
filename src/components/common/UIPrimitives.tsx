import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  History,
  Info,
  X,
} from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { MEMBER_COLORS } from '../../data/seedData';
import type { FamilyMember, ToastNotification } from '../../types/family';
import { PresetAvatarSvg } from './AvatarPresets';

interface MemberAvatarProps {
  member?: FamilyMember | null;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  fallbackName?: string;
}

export function MemberAvatar({
  member,
  size = 'md',
  fallbackName = '?',
}: MemberAvatarProps) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [member?.avatarUrl]);

  const sizeClasses = {
    sm: 'w-9 h-9 text-sm',
    md: 'w-11 h-11 text-base',
    lg: 'w-16 h-16 text-xl',
    xl: 'w-28 h-28 sm:w-32 sm:h-32 text-3xl',
  }[size];

  const colorStyle = member ? MEMBER_COLORS[member.color] : MEMBER_COLORS.sage;
  const initials = (member?.name || fallbackName)
    .trim()
    .split(' ')
    .slice(0, 2)
    .map((p) => p.charAt(0).toUpperCase())
    .join('');

  if (member?.avatarUrl?.startsWith('preset:')) {
    return (
      <div
        aria-label={`Avatar de ${member.name}`}
        className={`${sizeClasses} rounded-full overflow-hidden shrink-0 border-2 border-white shadow-sm bg-[#F3EFE6]`}
      >
        <PresetAvatarSvg presetId={member.avatarUrl} />
      </div>
    );
  }

  if (member?.avatarUrl && !imgError) {
    return (
      <img
        src={member.avatarUrl}
        alt={`Foto de ${member.name}`}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`${sizeClasses} rounded-full object-cover shrink-0 border-2 border-white shadow-sm bg-[#F3EFE6]`}
      />
    );
  }

  return (
    <div
      aria-label={`Avatar de ${member?.name || fallbackName}`}
      className={`${sizeClasses} ${colorStyle.softBg} ${colorStyle.softText} rounded-full flex items-center justify-center font-bold shrink-0 border-2 border-white shadow-sm`}
    >
      {initials || '?'}
    </div>
  );
}

interface ToastContainerProps {
  toasts: ToastNotification[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed top-4 left-1/2 -translate-x-1/2 z-50 flex flex-col gap-2 w-[calc(100%-2rem)] max-w-lg pointer-events-none"
    >
      {toasts.map((toast) => {
        const style =
          toast.type === 'warning'
            ? 'bg-[#FEF4E6] border-[#E6B87A] text-[#5E3507]'
            : toast.type === 'info'
            ? 'bg-[#EBF3FA] border-[#A6C8E5] text-[#163652]'
            : 'bg-[#E8F3ED] border-[#96C8AF] text-[#163D2C]';

        const Icon =
          toast.type === 'warning'
            ? AlertTriangle
            : toast.type === 'info'
            ? Info
            : CheckCircle2;

        return (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto flex items-center justify-between gap-3 px-5 py-4 rounded-2xl border-2 shadow-lg ${style}`}
          >
            <div className="flex items-center gap-3">
              <Icon className="w-6 h-6 shrink-0" aria-hidden="true" />
              <p className="font-semibold text-base leading-snug">{toast.message}</p>
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              className="min-h-[40px] px-3 py-1.5 rounded-xl bg-white/80 hover:bg-white text-sm font-semibold transition-colors shrink-0 flex items-center gap-1"
            >
              <X className="w-4 h-4" aria-hidden="true" />
              <span>Cerrar</span>
            </button>
          </div>
        );
      })}
    </div>
  );
}

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Sí, eliminar',
  cancelLabel = 'Cancelar',
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1C2522]/45 backdrop-blur-xs"
    >
      <div className="w-full max-w-md bg-white rounded-3xl border border-[#E6E1D6] p-6 sm:p-7 shadow-xl">
        <div className="flex items-start gap-3 mb-3">
          <div className="w-11 h-11 rounded-2xl bg-[#FEF3F2] text-[#B42318] flex items-center justify-center shrink-0">
            <AlertTriangle className="w-6 h-6" aria-hidden="true" />
          </div>
          <div>
            <h2
              id="confirm-dialog-title"
              className="text-xl font-bold text-[#1C2522] leading-snug"
            >
              {title}
            </h2>
            <p className="mt-2 text-base text-[#4B5853] leading-relaxed">{description}</p>
          </div>
        </div>
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="nido-btn min-h-[48px] px-5 py-3 rounded-2xl border border-[#D4CEC2] bg-[#FBF9F5] hover:bg-[#F3EFE6] text-[#1C2522] font-semibold text-base transition-colors"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="nido-btn min-h-[48px] px-5 py-3 rounded-2xl bg-[#B42318] hover:bg-[#911B12] text-white font-semibold text-base transition-colors"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

interface FinishedHistoryAccordionProps {
  count: number;
  children: ReactNode;
  compact?: boolean;
}

export function FinishedHistoryAccordion({
  count,
  children,
  compact = false,
}: FinishedHistoryAccordionProps) {
  const [expanded, setExpanded] = useState(false);

  if (count <= 0) return null;

  return (
    <section className="rounded-3xl border border-[#D4CEC2] bg-[#F7F4ED] overflow-hidden">
      <button
        type="button"
        aria-expanded={expanded}
        onClick={() => setExpanded((prev) => !prev)}
        className={`w-full flex items-center justify-between gap-3 text-left transition-colors hover:bg-[#EFEBE0] ${
          compact ? 'min-h-[48px] px-4 py-3' : 'min-h-[56px] px-5 sm:px-6 py-4'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`${
              compact ? 'w-8 h-8 rounded-xl' : 'w-10 h-10 rounded-2xl'
            } bg-[#E7E2D8] text-[#3B4440] flex items-center justify-center shrink-0`}
          >
            <History className={compact ? 'w-4 h-4' : 'w-5 h-5'} aria-hidden="true" />
          </div>
          <span
            className={`font-bold text-[#1C2522] truncate ${
              compact ? 'text-base' : 'nido-subtitle text-lg sm:text-xl'
            }`}
          >
            Finalizados / Historial ({count})
          </span>
        </div>

        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#4B5853] shrink-0">
          <span>{expanded ? 'Ocultar' : 'Ver historial'}</span>
          {expanded ? (
            <ChevronUp className="w-5 h-5" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-5 h-5" aria-hidden="true" />
          )}
        </span>
      </button>

      {expanded && (
        <div
          className={`border-t border-[#E2DDD2] ${
            compact ? 'p-3.5' : 'p-5 sm:p-6'
          }`}
        >
          {children}
        </div>
      )}
    </section>
  );
}

