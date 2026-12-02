import * as cheerio from 'cheerio';

/**
 * Free alternative to paid web search: eStudy AI reads the relevant Service-Public.gouv.fr fiches
 * itself (public content, reusable under the Licence Ouverte) and answers from them.
 * Pages are fetched on demand and cached in memory.
 */

interface OfficialFiche {
  id: string;
  /** Lower-case, accent-free phrases; French and English. */
  keywords: string[];
}

export interface OfficialExcerpt {
  title: string;
  url: string;
  verified?: string;
  content: string;
}

const FICHES: OfficialFiche[] = [
  { id: 'F2231', keywords: ['titre', 'titre de sejour', 'carte de sejour', 'vls-ts', 'vls ts', 'visa', 'renouvel', 'prefecture', 'anef', 'expir', 'pluriannuel', 'validation', 'ofii', 'timbre', 'taxe', 'stage', 'residence permit', 'renew', 'permit'] },
  { id: 'F2713', keywords: ['travail', 'travailler', 'job', 'emploi', 'heures', '964', '822', 'salari', 'employeur', 'contrat', 'alternance', 'apprentissage', 'auto-entrepreneur', 'auto entrepreneur', 'micro-entreprise', 'freelance', 'work', 'hours', 'employer', 'second job', 'deuxieme job'] },
  { id: 'F2229', keywords: ['apres mes etudes', 'apres le master', 'apres mon master', 'fin d\'etudes', 'fin de mes etudes', 'diplome', 'changement de statut', 'premier emploi', 'cdi', 'after graduation', 'after my studies', 'after my master', 'after graduating', 'after i graduate', 'graduate', 'change of status'] },
  { id: 'F17319', keywords: ['recherche d\'emploi', 'chercher un emploi', 'creation d\'entreprise', 'creer une entreprise', 'aps', 'apres le diplome', 'fin d\'etudes', 'job search', 'job seeker', 'start a business'] },
  { id: 'F15898', keywords: ['changement de statut', 'carte salarie', 'travailleur temporaire', 'autorisation de travail', 'cdi', 'cdd', 'work permit', 'work authorisation', 'work authorization'] },
  { id: 'F15763', keywords: ['recepisse', 'prolongation', 'en attente', 'instruction', 'retard', 'expire', 'pas encore recu', 'receipt', 'waiting', 'pending'] },
  { id: 'F36206', keywords: ['attestation de depot', 'attestation de prolongation', 'attestation de demande', 'attestation anef', 'certificate of application'] },
  { id: 'F31969', keywords: ['refus', 'oqtf', 'recours', 'bloque', 'rendez-vous', 'rendez vous', 'ne repond pas', 'irregul', 'sans papiers', 'probleme avec la prefecture', 'refused', 'appeal', 'no appointment'] },
  { id: 'F33052', keywords: ['justificatif de domicile', 'heberge', 'hebergement', 'attestation d\'hebergement', 'adresse', 'proof of address'] },
  { id: 'F21032', keywords: ['perte', 'perdu', 'vol', 'vole', 'lost', 'stolen'] },
  { id: 'F12006', keywords: ['apl', 'caf', 'aide au logement', 'aides au logement', 'allocation logement', 'als', 'housing benefit', 'housing allowance'] },
  { id: 'F1563', keywords: ['apl', 'caf', 'aide au logement', 'crous', 'residence etudiante', 'loyer', 'housing benefit', 'rent'] },
  { id: 'F33453', keywords: ['garant', 'caution', 'visale', 'garantie', 'bail', 'guarantor', 'deposit', 'lease'] },
  { id: 'F12859', keywords: ['assurance maladie', 'securite sociale', 'ameli', 'carte vitale', 'cpam', 'sante', 'medecin', 'mutuelle', 'complementaire', 'soins', 'health insurance', 'social security', 'doctor'] },
  { id: 'F2865', keywords: ['cvec', 'frais d\'inscription', 'droits d\'inscription', 'frais differencies', 'inscription', 'tuition', 'registration fee'] },
];

