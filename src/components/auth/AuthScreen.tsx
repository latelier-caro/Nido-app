import { Eye, EyeOff, Home, Lock, LogIn, UserPlus } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { PWAInstallButton } from '../common/PWAControls';

interface AuthScreenProps {
  onGoogleLogin: (rememberMe: boolean) => Promise<unknown>;
  onLogin: (email: string, password: string, rememberMe: boolean) => Promise<unknown>;
  onRegister: (
    familyName: string,
    email: string,
    password: string,
    rememberMe: boolean
  ) => Promise<unknown>;
}

export function AuthScreen({ onGoogleLogin, onLogin, onRegister }: AuthScreenProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [familyName, setFamilyName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleGoogleClick() {
    setError(null);
    setLoading(true);
    try {
      await onGoogleLogin(rememberMe);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'No pudimos iniciar sesión con Google.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password.trim()) {
      setError('Por favor escribí el correo y la contraseña de la familia.');
      return;
    }
    setLoading(true);
    try {
      if (mode === 'login') {
        await onLogin(email, password, rememberMe);
      } else {
        await onRegister(familyName || 'Nuestra Familia', email, password, rememberMe);
      }
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'No pudimos iniciar sesión. Verificá los datos.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#FBF9F5] flex flex-col justify-center items-center px-4 py-10">
      <div className="w-full max-w-lg bg-white rounded-3xl border border-[#E6E1D6] p-7 sm:p-10 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-[#E8F3ED] text-[#2D6A4F] flex items-center justify-center shrink-0">
              <Home className="w-6 h-6" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-[#1C2522] tracking-tight">Nido</h1>
              <p className="text-base text-[#4B5853]">Organización simple para toda la familia</p>
            </div>
          </div>
          <PWAInstallButton compact />
        </div>

        {/* Opción principal: Google Sign-In */}
        <button
          type="button"
          disabled={loading}
          onClick={handleGoogleClick}
          className="w-full min-h-[56px] px-6 py-3.5 rounded-2xl bg-[#2D6A4F] hover:bg-[#23543E] disabled:opacity-60 text-white font-bold text-lg transition-colors flex items-center justify-center gap-3"
        >
          <LogIn className="w-5 h-5" aria-hidden="true" />
          <span>{loading ? 'Conectando...' : 'Entrar con Google'}</span>
        </button>

        <label className="mt-4 flex items-center gap-3 min-h-[48px] px-4 py-3 rounded-2xl bg-[#FBF9F5] border border-[#E6E1D6] cursor-pointer">
          <input
            type="checkbox"
            checked={rememberMe}
            onChange={(e) => setRememberMe(e.target.checked)}
            className="w-6 h-6 accent-[#2D6A4F] rounded cursor-pointer shrink-0"
          />
          <span className="text-base font-medium text-[#1C2522]">
            Mantener sesión iniciada en este dispositivo
          </span>
        </label>

        {error && (
          <div
            role="alert"
            className="mt-4 p-4 rounded-2xl bg-[#FEF3F2] border border-[#F5C2BE] text-[#B42318] text-base font-medium"
          >
            {error}
          </div>
        )}

        <div className="my-6 flex items-center gap-3">
          <div className="h-px flex-1 bg-[#E6E1D6]" />
          <span className="text-sm font-semibold text-[#4B5853]">
            O usar correo y contraseña
          </span>
          <div className="h-px flex-1 bg-[#E6E1D6]" />
        </div>

        <div className="flex gap-2 p-1.5 bg-[#F3EFE6] rounded-2xl mb-5">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className={`flex-1 min-h-[46px] px-4 py-2 rounded-xl font-semibold text-base transition-colors flex items-center justify-center gap-2 ${
              mode === 'login'
                ? 'bg-white text-[#1C2522] shadow-xs'
                : 'text-[#4B5853] hover:text-[#1C2522]'
            }`}
          >
            <LogIn className="w-5 h-5" aria-hidden="true" />
            <span>Ingresar</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError(null);
            }}
            className={`flex-1 min-h-[46px] px-4 py-2 rounded-xl font-semibold text-base transition-colors flex items-center justify-center gap-2 ${
              mode === 'register'
                ? 'bg-white text-[#1C2522] shadow-xs'
                : 'text-[#4B5853] hover:text-[#1C2522]'
            }`}
          >
            <UserPlus className="w-5 h-5" aria-hidden="true" />
            <span>Crear familia</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <div>
              <label
                htmlFor="auth-family-name"
                className="block text-base font-semibold text-[#1C2522] mb-2"
              >
                Nombre de la familia
              </label>
              <input
                id="auth-family-name"
                type="text"
                value={familyName}
                onChange={(e) => setFamilyName(e.target.value)}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="words"
                spellCheck={false}
                translate="no"
                placeholder="Ej. Familia García"
                className="w-full min-h-[52px] px-4 py-3 rounded-2xl border border-[#D4CEC2] bg-[#FBF9F5] text-base text-[#1C2522] focus:bg-white notranslate"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="auth-email"
              className="block text-base font-semibold text-[#1C2522] mb-2"
            >
              Correo electrónico familiar
            </label>
            <input
              id="auth-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="familia@ejemplo.com"
              className="w-full min-h-[52px] px-4 py-3 rounded-2xl border border-[#D4CEC2] bg-[#FBF9F5] text-base text-[#1C2522] focus:bg-white"
            />
          </div>

          <div>
            <label
              htmlFor="auth-password"
              className="block text-base font-semibold text-[#1C2522] mb-2"
            >
              Contraseña
            </label>
            <div className="flex gap-2">
              <input
                id="auth-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Tu contraseña"
                className="flex-1 min-h-[52px] px-4 py-3 rounded-2xl border border-[#D4CEC2] bg-[#FBF9F5] text-base text-[#1C2522] focus:bg-white"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="min-h-[52px] px-4 rounded-2xl border border-[#D4CEC2] bg-[#FBF9F5] hover:bg-[#F3EFE6] text-[#1C2522] font-semibold text-sm flex items-center gap-1.5 shrink-0"
              >
                {showPassword ? (
                  <>
                    <EyeOff className="w-5 h-5" aria-hidden="true" />
                    <span>Ocultar</span>
                  </>
                ) : (
                  <>
                    <Eye className="w-5 h-5" aria-hidden="true" />
                    <span>Ver</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full min-h-[52px] px-6 py-3 rounded-2xl border-2 border-[#2D6A4F] bg-white hover:bg-[#E8F3ED] disabled:opacity-60 text-[#1E4B37] font-bold text-base transition-colors flex items-center justify-center gap-2"
          >
            <Lock className="w-5 h-5" aria-hidden="true" />
            <span>
              {loading
                ? 'Ingresando...'
                : mode === 'login'
                ? 'Ingresar con correo'
                : 'Crear cuenta con correo'}
            </span>
          </button>
        </form>
      </div>
    </div>
  );
}
