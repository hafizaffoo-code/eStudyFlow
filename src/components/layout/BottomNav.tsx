import React from 'react';
import { Home, ListChecks, type LucideIcon } from 'lucide-react';
import { AssistantRobotIcon } from '../common/AssistantRobotIcon';

export type NavTab = 'home' | 'tasks' | 'jobs' | 'ai' | 'news';

export interface PrimaryTab {
  id: NavTab;
  label: string;
  icon?: LucideIcon;
}

/** Main sections, shared by the mobile tab bar and the desktop header. */
export const PRIMARY_TABS: PrimaryTab[] = [
  { id: 'home', label: 'Accueil', icon: Home },
  { id: 'tasks', label: 'Démarches', icon: ListChecks },
  { id: 'ai', label: 'eStudy AI' },
];

export const NavTabIcon: React.FC<{ tab: PrimaryTab; active: boolean; className?: string }> = ({ tab, active, className = 'w-5 h-5' }) =>
  tab.icon ? (
    <tab.icon className={className} strokeWidth={active ? 2.4 : 2} aria-hidden="true" />
  ) : (
    <AssistantRobotIcon className={className} strokeWidth={active ? 2.4 : 2} />
  );

interface BottomNavProps {
  activeTab: NavTab;
  onChangeTab: (tab: NavTab) => void;
  tasksBadge?: number;
}

export const BottomNav: React.FC<BottomNavProps> = ({ activeTab, onChangeTab, tasksBadge }) => (
  <nav
    aria-label="Navigation principale"
    className="fixed bottom-0 left-0 right-0 z-40 border-t border-gray-200/80 bg-white/95 pb-safe backdrop-blur-md select-none md:hidden"
  >
    <div className="mx-auto flex h-16 max-w-md items-stretch justify-around px-2">
      {PRIMARY_TABS.map(tab => {
        const isActive = activeTab === tab.id;
        const badge = tab.id === 'tasks' ? tasksBadge : undefined;

        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChangeTab(tab.id)}
            aria-current={isActive ? 'page' : undefined}
            className={`group relative flex flex-1 touch-manipulation flex-col items-center justify-center gap-1 rounded-xl transition-colors ${
              isActive ? 'text-[#0045F9]' : 'text-[#6B7280] hover:text-[#17181C] active:bg-gray-50'
            }`}
          >
            <span
              aria-hidden="true"
              className={`absolute top-0 h-0.5 w-8 rounded-full bg-[#0045F9] transition-opacity ${isActive ? 'opacity-100' : 'opacity-0'}`}
            />
            <span className="relative">
              <NavTabIcon tab={tab} active={isActive} />
              {badge !== undefined && badge > 0 && (
                <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#0045F9] px-1 text-[11px] font-bold leading-none text-white ring-2 ring-white">
                  {badge > 9 ? '9+' : badge}
                </span>
              )}
            </span>
            <span className={`text-[11px] leading-none ${isActive ? 'font-bold' : 'font-medium'}`}>
              {tab.label}
            </span>
          </button>
        );
      })}
    </div>
  </nav>
);
