import { Delete, Lock, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { FamilyMember } from '../../types/family';
import { MemberAvatar } from '../common/UIPrimitives';

interface PinModalProps {
  member: FamilyMember | null;
  onSuccess: (member: FamilyMember) => void;
  onCancel: () => void;
}

export function PinModal({ member, onSuccess, onCancel }: PinModalProps) {
  const [digits, setDigits] = useState('');
  const [error, setError] = useState(false);

  useEffect(() => {
    setDigits('');
    setError(false);
  }, [member?.id]);

  useEffect(() => {
    if (!member) return;

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onCancel();
      } else if (e.key === 'Backspace') {
        setDigits((prev) => prev.slice(0, -1));
        setError(false);
      } else if (/^[0-9]$/.test(e.key)) {
        handlePressDigit(e.key);
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [member, digits]);

  if (!member) return null;

  function handlePressDigit(d: string) {
    if (!member) return;
    if (digits.length >= 4) return;
    const next = digits + d;
    setDigits(next);
    setError(false);

    if (next.length === 4) {
      if (next === member.pinCode) {
        onSuccess(member);
      } else {
        setError(true);
        window.setTimeout(() => {
          setDigits('');
        }, 450);
      }
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pin-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1C2522]/50 backdrop-blur-xs"
    >
      <div className="w-full max-w-sm bg-white rounded-3xl border border-[#E6E1D6] p-6 sm:p-7 shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2 text-[#2D6A4F] font-semibold text-base">
            <Lock className="w-5 h-5" aria-hidden="true" />
            <span>Perfil protegido</span>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[44px] px-3 py-2 rounded-xl bg-[#F3EFE6] hover:bg-[#E6E1D6] text-[#1C2522] font-semibold text-sm flex items-center gap-1"
          >
            <X className="w-4 h-4" aria-hidden="true" />
            <span>Cancelar</span>
          </button>
        </div>

        <div className="flex flex-col items-center text-center mb-6">
          <MemberAvatar member={member} size="lg" />
          <h2 id="pin-modal-title" className="mt-3 text-2xl font-bold text-[#1C2522]">
            Hola, {member.name}
          </h2>
          <p className="mt-1 text-base text-[#4B5853]">
            Ingresá tu PIN de 4 números para entrar
          </p>
          {member.id.endsWith('m-mama') && member.pinCode === '1234' && (
            <p className="mt-1.5 text-sm font-medium text-[#2B5B84]">
              PIN de ejemplo: 1234
            </p>
          )}
        </div>

        {/* Indicadores de los 4 dígitos */}
        <div
          aria-label={`PIN ingresado: ${digits.length} de 4 dígitos`}
          className="flex justify-center gap-4 mb-4"
        >
          {[0, 1, 2, 3].map((idx) => {
            const filled = idx < digits.length;
            return (
              <div
                key={idx}
                className={`w-12 h-14 rounded-2xl border-2 flex items-center justify-center text-2xl font-bold transition-colors ${
                  error
                    ? 'border-[#B42318] bg-[#FEF3F2] text-[#B42318]'
                    : filled
                    ? 'border-[#2D6A4F] bg-[#E8F3ED] text-[#1C2522]'
                    : 'border-[#D4CEC2] bg-[#FBF9F5] text-[#4B5853]'
                }`}
              >
                {filled ? '●' : ''}
              </div>
            );
          })}
        </div>

        {error && (
          <p role="alert" className="text-center text-base font-semibold text-[#B42318] mb-3">
            PIN incorrecto. Probá de nuevo.
          </p>
        )}

        {/* Teclado numérico grande */}
        <div className="grid grid-cols-3 gap-3 mt-2">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((num) => (
            <button
              key={num}
              type="button"
              onClick={() => handlePressDigit(num)}
              className="min-h-[60px] rounded-2xl bg-[#FBF9F5] hover:bg-[#F3EFE6] active:bg-[#E8F3ED] border border-[#E6E1D6] text-2xl font-bold text-[#1C2522] tabular-nums transition-colors"
            >
              {num}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setDigits('');
              setError(false);
            }}
            className="min-h-[60px] rounded-2xl bg-[#F3EFE6] hover:bg-[#E6E1D6] text-base font-semibold text-[#1C2522] transition-colors"
          >
            Limpiar
          </button>
          <button
            type="button"
            onClick={() => handlePressDigit('0')}
            className="min-h-[60px] rounded-2xl bg-[#FBF9F5] hover:bg-[#F3EFE6] active:bg-[#E8F3ED] border border-[#E6E1D6] text-2xl font-bold text-[#1C2522] tabular-nums transition-colors"
          >
            0
          </button>
          <button
            type="button"
            onClick={() => {
              setDigits((prev) => prev.slice(0, -1));
              setError(false);
            }}
            className="min-h-[60px] rounded-2xl bg-[#F3EFE6] hover:bg-[#E6E1D6] text-base font-semibold text-[#1C2522] flex items-center justify-center gap-1 transition-colors"
          >
            <Delete className="w-5 h-5" aria-hidden="true" />
            <span>Borrar</span>
          </button>
        </div>
      </div>
    </div>
  );
}