const BASE_URL = 'https://www.service-public.gouv.fr/particuliers/vosdroits/';
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const FETCH_TIMEOUT_MS = 8000;
const MAX_FICHE_CHARS = 22_000;
const MAX_FICHES_PER_ANSWER = 3;

const cache = new Map<string, { excerpt: OfficialExcerpt; fetchedAt: number }>();
const inFlight = new Map<string, Promise<OfficialExcerpt | null>>();

const normalize = (value: string) =>
  ` ${value.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’`]/g, '\'').toLowerCase()} `;

/** True when the keyword starts a word in the text ("renouvel" matches "renouvellement", "rent" does not match "parents"). */
function matchesWord(text: string, keyword: string): boolean {
  const escaped = keyword.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(^|[^a-z0-9])${escaped}`).test(text);
}

/** Picks the fiches that match the student's question (and, more lightly, the previous one). */
export function selectFicheIds(message: string, previousUserMessage = ''): string[] {
  const current = normalize(message);
  const previous = normalize(previousUserMessage);
  return FICHES
    .map((fiche, order) => {
      const score = fiche.keywords.reduce((total, keyword) =>
        total + (matchesWord(current, keyword) ? 2 : 0) + (matchesWord(previous, keyword) ? 1 : 0), 0);
      return { id: fiche.id, score, order };
    })
    .filter(entry => entry.score > 0)
    .sort((a, b) => b.score - a.score || a.order - b.order)
    .slice(0, MAX_FICHES_PER_ANSWER)
    .map(entry => entry.id);
}

/** Returns the official excerpts relevant to the question. Never throws: unavailable pages are skipped. */
export async function getOfficialExcerpts(message: string, previousUserMessage?: string): Promise<OfficialExcerpt[]> {
  const ids = selectFicheIds(message, previousUserMessage);
  const excerpts = await Promise.all(ids.map(loadFiche));
  return excerpts.filter((excerpt): excerpt is OfficialExcerpt => excerpt !== null);
}

async function loadFiche(id: string): Promise<OfficialExcerpt | null> {
  const cached = cache.get(id);
  if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) return cached.excerpt;

  let pending = inFlight.get(id);
  if (!pending) {
    pending = fetchFiche(id)
      .then(excerpt => {
        cache.set(id, { excerpt, fetchedAt: Date.now() });
        return excerpt;
      })
      .catch(error => {
        console.warn(`Official fiche ${id} unavailable:`, error instanceof Error ? error.message : error);
        return cached?.excerpt ?? null; // an expired copy is better than nothing
      })
      .finally(() => inFlight.delete(id));
    inFlight.set(id, pending);
  }
  return pending;
}

async function fetchFiche(id: string): Promise<OfficialExcerpt> {
  const url = `${BASE_URL}${id}`;
  const response = await fetch(url, {
    headers: { 'User-Agent': 'eStudyFlow official public-information reader/1.0' },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);

  const $ = cheerio.load(await response.text());
  const article = $('main article').first();
  if (!article.length) throw new Error('no article');

  article.find([
    'script', 'style', 'noscript', 'button', 'form', 'nav', 'svg',
    '.sp-toolbar', '.fr-modal', '.fr-alert', '.fr-sr-only', '.fr-tooltip', '[role="tooltip"]',
    '.sp-autre-cas', '.fr-tabs__list', '[class*="favori"]', '[class*="share"]',
  ].join(',')).remove();
  article.find('h1,h2,h3,h4,h5,p,li,tr,dt,dd,.fr-highlight').each((_, element) => {
    $(element).append('\n');
  });

  const title = $('h1').first().text().replace(/\s+/g, ' ').trim() || id;
  const text = article.text()
    .replace(/:\s*titleContent/g, '')
    .replace(/[ \t ]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{2,}/g, '\n')
    .trim();
  const verified = text.match(/Vérifié le (\d{1,2} \S+ \d{4})/)?.[1];
  const start = text.indexOf(title);
  const content = (start >= 0 ? text.slice(start + title.length) : text).trim();
  if (content.length < 200) throw new Error('empty article');

  return {
    title,
    url,
    verified,
    content: content.length > MAX_FICHE_CHARS ? `${content.slice(0, MAX_FICHE_CHARS)}\n[…]` : content,
  };
}
