import React, { useEffect, useState } from 'react';
import { X, Lock, User, UserRoundPlus, Mail, Eye, EyeOff, Loader2, ChevronLeft } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useModalBehavior } from '../../hooks/useModalBehavior';
import { AppLogo } from './AppLogo';
import { ui } from './ui';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMode?: 'login' | 'register';
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose, initialMode = 'login' }) => {
  const { loginWithUsername, registerWithUsername, requestPasswordReset, continueAsGuest } = useAuth();
  const [mode, setMode] = useState<'login' | 'register' | 'reset'>(initialMode);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [resetSent, setResetSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [guestLoading, setGuestLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const dialogProps = useModalBehavior<HTMLDivElement>(isOpen, onClose);

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setError(null);
      setResetSent(false);
      setShowPassword(false);
    }
  }, [isOpen, initialMode]);

  if (!isOpen) return null;

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    const normalizedUsername = username.normalize('NFKC').trim();
    const normalizedEmail = email.trim().toLowerCase();
    if (mode === 'reset' && !normalizedEmail) {
      setError('Saisis l’adresse e-mail associée à ton compte.');
      return;
    }
    if (mode === 'register' && (!normalizedUsername || Array.from(normalizedUsername).length > 64 || /[\u0000-\u001F\u007F]/.test(normalizedUsername))) {
      setError('Saisis un nom d’utilisateur de 1 à 64 caractères.');
      return;
    }
    if (mode === 'register' && !normalizedEmail) {
      setError('Saisis une adresse e-mail valide.');
      return;
    }
    if (mode !== 'reset' && password.length < 6) {
      setError('Le mot de passe doit contenir au moins 6 caractères.');
      return;
    }
    if (mode === 'register' && password !== confirmation) {
      setError('Les mots de passe ne correspondent pas.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'reset') {
        await requestPasswordReset(normalizedEmail);
        setResetSent(true);
      } else if (mode === 'register') {
        await registerWithUsername(normalizedUsername, normalizedEmail, password);
        onClose();
      } else {
        await loginWithUsername(username.trim(), password);
        onClose();
      }
    } catch (cause) {
      const code = (cause as { code?: string }).code;
      if (code === 'auth/email-already-in-use') {
        setError('Cette adresse e-mail est déjà associée à un compte.');
      } else if (code === 'auth/invalid-credential' || code === 'auth/user-not-found' || code === 'auth/wrong-password') {
        setError('Adresse e-mail ou identifiant historique, ou mot de passe incorrect.');
      } else if (code === 'auth/weak-password') {
        setError('Choisis un mot de passe plus robuste.');
      } else if (code === 'auth/operation-not-allowed' || code === 'auth/admin-restricted-operation') {
        setError('La connexion par e-mail/mot de passe n’est pas activée dans Firebase.');
      } else if (code === 'auth/invalid-email') {
        setError('Saisis une adresse e-mail valide.');
      } else if (code === 'auth/too-many-requests') {
        setError('Trop de tentatives. Attends quelques minutes avant de réessayer.');
      } else if (code === 'auth/network-request-failed') {
        setError('Impossible de joindre le service de connexion. Vérifie ta connexion puis réessaie.');
      } else {
        console.error('Authentication failed:', cause);
        setError(mode === 'reset'
          ? 'Impossible d’envoyer le lien pour le moment. Réessaie plus tard.'
          : 'La connexion a échoué. Réessaie.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGuest = async () => {
    setError(null);
    setGuestLoading(true);
    try {
      await continueAsGuest();
      onClose();
    } catch (cause) {
      const code = (cause as { code?: string }).code;
      if (code === 'auth/operation-not-allowed') {
        setError('L’accès invité n’est pas activé dans Firebase Authentication.');
      } else if (code === 'auth/network-request-failed') {
        setError('Impossible de joindre le service de connexion. Vérifie ta connexion puis réessaie.');
      } else {
        console.error('Guest sign-in failed:', cause);
        setError('Impossible d’ouvrir un compte invité. Vérifie ta connexion puis réessaie.');
      }
    } finally {
      setGuestLoading(false);
    }
  };

  const busy = loading || guestLoading;
  const switchMode = (next: 'login' | 'register' | 'reset') => {
    setMode(next);
    setError(null);
    setResetSent(false);
  };
  const iconInput = `${ui.input} pl-10`;
  const fieldIcon = 'pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400';

  const passwordToggle = (
    <button
      type="button"
      onClick={() => setShowPassword(value => !value)}
      aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
      title={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
      className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600"
    >
      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
    </button>
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center overflow-y-auto bg-[#0B1020]/50 backdrop-blur-[2px] animate-in fade-in sm:items-center sm:p-4"
      onMouseDown={event => {
        if (event.target === event.currentTarget && !busy) onClose();
      }}
    >
      <div
        {...dialogProps}
        aria-labelledby="auth-title"
        className="relative w-full max-w-md rounded-t-2xl bg-white px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-6 shadow-2xl outline-none animate-in slide-in-from-bottom-6 sm:my-auto sm:rounded-2xl sm:p-8 sm:zoom-in-95"
      >
        <button type="button" onClick={onClose} aria-label="Fermer" title="Fermer" className={`${ui.iconBtn} absolute right-3 top-3 text-gray-400 hover:bg-gray-100 hover:text-[#17181C]`}>
          <X className="h-5 w-5" />
        </button>

        {mode === 'reset' && (
          <button type="button" onClick={() => switchMode('login')} className={`${ui.btnGhost} ${ui.sizeSm} absolute left-3 top-3`}>
            <ChevronLeft className="h-4 w-4" />
            Retour à la connexion
          </button>
        )}

        <div className={`mb-6 text-center ${mode === 'reset' ? 'mt-8' : ''}`}>
          <AppLogo size="md" className="mx-auto mb-3" />
          <h2 id="auth-title" className="text-xl font-bold text-[#17181C]">
            {mode === 'register' ? 'Créer mon compte' : mode === 'reset' ? 'Réinitialiser mon mot de passe' : 'Connexion à eStudyFlow'}
          </h2>
          <p className="mt-1 text-sm text-[#6B7280]">
            Tes données sont sauvegardées dans ton compte.
          </p>
        </div>

        {mode !== 'reset' && (
          <div role="tablist" className="mb-5 grid grid-cols-2 gap-1 rounded-xl bg-[#F3F4F6] p-1">
            {(['login', 'register'] as const).map(option => (
              <button
                key={option}
                type="button"
                role="tab"
                aria-selected={mode === option}
                onClick={() => switchMode(option)}
                className={`h-9 rounded-lg text-sm font-semibold transition-colors ${
                  mode === option ? 'bg-white text-[#17181C] shadow-xs' : 'text-[#6B7280] hover:text-[#17181C]'
                }`}
              >
                {option === 'login' ? 'Me connecter' : 'Créer un compte'}
              </button>
            ))}
          </div>
        )}

        {error && <p role="alert" className={`mb-4 ${ui.alertError}`}>{error}</p>}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate={false}>
          {mode === 'reset' ? (
            <label className={ui.label}>
              Adresse e-mail
              <span className="relative mt-1.5 block">
                <Mail className={fieldIcon} />
                <input
                  type="email"
                  required
                  autoFocus
                  autoComplete="email"
                  value={email}
                  onChange={event => setEmail(event.target.value)}
                  className={`${iconInput} font-normal`}
                />
              </span>
            </label>
          ) : (
            <>
              <label className={ui.label}>
                {mode === 'register' ? 'Nom d’utilisateur' : 'Adresse e-mail ou identifiant historique'}
                <span className="relative mt-1.5 block">
                  <User className={fieldIcon} />
                  <input
                    required
                    autoComplete="username"
                    maxLength={mode === 'register' ? 64 : 254}
                    value={username}
                    onChange={event => setUsername(event.target.value)}
                    className={`${iconInput} font-normal`}
                  />
                </span>
              </label>

              {mode === 'register' && (
                <label className={ui.label}>
                  Adresse e-mail
                  <span className="relative mt-1.5 block">
                    <Mail className={fieldIcon} />
                    <input
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={event => setEmail(event.target.value)}
                      className={`${iconInput} font-normal`}
                    />
                  </span>
                </label>
              )}

              <div>
                <div className="flex items-center justify-between">
                  <label htmlFor="auth-password" className={ui.label}>Mot de passe</label>
                  {mode === 'login' && (
                    <button type="button" onClick={() => switchMode('reset')} className={`${ui.link} text-xs`}>
                      Mot de passe oublié ?
                    </button>
                  )}
                </div>
                <span className="relative mt-1.5 block">
                  <Lock className={fieldIcon} />
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                    value={password}
                    onChange={event => setPassword(event.target.value)}
                    className={`${iconInput} pr-11`}
                  />
                  {passwordToggle}
                </span>
                {mode === 'register' && <p className={ui.hint}>6 caractères minimum.</p>}
              </div>
            </>
          )}

          {mode === 'register' && (
            <label className={ui.label}>
              Confirmer le mot de passe
              <span className="relative mt-1.5 block">
                <Lock className={fieldIcon} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={confirmation}
                  onChange={event => setConfirmation(event.target.value)}
                  aria-invalid={confirmation.length > 0 && confirmation !== password}
                  className={`${iconInput} font-normal`}
                />
              </span>
            </label>
          )}

          {mode === 'register' && (
            <p className="text-xs leading-relaxed text-[#6B7280]">
              Ton adresse e-mail sert à sécuriser ton compte et à réinitialiser ton mot de passe. Les anciens comptes peuvent toujours se connecter avec leur nom d’utilisateur.
            </p>
          )}
          {resetSent && (
            <p role="status" className={ui.alertSuccess}>
              Si un compte est associé à cette adresse, un lien de réinitialisation vient d’être envoyé.
            </p>
          )}
          <button type="submit" disabled={busy} className={`${ui.btnPrimary} ${ui.sizeLg} w-full`}>
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {loading
              ? mode === 'register' ? 'Création du compte...' : mode === 'reset' ? 'Envoi du lien...' : 'Connexion...'
              : mode === 'register' ? 'Créer mon compte' : mode === 'reset' ? 'Envoyer le lien de réinitialisation' : 'Me connecter'}
          </button>
        </form>

        {mode !== 'reset' && (
          <>
            <div className="relative my-5 flex items-center">
              <div className="flex-1 border-t border-gray-200" />
              <span className="px-3 text-xs text-gray-400">ou</span>
              <div className="flex-1 border-t border-gray-200" />
            </div>
            <button
              type="button"
              onClick={() => void handleGuest()}
              disabled={busy}
              className={`${ui.btnSecondary} ${ui.sizeLg} w-full`}
            >
              {guestLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserRoundPlus aria-hidden="true" className="h-4 w-4" />}
              Continuer en invité
            </button>
            <p className="mt-2 text-center text-xs leading-relaxed text-[#6B7280]">
              Cette session invité est liée à cet appareil. Tu ne pourras pas la récupérer après déconnexion.
            </p>
          </>
        )}
      </div>
    </div>
  );
};
