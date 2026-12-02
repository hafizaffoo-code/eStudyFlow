import React, { lazy, Suspense, useCallback, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Header } from './components/layout/Header';
import { BottomNav, NavTab } from './components/layout/BottomNav';
import { DashboardTab } from './components/dashboard/DashboardTab';
import { AuthModal } from './components/common/AuthModal';
import { OfflineIndicator } from './components/common/OfflineIndicator';
import { AppLogo } from './components/common/AppLogo';
import { LandingPage } from './components/landing/LandingPage';
import { LanguageProvider, withI18n } from './context/LanguageContext';
import { FEATURES } from './config/features';

const TasksTab = lazy(() => import('./components/tasks/TasksTab').then(module => ({ default: withI18n(module.TasksTab) })));
const JobsTab = lazy(() => import('./components/jobs/JobsTab').then(module => ({ default: withI18n(module.JobsTab) })));
const NewsTab = lazy(() => import('./components/news/NewsTab').then(module => ({ default: withI18n(module.NewsTab) })));
const AssistantTab = lazy(() => import('./components/assistant/AssistantTab').then(module => ({ default: withI18n(module.AssistantTab) })));
const CalendarModal = lazy(() => import('./components/calendar/CalendarModal').then(module => ({ default: withI18n(module.CalendarModal) })));
const DocumentsModal = lazy(() => import('./components/documents/DocumentsModal').then(module => ({ default: withI18n(module.DocumentsModal) })));
const NotificationsModal = lazy(() => import('./components/notifications/NotificationsModal').then(module => ({ default: withI18n(module.NotificationsModal) })));
const ProfileModal = lazy(() => import('./components/profile/ProfileModal').then(module => ({ default: withI18n(module.ProfileModal) })));

function MainApp() {
  const { user, tasks, isLoading, dataError } = useAuth();
  
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [showCalendar, setShowCalendar] = useState(false);
  const [showDocuments, setShowDocuments] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [showAuth, setShowAuth] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');

  const navigate = useCallback((tab: NavTab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0 });
  }, []);

  if (isLoading) {
    return (
      <div role="status" className="min-h-screen bg-[#F8F9FB] flex flex-col items-center justify-center gap-3 p-4">
        <AppLogo size="lg" />
        <div className="flex items-center gap-2 text-sm text-[#6B7280]">
          <Loader2 className="h-4 w-4 animate-spin text-[#0045F9]" />
          <span>Préparation de ton espace personnalisé...</span>
        </div>
      </div>
    );
  }

  // If not authenticated, show landing page
  if (!user) {
    return (
      <>
        <LandingPage
          onLogin={() => { setAuthMode('login'); setShowAuth(true); }}
          onRegister={() => { setAuthMode('register'); setShowAuth(true); }}
        />
        <AuthModal
          isOpen={showAuth}
          onClose={() => setShowAuth(false)}
          initialMode={authMode}
        />
      </>
    );
  }

  const pendingTasksCount = tasks.filter(t => t.status !== 'completed').length;

  return (
    <div className="min-h-screen bg-[#F8F9FB] text-[#17181C] flex flex-col selection:bg-[#EBF0FF] selection:text-[#0045F9]">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[60] focus:rounded-lg focus:bg-white focus:px-3 focus:py-2 focus:text-sm focus:font-semibold focus:text-[#0045F9] focus:shadow-lg">Aller au contenu</a>
      {/* Top Header */}
      <Header
        activeTab={activeTab}
        onNavigate={navigate}
        tasksBadge={pendingTasksCount}
        onOpenCalendar={() => setShowCalendar(true)}
        onOpenDocuments={() => setShowDocuments(true)}
        onOpenNotifications={() => setShowNotifications(true)}
        onOpenProfile={() => setShowProfile(true)}
      />

      {/* Main Container */}
      <main id="main" className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-5 pt-4 sm:pt-8 pb-28 md:pb-12 mb-safe">
        {dataError && (
          <p role="alert" className="mx-auto mb-4 max-w-2xl rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-xs text-red-800">
            {dataError}
          </p>
        )}
        {activeTab === 'home' && (
          <DashboardTab
            onNavigateTab={navigate}
            onOpenCalendar={() => setShowCalendar(true)}
            onOpenDocuments={() => setShowDocuments(true)}
            onOpenProfile={() => setShowProfile(true)}
          />
        )}

        <Suspense fallback={
          <div role="status" className="flex items-center justify-center gap-2 py-16 text-sm text-[#6B7280]">
            <Loader2 className="h-4 w-4 animate-spin text-[#0045F9]" />
            <span>Chargement…</span>
          </div>
        }>
          {activeTab === 'tasks' && (
            <TasksTab
              onOpenCalendar={() => setShowCalendar(true)}
              onOpenDocuments={() => setShowDocuments(true)}
            />
          )}
          {FEATURES.jobs && activeTab === 'jobs' && <JobsTab />}
          {activeTab === 'news' && <NewsTab onBack={() => navigate('home')} />}
          {activeTab === 'ai' && <AssistantTab />}
        </Suspense>
      </main>

      {/* Mobile Bottom Navigation */}
      <BottomNav
        activeTab={activeTab}
        onChangeTab={navigate}
        tasksBadge={pendingTasksCount}
      />

      {/* Modals */}
      {showCalendar && (
        <Suspense fallback={null}>
          <CalendarModal isOpen onClose={() => setShowCalendar(false)} />
        </Suspense>
      )}
      {showDocuments && (
        <Suspense fallback={null}>
          <DocumentsModal isOpen onClose={() => setShowDocuments(false)} />
        </Suspense>
      )}
      {showNotifications && (
        <Suspense fallback={null}>
          <NotificationsModal isOpen onClose={() => setShowNotifications(false)} />
        </Suspense>
      )}
      {showProfile && (
        <Suspense fallback={null}>
          <ProfileModal isOpen onClose={() => setShowProfile(false)} />
        </Suspense>
      )}

      <AuthModal
        isOpen={showAuth}
        onClose={() => setShowAuth(false)}
        initialMode={authMode}
      />

      {/* Offline Alert Indicator */}
      <OfflineIndicator />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <LanguageProvider>
        <MainApp />
      </LanguageProvider>
    </AuthProvider>
  );
}
