import React, { useEffect, useState } from 'react';
import { 
  Calendar, 
  FileText, 
  ChevronRight, 
  ChevronDown,
  ChevronUp,
  Clock, 
  Briefcase,
  Newspaper,
  ShieldCheck,
  ExternalLink,
  AlertCircle,
  X,
  Search,
  Loader2,
  UserRoundPen,
} from 'lucide-react';
import { Modal } from '../common/Modal';
import { ui } from '../common/ui';
import { AssistantRobotIcon } from '../common/AssistantRobotIcon';
import { useAuth } from '../../context/AuthContext';
import { computePermitStatus, getWorkHoursInPeriod, getWorkHoursPeriod } from '../../services/rulesEngine';
import { FEATURES } from '../../config/features';
import { rankNewsForProfile } from '../../services/newsRelevance';
import { COUNTRIES } from '../../data/referenceData';
import { NewsItem } from '../../types';
import { NavTab } from '../layout/BottomNav';
import { useLanguage } from '../../context/LanguageContext';
import { hasDistinctArticleContent } from '../../services/newsContent';

interface DashboardTabProps {
  onNavigateTab: (tab: NavTab) => void;
  onOpenCalendar: () => void;
  onOpenDocuments: () => void;
  onOpenProfile: () => void;
}

export const DashboardTab: React.FC<DashboardTabProps> = ({ 
  onNavigateTab, 
  onOpenCalendar, 
  onOpenDocuments,
  onOpenProfile,
}) => {
  const { profile, tasks, workLogs, user } = useAuth();
  const { language } = useLanguage();

  // News section state
  const [selectedNewsCategory, setSelectedNewsCategory] = useState<string>('all');
  const [newsSearchQuery, setNewsSearchQuery] = useState('');
  const [selectedArticle, setSelectedArticle] = useState<NewsItem | null>(null);
  const [showAllNews, setShowAllNews] = useState(false);
  const [news, setNews] = useState<NewsItem[]>([]);
  const [newsLoading, setNewsLoading] = useState(true);
  const [newsError, setNewsError] = useState<string | null>(null);
  const [newsUpdatedAt, setNewsUpdatedAt] = useState<string | null>(null);
  const [unavailableNewsSources, setUnavailableNewsSources] = useState<string[]>([]);
  const [newsStale, setNewsStale] = useState(false);
  const [newsTranslationUnavailable, setNewsTranslationUnavailable] = useState(false);
  const [newsRefreshKey, setNewsRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;
    const refreshNews = async () => {
      try {
        const response = await fetch(`/api/news?lang=${language}`);
        if (!response.ok) throw new Error(`official_news_http_${response.status}`);
        const result = await response.json() as {
          items?: NewsItem[];
          updatedAt?: string;
          unavailableSources?: string[];
          isStale?: boolean;
          translationAvailable?: boolean;
        };
        if (!Array.isArray(result.items) || !result.updatedAt) {
          throw new Error('invalid_official_news_response');
        }
        if (!active) return;
        setNews(result.items);
        setNewsUpdatedAt(result.updatedAt);
        setUnavailableNewsSources(result.unavailableSources || []);
        setNewsStale(Boolean(result.isStale));
        setNewsTranslationUnavailable(language === 'en' && !result.translationAvailable);
        setNewsError(null);
      } catch (error) {
        console.error('Official news request failed:', error);
        if (active) setNewsError('Impossible de récupérer les actualités officielles. Vérifie ta connexion puis réessaie.');
      } finally {
        if (active) setNewsLoading(false);
      }
    };

    void refreshNews();
    const interval = window.setInterval(() => void refreshNews(), 30 * 60 * 1000);
    window.addEventListener('focus', refreshNews);
    return () => {
      active = false;
      window.clearInterval(interval);
      window.removeEventListener('focus', refreshNews);
    };
  }, [newsRefreshKey, language]);

  if (!profile) return null;

  // Account owner's name / first name (cleans parentheses e.g. "Hafiz (Bénin)" -> "Hafiz")
  const userGreetingName = (profile?.displayName || user?.displayName || '')
    .replace(/\s*\([^)]*\)/g, '')
    .trim() || profile.username || '';

  const isEU = COUNTRIES.some(country => country.name === profile.nationality && country.isEU)
    || profile.visaType === 'Passeport européen / citoyen UE';
  const permitStatus = computePermitStatus(profile.permitExpiryDate, isEU);

  // Next critical / todo task
  const pendingTasks = tasks.filter(t => t.status !== 'completed');
  const nextTask = pendingTasks.find(t => t.isUrgent) || pendingTasks[0] || tasks[0];

  // Completed tasks count & percentage
  const completedTasksCount = tasks.filter(t => t.status === 'completed').length;
  const totalTasksCount = tasks.length;
  const progressRatio = totalTasksCount > 0 ? completedTasksCount / totalTasksCount : 0;
  const circleCircumference = 2 * Math.PI * 30; // r = 30
  const circleOffset = circleCircumference - (circleCircumference * progressRatio);

  // Total work hours
  const totalHoursWorked = getWorkHoursInPeriod(workLogs, getWorkHoursPeriod(profile.permitExpiryDate));

  // News categories & filter
  const newsCategories = [
    { id: 'all', label: 'Tous' },
    { id: 'titre_de_sejour', label: 'Titre de séjour' },
    { id: 'travail', label: 'Travail' },
    { id: 'caf', label: 'CAF' },
    { id: 'sante', label: 'Santé' },
    { id: 'etudes', label: 'Études' },
  ];

  const profileNews = rankNewsForProfile(news, profile);
  const filteredNews = profileNews.filter(item => {
    if (selectedNewsCategory !== 'all' && item.category !== selectedNewsCategory) return false;
    if (newsSearchQuery.trim()) {
      const q = newsSearchQuery.toLowerCase();
      return item.title.toLowerCase().includes(q) || item.summary.toLowerCase().includes(q);
    }
    return true;
  });

  const displayedNews = showAllNews ? filteredNews : filteredNews.slice(0, 3);
  const formattedNewsDate = (date: string) => {
    const parsed = Date.parse(date);
    return Number.isNaN(parsed)
      ? date
      : new Intl.DateTimeFormat(language === 'en' ? 'en-GB' : 'fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }).format(parsed);
  };

  const deadlineTone = isEU || !profile.permitExpiryDate
    ? { tile: 'bg-gray-100 text-[#4B5563]', text: 'text-[#17181C]' }
    : permitStatus.badgeColor === 'red'
    ? { tile: 'bg-red-50 text-[#E5484D]', text: 'text-red-700' }
    : permitStatus.badgeColor === 'amber'
    ? { tile: 'bg-amber-50 text-amber-600', text: 'text-amber-700' }
    : { tile: 'bg-emerald-50 text-[#22A06B]', text: 'text-emerald-700' };

  return (
    <div className="mx-auto max-w-3xl space-y-4 animate-in fade-in">

      {/* ================= GREETING HEADER ================= */}
      <div className="pb-1">
        <h1 className="text-2xl font-extrabold tracking-tight text-[#17181C] sm:text-3xl">
          {`Bonjour${userGreetingName ? ` ${userGreetingName}` : ''}`}
        </h1>
        <p className="mt-1 text-sm text-[#6B7280]">
          Voici ce qui compte pour toi aujourd'hui.
        </p>
      </div>

      {(!profile.nationality || !profile.city || profile.visaType === 'Je ne sais pas') && (
        <div className="flex flex-col gap-3 rounded-2xl border border-blue-100 bg-[#EBF0FF]/60 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <UserRoundPen className="mt-0.5 h-5 w-5 shrink-0 text-[#0045F9]" />
            <div>
              <h2 className="text-sm font-bold text-[#17181C]">Complète ta situation réelle</h2>
              <p className="mt-0.5 text-xs text-[#4B5563]">Ajoute ta nationalité, ta ville et ton statut pour générer tes démarches personnalisées.</p>
            </div>
          </div>
          <button type="button" onClick={onOpenProfile} className={`${ui.btnPrimary} ${ui.sizeSm} shrink-0`}>
            Renseigner mon profil
          </button>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {/* ================= CARTE 1 : MON PARCOURS ================= */}
        <section className={`${ui.card} flex flex-col p-5`}>
          <h2 className="mb-4 text-xs font-semibold uppercase tracking-wide text-[#6B7280]">Mon parcours</h2>

          <div className="flex flex-1 items-center gap-4">
            {/* Circular Progress Ring */}
            <div
              className="relative flex h-20 w-20 shrink-0 items-center justify-center"
              role="img"
              aria-label={`${completedTasksCount} / ${totalTasksCount}`}
            >
              <svg className="h-full w-full -rotate-90" viewBox="0 0 76 76" aria-hidden="true">
                <circle cx="38" cy="38" r="30" stroke="#EEF0F3" strokeWidth="7" fill="none" />
                <circle
                  cx="38"
                  cy="38"
                  r="30"
                  stroke="#0045F9"
                  strokeWidth="7"
                  strokeDasharray={circleCircumference}
                  strokeDashoffset={circleOffset}
                  strokeLinecap="round"
                  fill="none"
                  className="transition-all duration-700 ease-out"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-base font-extrabold leading-none tabular-nums text-[#17181C]">
                  {completedTasksCount}/{totalTasksCount}
                </span>
              </div>
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold leading-snug text-[#17181C] sm:text-base">
                {totalTasksCount ? `${completedTasksCount} démarches sur ${totalTasksCount} terminées` : 'Aucune démarche personnalisée pour le moment'}
              </p>
              <p className="mt-1 text-xs text-[#6B7280]">
                {totalTasksCount && completedTasksCount >= totalTasksCount
                  ? 'Toutes tes démarches sont terminées.'
                  : 'Ta progression est calculée à partir de tes démarches enregistrées.'}
              </p>
            </div>
          </div>

          <button type="button" onClick={() => onNavigateTab('tasks')} className={`${ui.link} group mt-4 self-start text-sm`}>
            <span>Continuer mon parcours</span>
            <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </button>
        </section>

        {/* ================= CARTE 2 : MA PROCHAINE DÉMARCHE ================= */}
        <section className={`${ui.card} flex flex-col p-5`}>
          <h2 className="mb-4 text-xs font-semibold uppercase tracking-wide text-[#6B7280]">Ma prochaine démarche</h2>
          <div className="flex flex-1 items-start gap-3">
            <div className={ui.iconTile}>
              <FileText className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="text-base font-bold leading-snug text-[#17181C]">
                {nextTask ? nextTask.title : 'Aucune démarche enregistrée'}
              </h3>
              <p className="mt-1 line-clamp-2 text-xs text-[#6B7280]">
                {nextTask?.shortDescription || 'Renseigne ton profil pour obtenir des démarches adaptées.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigateTab('tasks')}
            className={`${ui.btnPrimary} ${ui.sizeMd} mt-4 w-full`}
          >
            <span>Voir ma démarche</span>
            <ChevronRight className="h-4 w-4" />
          </button>
        </section>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {/* ================= CARTE 3 : PROCHAINE ÉCHÉANCE ================= */}
        <button
          type="button"
          onClick={onOpenCalendar}
          className={`${ui.cardInteractive} group flex items-center gap-3 p-4`}
        >
          <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${deadlineTone.tile}`}>
            <Calendar className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs text-[#6B7280]">Prochaine échéance :</div>
            <div className={`line-clamp-2 text-sm font-bold ${deadlineTone.text}`}>
              {isEU ? 'Citoyen européen' : profile.permitExpiryDate ? permitStatus.statusText : 'Échéance à renseigner'}
            </div>
          </div>
          <ChevronRight className="h-4 w-4 shrink-0 text-[#0045F9] transition-transform group-hover:translate-x-0.5" />
        </button>

        {/* ================= CARTE 5 : UNE QUESTION ? ================= */}
        <button
          type="button"
          onClick={() => onNavigateTab('ai')}
          className={`${ui.cardInteractive} group flex items-center gap-3 p-4`}
        >
          <div className={ui.iconTile}>
            <AssistantRobotIcon className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-bold text-[#17181C]">Une question ?</div>
            <div className="line-clamp-2 text-xs text-[#6B7280]">
              eStudy AI t'aide à comprendre tes démarches.
            </div>
          </div>
          <ChevronRight className="h-4 w-4 shrink-0 text-[#0045F9] transition-transform group-hover:translate-x-0.5" />
        </button>
      </div>

      {FEATURES.jobs && (
        <button
          type="button"
          onClick={() => onNavigateTab('jobs')}
          className={`${ui.cardInteractive} group flex w-full items-center gap-3 p-4`}
        >
          <div className={ui.iconTile}>
            <Briefcase className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-bold text-[#17181C]">Emploi étudiant</div>
            <div className="text-xs text-[#6B7280]">
              {isEU
                ? `${totalHoursWorked} h suivies sur la période`
                : `${totalHoursWorked} h suivies sur ${profile.annualWorkHoursLimit || 964} h`}
            </div>
          </div>
          <span className="flex items-center gap-1 text-xs font-semibold text-[#0045F9]">
            <Clock className="h-3.5 w-3.5" />
            Voir
            <ChevronRight className="h-4 w-4" />
          </span>
        </button>
      )}

      {/* ================= CARTE 4 : ACTUALITÉS ET SOURCES ================= */}
      <section className={`${ui.card} space-y-4 p-5`}>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className={ui.iconTile}>
              <Newspaper className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold leading-tight text-[#17181C]">
                Actualités & sources officielles
              </h2>
              <p className="mt-0.5 text-xs text-[#6B7280]">
                Informations récentes classées selon ta situation
              </p>
            </div>
          </div>
          <button type="button" onClick={() => onNavigateTab('news')} className={`${ui.link} shrink-0 text-sm`}>
            Toutes
          </button>
        </div>

        {/* Guarantee Banner */}
        <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-100 bg-emerald-50/70 px-3.5 py-2.5 text-xs">
          <div className="flex items-center gap-2 font-semibold text-emerald-700">
            <ShieldCheck className="h-4 w-4 shrink-0" />
            <span>Sources officielles uniquement</span>
          </div>
          <span className="hidden text-right text-[11px] text-[#6B7280] xs:inline">
            {newsLoading && !news.length
              ? 'Actualisation…'
              : `${profileNews.length} actualité${profileNews.length > 1 ? 's' : ''} pour ton profil`}
            {newsUpdatedAt && (
              <span className="mt-0.5 block">
                Mis à jour {new Intl.DateTimeFormat(language === 'en' ? 'en-GB' : 'fr-FR', { dateStyle: 'short', timeStyle: 'short' }).format(Date.parse(newsUpdatedAt))}
                {newsStale ? ' • données en cache' : ''}
              </span>
            )}
          </span>
        </div>
        {newsTranslationUnavailable && (
          <p role="status" className="text-xs text-[#6B7280]">
            Les articles sont affichés en français, leur langue source officielle.
          </p>
        )}

        {(newsError || unavailableNewsSources.length > 0) && (
          <div className={`${ui.alertWarning} flex items-start justify-between gap-3`}>
            <p role={newsError ? 'alert' : 'status'}>
              {newsError || `Certaines sources officielles sont temporairement indisponibles : ${unavailableNewsSources.join(', ')}.`}
            </p>
            {newsError && (
              <button
                type="button"
                disabled={newsLoading}
                onClick={() => {
                  setNewsLoading(true);
                  setNewsRefreshKey(key => key + 1);
                }}
                className={`${ui.link} shrink-0`}
              >
                {newsLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Réessayer
              </button>
            )}
          </div>
        )}

        {/* Search input */}
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="search"
            aria-label="Rechercher une actualité ou démarche..."
            placeholder="Rechercher une actualité ou démarche..."
            value={newsSearchQuery}
            onChange={e => setNewsSearchQuery(e.target.value)}
            className={`${ui.input} bg-[#F8F9FB] py-2 pl-9 pr-9 [&::-webkit-search-cancel-button]:hidden`}
          />
          {newsSearchQuery && (
            <button
              type="button"
              aria-label="Effacer la recherche"
              onClick={() => setNewsSearchQuery('')}
              className="absolute right-1.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-600"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Category Filter Pills */}
        <div className="no-scrollbar -mx-1 flex items-center gap-1.5 overflow-x-auto px-1 pb-0.5">
          {newsCategories.map(cat => (
            <button
              key={cat.id}
              type="button"
              aria-pressed={selectedNewsCategory === cat.id}
              onClick={() => setSelectedNewsCategory(cat.id)}
              className={`${ui.chip} ${selectedNewsCategory === cat.id ? ui.chipActive : ui.chipIdle}`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* News Items List */}
        <div className="space-y-2">
          {newsLoading && !news.length ? (
            <div role="status" aria-label="Chargement des actualités officielles…" className="space-y-2">
              {[0, 1, 2].map(index => (
                <div key={index} className="animate-pulse space-y-2 rounded-xl border border-gray-100 p-3.5">
                  <div className="h-3 w-24 rounded bg-gray-100" />
                  <div className="h-3.5 w-4/5 rounded bg-gray-100" />
                  <div className="h-3 w-full rounded bg-gray-100" />
                </div>
              ))}
            </div>
          ) : displayedNews.length > 0 ? (
            displayedNews.map(item => (
              <button
                type="button"
                key={item.id}
                onClick={() => setSelectedArticle(item)}
                className="group block w-full space-y-1.5 rounded-xl border border-gray-100 bg-white p-3.5 text-left transition hover:border-[#0045F9]/30 hover:bg-[#F8F9FB]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                    item.importance === 'urgent'
                      ? 'bg-red-50 text-red-700'
                      : item.importance === 'recommended'
                      ? 'bg-[#EBF0FF] text-[#0045F9]'
                      : 'bg-gray-100 text-[#4B5563]'
                  }`}>
                    {item.importance === 'urgent' && <AlertCircle className="h-3 w-3" />}
                    {item.importance === 'urgent' ? 'Important' : 'Information'}
                  </span>

                  <span className="flex items-center gap-1 text-[11px] text-gray-400">
                    <Calendar className="h-3 w-3" />
                    {formattedNewsDate(item.date)}
                  </span>
                </div>

                <h3 className="text-sm font-semibold leading-snug text-[#17181C] transition-colors group-hover:text-[#0045F9]">
                  {item.title}
                </h3>

                <p className="line-clamp-2 text-xs leading-relaxed text-[#6B7280]">
                  {item.summary}
                </p>

                <div className="flex items-center justify-between gap-2 pt-1 text-[11px]">
                  <div className="flex min-w-0 items-center gap-1 font-medium text-emerald-700">
                    <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{item.sourceName}</span>
                  </div>
                  <span className="flex shrink-0 items-center gap-0.5 font-semibold text-[#0045F9]">
                    Lire <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </div>
              </button>
            ))
          ) : (
            <div className={ui.emptyState}>
              <Newspaper className="mx-auto mb-2 h-6 w-6 text-gray-300" />
              {newsError
                ? 'Les actualités officielles sont indisponibles pour le moment.'
                : 'Aucune actualité officielle récente ne correspond à ton profil ou à cette recherche.'}
            </div>
          )}
        </div>

        {/* Expand / Show all button if more than 3 */}
        {filteredNews.length > 3 && (
          <button
            type="button"
            aria-expanded={showAllNews}
            onClick={() => setShowAllNews(!showAllNews)}
            className={`${ui.btnSecondary} ${ui.sizeMd} w-full`}
          >
            <span>{showAllNews ? 'Réduire la liste' : `Voir les ${filteredNews.length} actualités`}</span>
            {showAllNews ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
        )}
      </section>

      {/* ================= ARTICLE DETAIL MODAL ================= */}
      {selectedArticle && (
        <Modal
          onClose={() => setSelectedArticle(null)}
          icon={<Newspaper className="h-5 w-5" />}
          title={selectedArticle.title}
          description={
            <span className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#EBF0FF] px-2 py-0.5 text-[11px] font-semibold text-[#0045F9]">
                {selectedArticle.category.replace(/_/g, ' ').toUpperCase()}
              </span>
              <span>{formattedNewsDate(selectedArticle.date)}</span>
            </span>
          }
          footer={
            <>
              <button type="button" onClick={() => setSelectedArticle(null)} className={`${ui.btnGhost} ${ui.sizeMd}`}>
                Fermer
              </button>
              <a
                href={selectedArticle.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`${ui.btnPrimary} ${ui.sizeMd}`}
              >
                <span>Accéder au site officiel</span>
                <ExternalLink className="h-4 w-4" />
              </a>
            </>
          }
        >
          <p className="mb-4 rounded-xl border border-gray-100 bg-[#F8F9FB] p-3.5 text-sm font-medium leading-relaxed text-[#17181C]">
            {selectedArticle.summary}
          </p>

          {hasDistinctArticleContent(selectedArticle.summary, selectedArticle.content) && (
            <div className="mb-5 space-y-3 text-sm leading-relaxed text-[#4B5563]">
              <p>{selectedArticle.content}</p>
            </div>
          )}

          <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-100 bg-emerald-50/70 p-3.5 text-xs">
            <div>
              <div className="flex items-center gap-1 font-semibold text-emerald-900">
                <ShieldCheck className="h-4 w-4 text-[#22A06B]" />
                Source certifiée
              </div>
              <div className="text-xs text-emerald-800">{selectedArticle.sourceName}</div>
            </div>
            <span className="text-[11px] text-emerald-700">{`Dernière vérification : ${formattedNewsDate(selectedArticle.lastVerified)}`}</span>
          </div>
        </Modal>
      )}

    </div>
  );
};
