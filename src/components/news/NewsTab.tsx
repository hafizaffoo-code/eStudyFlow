import React, { useEffect, useState } from 'react';
import {
  Newspaper,
  ShieldCheck,
  ExternalLink,
  Calendar,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Loader2,
  X,
  Search,
} from 'lucide-react';
import { Modal } from '../common/Modal';
import { ui } from '../common/ui';
import { NewsItem } from '../../types';
import { useLanguage } from '../../context/LanguageContext';
import { hasDistinctArticleContent } from '../../services/newsContent';

const getCategoryLabel = (category: NewsItem['category'], language: 'fr' | 'en') => {
  if (language === 'fr') return category.replace('_', ' ').toUpperCase();
  const labels: Record<NewsItem['category'], string> = {
    all: 'All',
    titre_de_sejour: 'Residence permit',
    travail: 'Work',
    etudes: 'Studies',
    logement: 'Housing',
    caf: 'CAF',
    sante: 'Health',
    transport: 'Transport',
    vie_etudiante: 'Student life',
  };
  return labels[category];
};

export const NewsTab: React.FC<{ onBack?: () => void }> = ({ onBack }) => {
  const { language } = useLanguage();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedArticle, setSelectedArticle] = useState<NewsItem | null>(null);
  const [news, setNews] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [unavailableSources, setUnavailableSources] = useState<string[]>([]);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [isStale, setIsStale] = useState(false);
  const [translationUnavailable, setTranslationUnavailable] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;
    const refreshNews = async () => {
      setLoading(true);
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
        setSelectedArticle(current => current
          ? result.items?.find(item => item.id === current.id) ?? null
          : null);
        setUpdatedAt(result.updatedAt);
        setUnavailableSources(result.unavailableSources || []);
        setIsStale(Boolean(result.isStale));
        setTranslationUnavailable(language === 'en' && !result.translationAvailable);
        setError(null);
      } catch (cause) {
        console.error('Official news request failed:', cause);
        if (active) setError('Impossible de récupérer les actualités officielles.');
      } finally {
        if (active) setLoading(false);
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
  }, [refreshKey, language]);

  const formatDate = (date: string) => {
    const parsed = Date.parse(date);
    return Number.isNaN(parsed)
      ? date
      : new Intl.DateTimeFormat(language === 'en' ? 'en-GB' : 'fr-FR', { dateStyle: 'medium' }).format(parsed);
  };

  const categories = [
    { id: 'all', label: 'Tous' },
    { id: 'titre_de_sejour', label: 'Titre de séjour' },
    { id: 'travail', label: 'Travail' },
    { id: 'etudes', label: 'Études' },
    { id: 'logement', label: 'Logement' },
    { id: 'caf', label: 'CAF' },
    { id: 'sante', label: 'Santé' },
    { id: 'transport', label: 'Transport' },
    { id: 'vie_etudiante', label: 'Vie étudiante' },
  ];

  const filteredNews = news.filter(item => {
    if (selectedCategory !== 'all' && item.category !== selectedCategory) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return item.title.toLowerCase().includes(q) || item.summary.toLowerCase().includes(q);
    }
    return true;
  });

  return (
    <div className="mx-auto max-w-3xl space-y-4 animate-in fade-in">

      {onBack && (
        <button type="button" onClick={onBack} className={`${ui.btnGhost} ${ui.sizeSm} -ml-2`}>
          <ChevronLeft className="h-4 w-4" />
          <span>Accueil</span>
        </button>
      )}

      {/* Header */}
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-[#17181C] sm:text-3xl">Actualités & Sources</h1>
        <p className="mt-1 text-sm text-[#6B7280]">
          Informations administratives vérifiées auprès des autorités françaises
        </p>
      </div>

      {/* Official Sourcing Guarantee Banner */}
      <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-100 bg-emerald-50/70 px-3.5 py-2.5 text-xs">
        <div className="flex items-center gap-2 font-semibold text-emerald-700">
          <ShieldCheck className="h-4 w-4 shrink-0" />
          <span>Sources publiques officielles</span>
        </div>
        <span className="text-right text-[11px] text-[#6B7280]">
          {updatedAt
            ? `Mis à jour ${formatDate(updatedAt)}${isStale ? ' · cache' : ''}`
            : 'Actualisation…'}
        </span>
      </div>

      {translationUnavailable && (
        <p role="status" className="text-xs text-[#6B7280]">
          La traduction anglaise est temporairement indisponible. Les articles restent en français, leur langue source officielle.
        </p>
      )}
      {unavailableSources.length > 0 && (
        <p role="status" className={ui.alertWarning}>
          Sources temporairement indisponibles : {unavailableSources.join(', ')}.
        </p>
      )}
      {error && (
        <div className={`${ui.alertError} flex items-center justify-between gap-3`}>
          <p role="alert">{error}</p>
          <button
            type="button"
            disabled={loading}
            onClick={() => {
              setLoading(true);
              setRefreshKey(key => key + 1);
            }}
            className={`${ui.link} shrink-0`}
          >
            {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Réessayer
          </button>
        </div>
      )}

      {/* Search Input */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
        <input
          type="search"
          aria-label="Rechercher une actualité ou démarche..."
          placeholder="Rechercher une actualité ou démarche..."
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          className={`${ui.input} pl-9 pr-9 [&::-webkit-search-cancel-button]:hidden`}
        />
        {searchQuery && (
          <button
            type="button"
            aria-label="Effacer la recherche"
            onClick={() => setSearchQuery('')}
            className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-600"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Category Pills */}
      <div className="no-scrollbar -mx-1 flex items-center gap-1.5 overflow-x-auto px-1 pb-0.5">
        {categories.map(cat => (
          <button
            key={cat.id}
            type="button"
            aria-pressed={selectedCategory === cat.id}
            onClick={() => setSelectedCategory(cat.id)}
            className={`${ui.chip} ${selectedCategory === cat.id ? ui.chipActive : ui.chipIdle}`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* News Articles Feed */}
      <div className="space-y-3">
        {loading && filteredNews.length === 0 && (
          <div role="status" aria-label="Chargement des actualités…" className="space-y-3">
            {[0, 1, 2].map(index => (
              <div key={index} className={`${ui.card} animate-pulse space-y-2.5 p-5`}>
                <div className="h-3 w-24 rounded bg-gray-100" />
                <div className="h-4 w-4/5 rounded bg-gray-100" />
                <div className="h-3 w-full rounded bg-gray-100" />
              </div>
            ))}
          </div>
        )}
        {filteredNews.map(item => (
          <button
            type="button"
            key={item.id}
            onClick={() => setSelectedArticle(item)}
            className={`${ui.cardInteractive} group block w-full p-5`}
          >
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span className={`flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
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
                {formatDate(item.date)}
              </span>
            </div>

            <h3 className="text-base font-bold leading-snug text-[#17181C] transition-colors group-hover:text-[#0045F9]">
              {item.title}
            </h3>

            <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-[#6B7280]">
              {item.summary}
            </p>

            <div className="mt-3 flex items-center justify-between gap-3 border-t border-gray-100 pt-3 text-xs">
              <div className="flex min-w-0 items-center gap-1 font-medium text-emerald-700">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{item.sourceName}</span>
              </div>
              <span className="flex shrink-0 items-center gap-0.5 font-semibold text-[#0045F9]">
                Lire <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </div>
          </button>
        ))}
        {!loading && filteredNews.length === 0 && (
          <div className={ui.emptyState}>
            <Newspaper className="mx-auto mb-2 h-6 w-6 text-gray-300" />
            Aucune actualité officielle ne correspond à ta recherche.
          </div>
        )}
      </div>

      {/* Article Detail Modal */}
      {selectedArticle && (
        <Modal
          onClose={() => setSelectedArticle(null)}
          icon={<Newspaper className="h-5 w-5" />}
          title={selectedArticle.title}
          description={
            <span className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#EBF0FF] px-2 py-0.5 text-[11px] font-semibold text-[#0045F9]">
                {getCategoryLabel(selectedArticle.category, language)}
              </span>
              <span>{formatDate(selectedArticle.date)}</span>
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
            <span className="text-[11px] text-emerald-700">{`Dernière vérification : ${formatDate(selectedArticle.lastVerified)}`}</span>
          </div>
        </Modal>
      )}
    </div>
  );
};
