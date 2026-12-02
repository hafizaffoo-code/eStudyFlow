import React, { useState } from 'react';
import {
  Globe2,
  MapPin,
  GraduationCap,
  Calendar,
  LogOut,
  Edit3,
  Pencil,
  Download,
  Loader2,
  IdCard,
  Trash2,
  Send,
} from 'lucide-react';
import { Modal } from '../common/Modal';
import { ui } from '../common/ui';
import { useAuth } from '../../context/AuthContext';
import { FRENCH_CITIES, COUNTRIES } from '../../data/referenceData';
import { StudyLevel, StudentStatus, VisaType } from '../../types';
import { useLanguage } from '../../context/LanguageContext';

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({ isOpen, onClose }) => {
  const { user, profile, updateProfile, updateRecoveryEmail, logout, exportAccountData, deleteAccount, submitFeedback } = useAuth();
  const { language, setLanguage, languageError } = useLanguage();
  const photoInputRef = React.useRef<HTMLInputElement>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [photoSaving, setPhotoSaving] = useState(false);
  const [idea, setIdea] = useState('');
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [feedbackState, setFeedbackState] = useState<string | null>(null);
  const [feedbackSaving, setFeedbackSaving] = useState(false);
  const [confirmDeletion, setConfirmDeletion] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [recoveryPassword, setRecoveryPassword] = useState('');
  const [recoveryError, setRecoveryError] = useState<string | null>(null);
  const [recoveryMessage, setRecoveryMessage] = useState<string | null>(null);
  const [recoverySaving, setRecoverySaving] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  // Edit form state
  const [editName, setEditName] = useState(profile?.displayName || '');
  const [editNationality, setEditNationality] = useState(profile?.nationality || '');
  const [editCity, setEditCity] = useState(profile?.city || '');
  const [editSchool, setEditSchool] = useState(profile?.school || '');
  const [editExpiry, setEditExpiry] = useState(profile?.permitExpiryDate || '');
  const [editVisa, setEditVisa] = useState<VisaType>(profile?.visaType || 'Je ne sais pas');
  const [editStatus, setEditStatus] = useState<StudentStatus>(profile?.studentStatus || 'other');
  const [editStudyLevel, setEditStudyLevel] = useState<StudyLevel>(profile?.studyLevel || 'Autre');
  const [editStudyField, setEditStudyField] = useState(profile?.studyField || '');

  if (!isOpen || !profile) return null;

  const handlePhotoChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setPhotoError('Choisis une image au format JPG, PNG ou WebP.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setPhotoError('La photo doit faire 5 Mo maximum.');
      return;
    }

    setPhotoSaving(true);
    setPhotoError(null);
    try {
      const photoDataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('photo_read_failed'));
        reader.onload = () => {
          const image = new Image();
          image.onerror = () => reject(new Error('photo_decode_failed'));
          image.onload = () => {
            const canvas = document.createElement('canvas');
            const maxDimension = 320;
            const scale = Math.min(1, maxDimension / Math.max(image.naturalWidth, image.naturalHeight));
            canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
            canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
            const context = canvas.getContext('2d');
            if (!context) {
              reject(new Error('photo_canvas_unavailable'));
              return;
            }
            context.drawImage(image, 0, 0, canvas.width, canvas.height);
            resolve(canvas.toDataURL('image/jpeg', 0.78));
          };
          image.src = String(reader.result);
        };
        reader.readAsDataURL(file);
      });

      if (photoDataUrl.length > 350_000) {
        throw new Error('photo_too_large_after_compression');
      }
      await updateProfile({ photoURL: photoDataUrl });
    } catch (error) {
      console.error('Could not save profile photo:', error);
      setPhotoError('Impossible d’enregistrer la photo. Choisis une autre image et réessaie.');
    } finally {
      setPhotoSaving(false);
    }
  };

  const handleRemovePhoto = async () => {
    setPhotoSaving(true);
    setPhotoError(null);
    try {
      await updateProfile({ photoURL: '' });
    } catch (error) {
      console.error('Could not remove profile photo:', error);
      setPhotoError('Impossible de retirer la photo. Réessaie.');
    } finally {
      setPhotoSaving(false);
    }
  };

  const handleSave = async () => {
    if (!profile) return;
    const matchedCountry = COUNTRIES.find(c => c.name === editNationality);
    setSaving(true);
    setSaveError(null);
    try {
      await updateProfile({
        displayName: editName.trim(),
        nationality: editNationality,
        nationalityCode: matchedCountry?.code || profile.nationalityCode,
        flag: matchedCountry?.flag || profile.flag,
        annualWorkHoursLimit: editNationality === 'Algérie' ? 822.5 : matchedCountry?.isEU ? 0 : 964,
        city: editCity,
        school: editSchool.trim(),
        permitExpiryDate: editExpiry,
        visaType: editVisa,
        studentStatus: editStatus,
        studyLevel: editStudyLevel,
        studyField: editStudyField.trim(),
      });
      setIsEditing(false);
    } catch (error) {
      console.error('Could not save profile:', error);
      setSaveError('Impossible d’enregistrer le profil. Vérifie ta connexion puis réessaie.');
    } finally {
      setSaving(false);
    }
  };

  const handleExport = async () => {
    setExporting(true);
    setExportError(null);
    try {
      const data = await exportAccountData();
      const file = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(file);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'estudyflow-export.json';
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 0);
    } catch (error) {
      console.error('Could not export account data:', error);
      setExportError('Impossible de préparer l’export. Vérifie ta connexion puis réessaie.');
    } finally {
      setExporting(false);
    }
  };

  const handleFeedback = async (event: React.FormEvent) => {
    event.preventDefault();
    setFeedbackSaving(true);
    setFeedbackState(null);
    try {
      await submitFeedback(idea);
      setIdea('');
      setFeedbackState('Merci, ton idée a été enregistrée.');
    } catch (error) {
      console.error('Could not submit feedback:', error);
      setFeedbackState('Impossible d’enregistrer ton idée. Réessaie.');
    } finally {
      setFeedbackSaving(false);
    }
  };

  const handleDeleteAccount = async (event: React.FormEvent) => {
    event.preventDefault();
    setDeleting(true);
    setDeleteError(null);
    try {
      await deleteAccount(deletePassword);
      onClose();
    } catch (error) {
      console.error('Could not delete account:', error);
      setDeleteError('Suppression impossible. Vérifie ton mot de passe, puis réessaie.');
    } finally {
      setDeleting(false);
    }
  };

  const handleRecoveryEmail = async (event: React.FormEvent) => {
    event.preventDefault();
    setRecoverySaving(true);
    setRecoveryError(null);
    setRecoveryMessage(null);
    try {
      await updateRecoveryEmail(recoveryEmail, recoveryPassword);
      setRecoveryPassword('');
      setRecoveryMessage('Un lien de vérification a été envoyé. Après confirmation, connecte-toi avec cette adresse e-mail.');
    } catch (error) {
      console.error('Could not update account recovery email:', error);
      const code = (error as { code?: string }).code;
      setRecoveryError(code === 'auth/wrong-password' || code === 'auth/invalid-credential'
        ? 'Mot de passe incorrect. Vérifie-le puis réessaie.'
        : code === 'auth/invalid-email'
          ? 'Saisis une adresse e-mail valide.'
          : code === 'auth/email-already-in-use' || code === 'auth/credential-already-in-use'
            ? 'Cette adresse e-mail est déjà associée à un compte.'
            : 'Impossible d’envoyer le lien. Vérifie les informations puis réessaie.');
    } finally {
      setRecoverySaving(false);
    }
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      onClose();
    } finally {
      setLoggingOut(false);
    }
  };

  const startEditing = () => {
    setEditName(profile.displayName || '');
    setEditNationality(profile.nationality);
    setEditCity(profile.city);
    setEditSchool(profile.school);
    setEditExpiry(profile.permitExpiryDate);
    setEditVisa(profile.visaType);
    setEditStatus(profile.studentStatus);
    setEditStudyLevel(profile.studyLevel);
    setEditStudyField(profile.studyField);
    setSaveError(null);
    setIsEditing(true);
  };

  const notProvided = 'Non renseigné';
  const initial = (profile.displayName || profile.username || 'E').charAt(0).toUpperCase();
  const studyLine = [profile.school, profile.studyLevel, profile.studyField].filter(Boolean).join(' · ');
  const infoRows = [
    { icon: Globe2, label: 'Nationalité', value: profile.nationality },
    { icon: MapPin, label: 'Ville & Préfecture', value: profile.city },
    { icon: IdCard, label: 'Titre / Visa', value: profile.visaType },
    { icon: Calendar, label: 'Expiration titre', value: profile.permitExpiryDate },
    { icon: GraduationCap, label: 'Formation & Établissement', value: studyLine },
  ];
  const sectionTitle = 'mb-3 text-xs font-semibold uppercase tracking-wide text-[#6B7280]';

  return (
    <Modal
      onClose={onClose}
      title="Mon profil"
      description={`@${profile.username || 'utilisateur'}`}
      footer={
        user ? (
          <>
            <button
              type="button"
              onClick={() => void handleLogout()}
              disabled={loggingOut}
              className={`${ui.btnSecondary} ${ui.sizeMd} mr-auto text-[#E5484D] hover:border-red-200 hover:bg-red-50`}
            >
              {loggingOut ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogOut className="h-4 w-4" />}
              <span>Se déconnecter</span>
            </button>
            <button type="button" onClick={onClose} className={`${ui.btnGhost} ${ui.sizeMd}`}>
              Fermer
            </button>
          </>
        ) : (
          <button type="button" onClick={onClose} className={`${ui.btnPrimary} ${ui.sizeMd}`}>
            Fermer
          </button>
        )
      }
    >
      <div className="space-y-6">
        {/* Identity */}
        <div className="flex items-center gap-4">
          <div className="relative h-16 w-16 shrink-0">
            <div className="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-[#EBF0FF] text-xl font-bold text-[#0045F9] ring-1 ring-[#0045F9]/15">
              {profile.photoURL ? (
                <img src={profile.photoURL} alt="Photo de profil" className="h-full w-full object-cover" />
              ) : (
                initial
              )}
            </div>
            <button
              type="button"
              onClick={() => photoInputRef.current?.click()}
              disabled={photoSaving}
              aria-label={profile.photoURL ? 'Modifier la photo de profil' : 'Ajouter une photo de profil'}
              title={profile.photoURL ? 'Modifier la photo' : 'Ajouter une photo'}
              className="absolute -bottom-0.5 -right-0.5 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-[#0045F9] text-white shadow-sm transition-colors hover:bg-[#0036C8]"
            >
              {photoSaving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Pencil className="h-3.5 w-3.5" />}
            </button>
            <input
              ref={photoInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={event => void handlePhotoChange(event)}
            />
          </div>
          <div className="min-w-0">
            <p className="truncate text-lg font-bold text-[#17181C]">
              {profile.displayName || 'Mon Profil Étudiant'}
            </p>
            {profile.nationality && (
              <p className="mt-0.5 text-sm text-[#6B7280]">{profile.nationality}</p>
            )}
            {photoSaving && <p role="status" className="text-xs text-[#6B7280]">Enregistrement de la photo…</p>}
            {profile.photoURL && !photoSaving && (
              <button
                type="button"
                onClick={() => void handleRemovePhoto()}
                className={`${ui.link} mt-1 text-xs`}
              >
                Retirer la photo
              </button>
            )}
          </div>
        </div>
        {photoError && <p role="alert" className={ui.alertError}>{photoError}</p>}

        {user && !user.isAnonymous && user.email?.endsWith('@accounts.estudyflow.invalid') && (
          <form onSubmit={handleRecoveryEmail} className="space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
            <div>
              <h3 className="text-sm font-bold text-[#17181C]">Ajouter une adresse de récupération</h3>
              <p className="mt-1 text-xs leading-relaxed text-[#4B5563]">
                Ce compte utilise un ancien identifiant sans adresse e-mail récupérable. Confirme ton mot de passe et ajoute une adresse valide pour pouvoir réinitialiser ton mot de passe.
              </p>
            </div>
            <label className={ui.label}>
              Adresse e-mail
              <input
                type="email"
                required
                autoComplete="email"
                value={recoveryEmail}
                onChange={event => setRecoveryEmail(event.target.value)}
                className={`${ui.input} mt-1.5 font-normal`}
              />
            </label>
            <label className={ui.label}>
              Mot de passe actuel
              <input
                type="password"
                required
                autoComplete="current-password"
                value={recoveryPassword}
                onChange={event => setRecoveryPassword(event.target.value)}
                className={`${ui.input} mt-1.5 font-normal`}
              />
            </label>
            {recoveryError && <p role="alert" className={ui.alertError}>{recoveryError}</p>}
            {recoveryMessage && <p role="status" className={ui.alertSuccess}>{recoveryMessage}</p>}
            <button type="submit" disabled={recoverySaving} className={`${ui.btnPrimary} ${ui.sizeMd} w-full`}>
              {recoverySaving && <Loader2 className="h-4 w-4 animate-spin" />}
              {recoverySaving ? 'Envoi du lien...' : 'Vérifier cette adresse'}
            </button>
          </form>
        )}

        {/* Info */}
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h3 className={`${sectionTitle} mb-0`}>Mes informations</h3>
            {!isEditing && (
              <button type="button" onClick={startEditing} className={`${ui.link} text-sm`}>
                <Edit3 className="h-4 w-4" />
                <span>Modifier</span>
              </button>
            )}
          </div>

          {!isEditing ? (
            <dl className="divide-y divide-gray-100 rounded-xl border border-gray-100">
              {infoRows.map(row => (
                <div key={row.label} className="flex items-start gap-3 px-3.5 py-3">
                  <row.icon className="mt-0.5 h-4 w-4 shrink-0 text-[#0045F9]" aria-hidden="true" />
                  <dt className="w-32 shrink-0 pt-px text-xs leading-5 text-[#6B7280] sm:w-40">{row.label}</dt>
                  <dd className={`min-w-0 flex-1 break-words text-sm font-medium leading-5 ${row.value ? 'text-[#17181C]' : 'text-gray-400'}`}>
                    {row.value || notProvided}
                  </dd>
                </div>
              ))}
            </dl>
          ) : (
            <div className="space-y-4">
              {saveError && <p role="alert" className={ui.alertError}>{saveError}</p>}
              <label className={ui.label}>Nom / Prénom
                <input type="text" value={editName} onChange={e => setEditName(e.target.value)} className={`${ui.input} mt-1.5 font-normal`} />
              </label>
              <label className={ui.label}>Pays d'origine & nationalité
                <select value={editNationality} onChange={e => setEditNationality(e.target.value)} className={`${ui.input} mt-1.5 font-normal`}>
                  <option value="">Choisir un pays</option>
                  {COUNTRIES.map(c => (
                    <option key={c.code + c.name} value={c.name}>
                      {c.name} ({c.continent})
                    </option>
                  ))}
                </select>
              </label>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className={ui.label}>Statut actuel
                  <select value={editStatus} onChange={e => setEditStatus(e.target.value as StudentStatus)} className={`${ui.input} mt-1.5 font-normal`}>
                    <option value="preparing">Préparation du départ</option>
                    <option value="recent_arrival">Arrivée récente</option>
                    <option value="already_student">Étudiant en France</option>
                    <option value="renewal">Renouvellement du titre</option>
                    <option value="finishing">Fin d’études</option>
                    <option value="job_hunting">Recherche d’emploi</option>
                    <option value="other">Autre</option>
                  </select>
                </label>
                <label className={ui.label}>Titre ou visa
                  <select value={editVisa} onChange={e => setEditVisa(e.target.value as VisaType)} className={`${ui.input} mt-1.5 font-normal`}>
                    <option>VLS-TS étudiant</option>
                    <option>Carte de séjour étudiant</option>
                    <option>Carte de séjour pluriannuelle</option>
                    <option>Passeport européen / citoyen UE</option>
                    <option>Autre</option>
                    <option>Je ne sais pas</option>
                  </select>
                </label>
                <label className={ui.label}>Ville
                  <select value={editCity} onChange={e => setEditCity(e.target.value)} className={`${ui.input} mt-1.5 font-normal`}>
                    <option value="">Choisir une ville</option>
                    {FRENCH_CITIES.map(c => (
                      <option key={c.name} value={c.name}>{c.name}</option>
                    ))}
                  </select>
                </label>
                <label className={ui.label}>Date d'expiration du titre
                  <input type="date" value={editExpiry} onChange={e => setEditExpiry(e.target.value)} className={`${ui.input} mt-1.5 font-normal`} />
                </label>
                <label className={ui.label}>Établissement
                  <input type="text" value={editSchool} onChange={e => setEditSchool(e.target.value)} className={`${ui.input} mt-1.5 font-normal`} />
                </label>
                <label className={ui.label}>Niveau d’études
                  <select value={editStudyLevel} onChange={e => setEditStudyLevel(e.target.value as StudyLevel)} className={`${ui.input} mt-1.5 font-normal`}>
                    <option>Licence</option>
                    <option>Bachelor</option>
                    <option>Master</option>
                    <option>Doctorat</option>
                    <option>Classe Prépa / BTS</option>
                    <option>Autre</option>
                  </select>
                </label>
              </div>
              <label className={ui.label}>Domaine d’études
                <input type="text" value={editStudyField} onChange={e => setEditStudyField(e.target.value)} className={`${ui.input} mt-1.5 font-normal`} />
              </label>

              <div className="flex justify-end gap-2 pt-1">
                <button type="button" onClick={() => setIsEditing(false)} className={`${ui.btnGhost} ${ui.sizeMd}`}>
                  Annuler
                </button>
                <button type="button" onClick={handleSave} disabled={saving} className={`${ui.btnPrimary} ${ui.sizeMd}`}>
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  {saving ? 'Enregistrement…' : 'Enregistrer'}
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Language */}
        <section>
          <h3 className={sectionTitle}>Langue de l’application</h3>
          <div role="group" className="grid grid-cols-2 gap-1 rounded-xl bg-[#F3F4F6] p-1">
            {(['fr', 'en'] as const).map(option => (
              <button
                key={option}
                type="button"
                lang={option}
                aria-pressed={language === option}
                onClick={() => void setLanguage(option)}
                className={`h-9 rounded-lg text-sm font-semibold transition-colors ${
                  language === option ? 'bg-white text-[#0045F9] shadow-xs' : 'text-[#6B7280] hover:text-[#17181C]'
                }`}
              >
                {option === 'fr' ? 'Français' : 'English'}
              </button>
            ))}
          </div>
          {languageError && <p role="alert" className={`mt-2 ${ui.alertError}`}>{languageError}</p>}
        </section>

        {user && (
          <>
            <section>
              <h3 className={sectionTitle}>Confidentialité</h3>
              <button type="button" onClick={() => void handleExport()} disabled={exporting} className={`${ui.btnSecondary} ${ui.sizeMd}`}>
                {exporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                {exporting ? 'Préparation…' : 'Télécharger mes données'}
              </button>
              <p className={ui.hint}>Export JSON des informations et suivis chargés depuis ton compte.</p>
              {exportError && <p role="alert" className={`mt-2 ${ui.alertError}`}>{exportError}</p>}
            </section>

            <form onSubmit={handleFeedback} className="space-y-2">
              <label htmlFor="profile-feedback" className="block text-sm font-semibold text-[#17181C]">
                Une suggestion pour améliorer eStudyFlow ?
              </label>
              <textarea
                id="profile-feedback"
                required
                maxLength={2000}
                rows={3}
                value={idea}
                onChange={event => setIdea(event.target.value)}
                className={`${ui.input} resize-none`}
              />
              <div className="flex items-center justify-between gap-3">
                {feedbackState ? <p role="status" className="text-xs text-[#6B7280]">{feedbackState}</p> : <span />}
                <button type="submit" disabled={feedbackSaving || !idea.trim()} className={`${ui.btnSoft} ${ui.sizeSm} shrink-0`}>
                  {feedbackSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  {feedbackSaving ? 'Envoi…' : 'Envoyer mon idée'}
                </button>
              </div>
            </form>

            <section className="rounded-xl border border-red-100 p-4">
              {!confirmDeletion ? (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs text-[#6B7280]">Cette action supprime définitivement ton compte et ses données.</p>
                  <button type="button" onClick={() => setConfirmDeletion(true)} className={`${ui.btnGhost} ${ui.sizeSm} text-[#E5484D] hover:bg-red-50 hover:text-red-700`}>
                    <Trash2 className="h-4 w-4" />
                    Supprimer mon compte et mes données
                  </button>
                </div>
              ) : (
                <form onSubmit={handleDeleteAccount} className="space-y-3">
                  <p className="text-sm text-red-700">
                    Cette action supprime définitivement ton compte et ses données.
                    {user.isAnonymous ? '' : ' Confirme avec ton mot de passe.'}
                  </p>
                  {!user.isAnonymous && (
                    <label className={ui.label}>Mot de passe
                      <input
                        required
                        type="password"
                        autoComplete="current-password"
                        value={deletePassword}
                        onChange={event => setDeletePassword(event.target.value)}
                        className={`${ui.input} mt-1.5 font-normal`}
                      />
                    </label>
                  )}
                  {deleteError && <p role="alert" className={ui.alertError}>{deleteError}</p>}
                  <div className="flex justify-end gap-2">
                    <button type="button" onClick={() => setConfirmDeletion(false)} className={`${ui.btnGhost} ${ui.sizeMd}`}>
                      Annuler
                    </button>
                    <button type="submit" disabled={deleting} className={`${ui.btnDanger} ${ui.sizeMd}`}>
                      {deleting && <Loader2 className="h-4 w-4 animate-spin" />}
                      {deleting ? 'Suppression…' : 'Confirmer'}
                    </button>
                  </div>
                </form>
              )}
            </section>
          </>
        )}
      </div>
    </Modal>
  );
};
