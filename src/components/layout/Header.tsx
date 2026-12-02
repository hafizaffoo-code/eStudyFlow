import React from 'react';
import { Bell, Calendar, FileText } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { PWAInstallButton } from '../common/PWAInstallButton';
import { AppLogo } from '../common/AppLogo';
import { useLanguage } from '../../context/LanguageContext';
import { ui } from '../common/ui';
import { NavTab, NavTabIcon, PRIMARY_TABS } from './BottomNav';
import { LanguageSwitch } from '../common/LanguageSwitch';

interface HeaderProps {
  activeTab: NavTab;
  onNavigate: (tab: NavTab) => void;
  tasksBadge?: number;
  onOpenCalendar: () => void;
  onOpenDocuments: () => void;
  onOpenNotifications: () => void;
  onOpenProfile: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onNavigate,
  tasksBadge,
  onOpenCalendar,
  onOpenDocuments,
  onOpenNotifications,
  onOpenProfile,
}) => {
  const { profile, notifications } = useAuth();
  const { languageError } = useLanguage();

  const unreadCount = notifications.filter(notification => {
    if (notification.isRead) return false;
    const key = notification.type === 'task_deadline' ? 'demarches'
      : notification.type === 'permit_expiry' ? 'titre'
      : notification.type === 'work_limit' ? 'emploi'
      : notification.type === 'news' ? 'infos'
      : 'calendrier';
    return profile?.notificationPreferences?.[key] !== false;
  }).length;

  const initial = (profile?.displayName || profile?.username || 'E').charAt(0).toUpperCase();

  return (
    <header className="sticky top-0 z-30 border-b border-gray-200/70 bg-white/95 pt-safe backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-2 px-3 sm:h-16 sm:px-5">
        {/* Brand: back to home */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          aria-label="eStudyFlow, retour à l’accueil"
          className="-ml-1 flex shrink-0 items-center gap-2 rounded-xl p-1 transition-opacity hover:opacity-80"
        >
          <AppLogo size="sm" />
          <span className="hidden text-base font-extrabold tracking-tight text-[#17181C] min-[360px]:inline md:hidden lg:inline">eStudyFlow</span>
        </button>

        {/* Desktop navigation */}
        <nav aria-label="Navigation principale" className="hidden items-center gap-1 md:flex">
          {PRIMARY_TABS.map(tab => {
            const isActive = activeTab === tab.id;
            const badge = tab.id === 'tasks' ? tasksBadge : undefined;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onNavigate(tab.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`inline-flex h-9 items-center gap-2 whitespace-nowrap rounded-xl px-3 text-sm font-semibold transition-colors ${
                  isActive ? 'bg-[#EBF0FF] text-[#0045F9]' : 'text-[#4B5563] hover:bg-gray-100 hover:text-[#17181C]'
                }`}
              >
                <NavTabIcon tab={tab} active={isActive} className="h-4 w-4" />
                <span>{tab.label}</span>
                {badge !== undefined && badge > 0 && (
                  <span className={`rounded-full px-1.5 text-[11px] font-bold tabular-nums ${isActive ? 'bg-[#0045F9] text-white' : 'bg-gray-200 text-[#4B5563]'}`}>
                    {badge > 9 ? '9+' : badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Actions */}
        <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
          {/* On phones the language lives in the profile: the header keeps room for every action. */}
          <LanguageSwitch className="mr-1 max-sm:hidden" />

          <PWAInstallButton />

          <button
            type="button"
            onClick={onOpenCalendar}
            aria-label="Ouvrir mon calendrier et mes échéances"
            title="Calendrier"
            className={ui.iconBtn}
          >
            <Calendar className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={onOpenDocuments}
            aria-label="Ouvrir mes documents"
            title="Documents"
            className={ui.iconBtn}
          >
            <FileText className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={onOpenNotifications}
            aria-label={`Ouvrir mes notifications${unreadCount ? `, ${unreadCount} non lues` : ''}`}
            title="Notifications"
            className={`${ui.iconBtn} relative`}
          >
            <Bell className="h-5 w-5" />
            {unreadCount > 0 && (
              <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#E5484D] px-1 text-[11px] font-bold leading-none text-white ring-2 ring-white">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenProfile}
            aria-label="Ouvrir mon profil et mes paramètres"
            title="Profil"
            className="ml-1 rounded-full transition-shadow hover:ring-4 hover:ring-[#EBF0FF]"
          >
            <span className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-[#EBF0FF] text-xs font-bold text-[#0045F9] ring-1 ring-[#0045F9]/15">
              {profile?.photoURL ? (
                <img src={profile.photoURL} alt="" className="h-full w-full object-cover" />
              ) : (
                initial
              )}
            </span>
          </button>
        </div>
      </div>
      {languageError && (
        <p role="alert" className="mx-auto max-w-5xl px-3 pb-2 text-xs text-red-700 sm:px-5">
          {languageError}
        </p>
      )}
    </header>
  );
};
