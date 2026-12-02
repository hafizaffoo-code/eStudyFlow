import { FEATURES } from '../../config/features';
import React, { useState } from 'react';
import { Bell, CheckCheck, Loader2, Settings } from 'lucide-react';
import { Modal } from '../common/Modal';
import { ui } from '../common/ui';
import { useAuth } from '../../context/AuthContext';

interface NotificationsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const NotificationsModal: React.FC<NotificationsModalProps> = ({ isOpen, onClose }) => {
  const { notifications, markNotificationAsRead, clearAllNotifications, profile, updateProfile } = useAuth();
  const [activeTab, setActiveTab] = useState<'all' | 'unread' | 'settings'>('all');
  const [preferences, setPreferences] = useState<Record<string, boolean>>({});
  const [settingsError, setSettingsError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [markingAll, setMarkingAll] = useState(false);

  if (!isOpen) return null;

  const preferenceDefaults: Record<string, boolean> = { demarches: true, titre: true, emploi: true, infos: true, calendrier: true };
  const effectivePreferences = { ...preferenceDefaults, ...profile?.notificationPreferences, ...preferences };
  const isEnabled = (type: string) => {
    const key = type === 'task_deadline' ? 'demarches'
      : type === 'permit_expiry' ? 'titre'
      : type === 'work_limit' ? 'emploi'
      : type === 'news' ? 'infos'
      : 'calendrier';
    return effectivePreferences[key] !== false;
  };
  const visibleNotifications = notifications.filter(item => isEnabled(item.type));
  const unreadNotifications = visibleNotifications.filter(n => !n.isRead);
  const displayNotifications = (activeTab === 'unread' ? unreadNotifications : visibleNotifications);

  const updatePreference = async (key: string, value: boolean) => {
    const updated = { ...effectivePreferences, [key]: value };
    setSavingKey(key);
    try {
      await updateProfile({ notificationPreferences: updated });
      setPreferences(updated);
      setSettingsError(null);
    } catch (error) {
      console.error('Could not save notification preferences:', error);
      setSettingsError('Impossible d’enregistrer ces préférences.');
    } finally {
      setSavingKey(null);
    }
  };

  const handleMarkRead = async (id: string) => {
    try {
      await markNotificationAsRead(id);
      setActionError(null);
    } catch (error) {
      console.error('Could not mark notification as read:', error);
      setActionError('Impossible de sauvegarder ce changement.');
    }
  };

  const handleMarkAllRead = async () => {
    setMarkingAll(true);
    try {
      await clearAllNotifications();
      setActionError(null);
    } catch (error) {
      console.error('Could not clear notifications:', error);
      setActionError('Impossible de sauvegarder les notifications.');
    } finally {
      setMarkingAll(false);
    }
  };

  const subTabs: { id: 'all' | 'unread' | 'settings'; label: string; count?: number }[] = [
    { id: 'all', label: 'Tous', count: visibleNotifications.length },
    { id: 'unread', label: 'Non lues', count: unreadNotifications.length },
    { id: 'settings', label: 'Préférences' },
  ];

  return (
    <Modal
      onClose={onClose}
      icon={<Bell className="w-5 h-5" />}
      title="Notifications & Alertes"
      description={`${unreadNotifications.length} notification${unreadNotifications.length > 1 ? 's' : ''} non lue${unreadNotifications.length > 1 ? 's' : ''}`}
      footer={
        <button type="button" onClick={onClose} className={`${ui.btnSecondary} ${ui.sizeMd}`}>
          Fermer
        </button>
      }
    >
        {/* Sub-tabs */}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div role="tablist" aria-label="Filtrer les notifications" className="inline-flex rounded-xl bg-[#F3F4F6] p-1">
            {subTabs.map(tab => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex h-8 items-center gap-1 rounded-lg px-3 text-xs font-semibold transition-colors ${
                  activeTab === tab.id ? 'bg-white text-[#17181C] shadow-xs' : 'text-[#6B7280] hover:text-[#17181C]'
                }`}
              >
                {tab.id === 'settings' && <Settings className="w-3.5 h-3.5" />}
                <span>{tab.label}</span>
                {tab.count !== undefined && (
                  <span className="tabular-nums text-[11px] text-gray-400">{tab.count}</span>
                )}
              </button>
            ))}
          </div>

          {unreadNotifications.length > 0 && activeTab !== 'settings' && (
            <button
              type="button"
              onClick={() => void handleMarkAllRead()}
              disabled={markingAll}
              className={`${ui.link} text-xs`}
            >
              {markingAll ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCheck className="w-3.5 h-3.5" />}
              <span>Tout marquer comme lu</span>
            </button>
          )}
        </div>

        {activeTab !== 'settings' ? (
          <div className="space-y-2">
            {displayNotifications.length === 0 ? (
              <div className={ui.emptyState}>
                <Bell className="mx-auto mb-2 h-6 w-6 text-gray-300" />
                Aucune notification pour le moment.
              </div>
            ) : (
              displayNotifications.map((notif) => (
                <button
                  type="button"
                  key={notif.id}
                  onClick={() => void handleMarkRead(notif.id)}
                  aria-label={notif.isRead ? undefined : `${notif.title}, marquer comme lue`}
                  className={`block w-full rounded-xl border p-3.5 text-left text-xs transition-colors ${
                    !notif.isRead
                      ? 'bg-[#EBF0FF]/50 border-blue-200 hover:bg-[#EBF0FF]'
                      : 'bg-white border-gray-100 hover:bg-gray-50'
                  }`}
                >
                  <div className="mb-1 flex items-start justify-between gap-3">
                    <span className="flex items-center gap-1.5 font-bold text-[#17181C]">
                      {!notif.isRead && <span className="h-2 w-2 shrink-0 rounded-full bg-[#0045F9]" />}
                      {notif.title}
                    </span>
                    <span className="shrink-0 text-[11px] text-gray-400">{notif.date}</span>
                  </div>
                  <p className="text-xs leading-relaxed text-[#6B7280]">
                    {notif.message}
                  </p>
                </button>
              ))
            )}
          </div>
        ) : (
          <div className="space-y-3 text-xs">
            <h3 className="font-bold text-[#17181C]">Affichage des alertes dans l’application :</h3>
            <div className="space-y-2">
              {[
                { key: 'demarches', label: 'Démarches et checklists' },
                { key: 'titre', label: 'Échéances de titre de séjour' },
                ...(FEATURES.jobs ? [{ key: 'emploi', label: 'Emploi et seuils d’heures' }] : []),
                { key: 'infos', label: 'Informations administratives importantes' },
                { key: 'calendrier', label: 'Rappels de mon calendrier' },
              ].map((pref) => {
                const checked = effectivePreferences[pref.key] !== false;
                return (
                  <label key={pref.key} className="flex items-center justify-between gap-3 rounded-xl border border-gray-100 bg-[#F8F9FB] p-3 transition-colors hover:border-gray-200">
                    <span className="text-sm font-medium text-[#17181C]">{pref.label}</span>
                    <span className="relative inline-flex shrink-0 items-center">
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={savingKey === pref.key}
                        onChange={e => void updatePreference(pref.key, e.target.checked)}
                        className="peer sr-only"
                      />
                      <span aria-hidden="true" className="h-6 w-10 rounded-full bg-gray-300 transition-colors peer-checked:bg-[#0045F9] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#0045F9] peer-disabled:opacity-55" />
                      <span aria-hidden="true" className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform peer-checked:translate-x-4" />
                    </span>
                  </label>
                );
              })}
            </div>
            {settingsError && <p role="alert" className={ui.alertError}>{settingsError}</p>}
          </div>
        )}
        {actionError && <p role="alert" className={`mt-3 ${ui.alertError}`}>{actionError}</p>}
    </Modal>
  );
};
