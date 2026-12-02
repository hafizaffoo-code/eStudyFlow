import React, { useState, useRef, useEffect } from 'react';
import {
  Send,
  ExternalLink,
  ShieldCheck,
  RotateCcw,
  Loader2,
} from 'lucide-react';
import { ui } from '../common/ui';
import { useAuth } from '../../context/AuthContext';
import { collection, deleteDoc, doc, getDocs, onSnapshot, orderBy, query, setDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { AssistantRobotIcon } from '../common/AssistantRobotIcon';
import { useLanguage } from '../../context/LanguageContext';
import { COUNTRIES } from '../../data/referenceData';
import { getWorkHoursInPeriod, getWorkHoursPeriod } from '../../services/rulesEngine';
import type { JobApplication, StudentProfile, UserDocumentItem, UserTask, WorkLog } from '../../types';
import { ChatMarkdown } from './ChatMarkdown';
import { createId } from '../../lib/id';

/** Everything eStudy AI needs to know about the student's situation, without identifiers or contact details. */
function buildAssistantContext(
  profile: StudentProfile | null,
  tasks: UserTask[],
  workLogs: WorkLog[],
  documents: UserDocumentItem[],
  applications: JobApplication[],
) {
  const country = COUNTRIES.find(item =>
    (profile?.nationalityCode && item.code === profile.nationalityCode) || item.name === profile?.nationality);
  const openTasks = tasks
    .filter(task => task.status !== 'completed')
    .sort((a, b) => Number(Boolean(b.isUrgent)) - Number(Boolean(a.isUrgent))
      || (a.dueDate || '9999').localeCompare(b.dueDate || '9999'))
    .slice(0, 20)
    .map(task => ({ title: task.title, status: task.status, dueDate: task.dueDate, isUrgent: task.isUrgent }));
  const applicationCounts = applications.reduce<Record<string, number>>((counts, application) => {
    counts[application.status] = (counts[application.status] || 0) + 1;
    return counts;
  }, {});

  return {
    profile: profile ? {
      displayName: profile.displayName || profile.username,
      nationality: profile.nationality,
      nationalityRegime: country?.regimeNotes,
      residenceCountry: profile.residenceCountry,
      city: profile.city,
      postalCode: profile.postalCode,
      arrivalDate: profile.arrivalDate,
      visaType: profile.visaType,
      residencePermitType: profile.residencePermitType,
      permitExpiryDate: profile.permitExpiryDate,
      school: profile.school,
      studyLevel: profile.studyLevel,
      studyField: profile.studyField,
      formationType: profile.formationType,
      studyYear: profile.studyYear,
      housingStatus: profile.housingStatus,
      healthInsuranceStatus: profile.healthInsuranceStatus,
      studentStatus: profile.studentStatus,
      employmentGoals: profile.employmentGoals,
      annualWorkHoursLimit: profile.annualWorkHoursLimit,
    } : {},
    ...(() => {
      const period = getWorkHoursPeriod(profile?.permitExpiryDate);
      return {
        workHoursThisYear: getWorkHoursInPeriod(workLogs, period),
        workHoursPeriod: { start: period.start, end: period.end, basis: period.basis },
      };
    })(),
    openTasks,
    completedTaskCount: tasks.length - tasks.filter(task => task.status !== 'completed').length,
    documents: documents.slice(0, 20).map(item => ({ label: item.label, status: item.status, expiryDate: item.expiryDate })),
    applications: applicationCounts,
  };
}

interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  sources?: { title: string; url: string }[];
  timestamp: string;
}

export const AssistantTab: React.FC = () => {
  const { profile, user, tasks, workLogs, documents, applications } = useAuth();
  const { language } = useLanguage();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [isResetting, setIsResetting] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  // The reset button asks for a second click, then disarms itself after a few seconds.
  useEffect(() => {
    if (!confirmReset) return;
    const timer = window.setTimeout(() => setConfirmReset(false), 4000);
    return () => window.clearTimeout(timer);
  }, [confirmReset]);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const initialGreeting: ChatMessage = {
    id: 'welcome',
    sender: 'assistant',
    text: language === 'en'
      ? `Hello ${profile?.displayName || profile?.username || ''}!

I’m **eStudy AI**, your personal assistant for navigating procedures in France.

Your profile information is used to tailor answers:
- Nationality: **${profile?.nationality || 'not provided'}**
- Status: **${profile?.visaType || 'not provided'}**
- City: **${profile?.city || 'not provided'}**
- Permit expiry: **${profile?.permitExpiryDate || 'not provided'}**

Ask about your residence permit, CAF, health insurance, work, or studies. Verify important information with official sources.`
      : `Bonjour ${profile?.displayName || profile?.username || ''} !

Je suis **eStudy AI**, ton assistant personnel pour toutes tes démarches en France.

Les informations de ton profil sont utilisées pour contextualiser les réponses :
- Nationalité : **${profile?.nationality || 'non renseignée'}**
- Statut : **${profile?.visaType || 'non renseigné'}**
- Ville : **${profile?.city || 'non renseignée'}**
- Échéance de titre : **${profile?.permitExpiryDate || 'non renseignée'}**

Pose une question sur ton titre de séjour, la CAF, l’Assurance Maladie, le travail ou tes études. Vérifie les informations importantes auprès des sources officielles.`,
    sources: [
      { title: 'Service-Public.fr', url: 'https://www.service-public.fr/' },
      { title: 'Campus France', url: 'https://www.campusfrance.org/' },
      { title: 'ANEF Démarches en ligne', url: 'https://administration-etrangers-en-france.interieur.gouv.fr/' },
    ],
    timestamp: new Date().toLocaleTimeString(language === 'en' ? 'en-GB' : 'fr-FR', { hour: '2-digit', minute: '2-digit' }),
  };

  useEffect(() => {
    if (!user) return;
    const messagesQuery = query(
      collection(db, 'users', user.uid, 'assistantMessages'),
      orderBy('createdAt', 'asc'),
    );
    return onSnapshot(messagesQuery, snapshot => {
      if (snapshot.empty) {
        setMessages([initialGreeting]);
      } else {
        setMessages(snapshot.docs.map(item => item.data() as ChatMessage));
      }
      setHistoryLoaded(true);
      setChatError(null);
    }, error => {
      console.error('Assistant history listener error:', error);
      setMessages([initialGreeting]);
      setHistoryLoaded(true);
      setChatError('Impossible de charger ton historique de conversation.');
    });
  }, [user, profile, language]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const quickQuestions = language === 'en' ? [
    'Can I work with my residence permit?',
    'When should I renew my permit?',
    'How does CAF housing benefit work?',
    'How do I register for health insurance?',
    'I have just arrived in France. What should I do?',
    'Can I do a work-study programme?',
    'What should I do after my Master’s degree?',
  ] : [
    'Est-ce que je peux travailler avec mon titre ?',
    'Quand dois-je renouveler mon titre ?',
    'Comment fonctionne la CAF (APL) ?',
    'Comment m’inscrire à l’Assurance Maladie ?',
    'Je viens d’arriver en France, que dois-je faire ?',
    'Puis-je faire une alternance ?',
    'Que dois-je faire après mon Master ?',
  ];

  const handleSend = async (textToSend?: string) => {
    const text = textToSend || inputText.trim();
    if (!text || isLoading || !historyLoaded || !user) return;

    const userMsg: ChatMessage = {
      id: createId(),
      sender: 'user',
      text,
      timestamp: new Date().toLocaleTimeString(language === 'en' ? 'en-GB' : 'fr-FR', { hour: '2-digit', minute: '2-digit' }),
    };

    setInputText('');
    setIsLoading(true);
    setChatError(null);

    try {
      await setDoc(doc(db, 'users', user.uid, 'assistantMessages', userMsg.id), {
        ...userMsg,
        createdAt: Date.now(),
      });
      setMessages(prev => (prev.some(m => m.id === userMsg.id) ? prev : [...prev, userMsg])); // the Firestore listener may have added it already
      const token = await user.getIdToken();
      const response = await fetch('/api/assistant', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          message: text,
          language,
          context: buildAssistantContext(profile, tasks, workLogs, documents, applications),
          history: messages
            .filter(m => m.id !== 'welcome')
            .slice(-16)
            .map(m => ({ role: m.sender, content: m.text })),
        }),
      });

      const data = await response.json() as { text?: string; sources?: ChatMessage['sources']; error?: string };
      if (!response.ok) throw new Error(data.error || 'assistant_request_failed');

      const botMsg: ChatMessage = {
        id: createId(),
        sender: 'assistant',
        text: data.text || '',
        sources: data.sources || [],
        timestamp: new Date().toLocaleTimeString(language === 'en' ? 'en-GB' : 'fr-FR', { hour: '2-digit', minute: '2-digit' }),
      };
      if (!botMsg.text) throw new Error('assistant_empty_response');
      await setDoc(doc(db, 'users', user.uid, 'assistantMessages', botMsg.id), {
        ...botMsg,
        createdAt: Date.now(),
      });
      setMessages(prev => (prev.some(m => m.id === botMsg.id) ? prev : [...prev, botMsg])); // the Firestore listener may have added it already
    } catch (error) {
      console.error('Assistant call failed:', error);
      const code = error instanceof Error ? error.message : 'assistant_request_failed';
      setChatError(code === 'assistant_not_configured'
        ? 'Le service IA n’est pas configuré. Ajoute GEMINI_API_KEY au serveur.'
        : code === 'rate_limit_exceeded'
        ? 'Limite de requêtes atteinte. Réessaie dans une minute.'
        : 'Le service IA est indisponible ou la conversation n’a pas pu être sauvegardée. Réessaie.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = async () => {
    if (!user || isResetting) return;
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    setConfirmReset(false);
    setIsResetting(true);
    setChatError(null);
    try {
      const snapshot = await getDocs(collection(db, 'users', user.uid, 'assistantMessages'));
      await Promise.all(snapshot.docs.map(item => deleteDoc(item.ref)));
      setMessages([initialGreeting]);
    } catch (error) {
      console.error('Assistant history reset failed:', error);
      setChatError('Impossible d’effacer la conversation. Réessaie.');
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <div className="mx-auto flex h-[calc(100dvh-12rem)] max-w-3xl flex-col animate-in fade-in md:h-[calc(100dvh-10rem)]">

      <div className="mb-3 flex shrink-0 items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className={ui.iconTile}>
            <AssistantRobotIcon className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-lg font-bold leading-tight text-[#17181C]">eStudy AI</h1>
            <p className="text-xs text-[#6B7280]">
              L’historique est sauvegardé dans ton compte. Évite de saisir des informations sensibles.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void handleReset()}
          disabled={isResetting || !historyLoaded || messages.length <= 1}
          className={`${confirmReset ? ui.btnDanger : ui.btnGhost} ${ui.sizeSm} shrink-0`}
          title="Réinitialiser la conversation"
        >
          {isResetting ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCcw className="h-4 w-4" />}
          <span className="hidden sm:inline">{confirmReset ? 'Confirmer l’effacement' : 'Nouvelle conversation'}</span>
          {confirmReset && <span className="sm:hidden">Confirmer</span>}
        </button>
      </div>
      {chatError && <p role="alert" className={`mb-3 shrink-0 ${ui.alertError}`}>{chatError}</p>}

      {/* Messages Scroll Area */}
      <div className="-mx-1 mb-3 flex-1 space-y-4 overflow-y-auto px-1" aria-live="polite">
        {!historyLoaded && (
          <p role="status" className="flex items-center justify-center gap-2 py-8 text-sm text-[#6B7280]">
            <Loader2 className="h-4 w-4 animate-spin text-[#0045F9]" />
            Chargement de la conversation…
          </p>
        )}
        {messages.map(msg => {
          const isBot = msg.sender === 'assistant';
          return (
            <div
              key={msg.id}
              className={`flex items-start gap-2.5 ${isBot ? 'justify-start' : 'justify-end'}`}
            >
              {isBot && (
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EBF0FF] text-[#0045F9]">
                  <AssistantRobotIcon className="w-4 h-4" />
                </div>
              )}

              <div className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed md:max-w-[78%] ${
                isBot
                  ? 'rounded-tl-md border border-gray-100 bg-white text-[#17181C] shadow-xs'
                  : 'rounded-tr-md bg-[#0045F9] text-white'
              }`}>
                {isBot
                  ? <ChatMarkdown text={msg.text} />
                  : <div className="whitespace-pre-wrap">{msg.text}</div>}

                {/* Sources if present */}
                {msg.sources && msg.sources.length > 0 && (
                  <div className="mt-3 border-t border-gray-100 pt-2.5 text-xs">
                    <div className="mb-1.5 flex items-center gap-1 font-semibold text-emerald-700">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>Sources officielles citées :</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {msg.sources.map((s, idx) => (
                        <a
                          key={idx}
                          href={s.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex max-w-full items-center gap-1 rounded-lg border border-gray-200 bg-white px-2 py-1 font-medium text-[#374151] transition-colors hover:border-[#0045F9]/40 hover:text-[#0045F9]"
                        >
                          <span className="max-w-[200px] truncate">{s.title}</span>
                          <ExternalLink className="h-3 w-3 shrink-0 text-gray-400" />
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                <div className={`text-[11px] mt-1 text-right ${isBot ? 'text-gray-400' : 'text-white/70'}`}>
                  {msg.timestamp}
                </div>
              </div>

              {!isBot && (
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gray-200 text-xs font-bold text-gray-700">
                  {(profile?.displayName || profile?.username || 'U').charAt(0).toUpperCase()}
                </div>
              )}
            </div>
          );
        })}

        {isLoading && (
          <div className="flex items-start gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EBF0FF] text-[#0045F9]">
              <AssistantRobotIcon className="w-4 h-4" />
            </div>
            <div role="status" className="flex items-center gap-2 rounded-2xl rounded-tl-md border border-gray-100 bg-white px-4 py-3 text-sm text-[#6B7280] shadow-xs">
              <Loader2 className="h-4 w-4 animate-spin text-[#0045F9]" />
              <span>{language === 'en' ? 'eStudy AI is looking into your situation…' : 'eStudy AI regarde ta situation…'}</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Suggested Quick Questions */}
      {messages.length <= 2 && (
        <div className="no-scrollbar -mx-1 mb-2 flex shrink-0 items-center gap-1.5 overflow-x-auto px-1 pb-1">
          {quickQuestions.map((q, idx) => (
            <button
              type="button"
              key={idx}
              disabled={isLoading || !historyLoaded}
              onClick={() => handleSend(q)}
              className={`${ui.chip} ${ui.chipIdle} hover:border-[#0045F9]/40 hover:text-[#0045F9]`}
            >
              {q}
            </button>
          ))}
        </div>
      )}

      {/* Input Form */}
      <form
        onSubmit={e => {
          e.preventDefault();
          handleSend();
        }}
        className="flex items-end gap-2 flex-shrink-0"
      >
        <div className="relative flex-1">
          <textarea
            rows={1}
            value={inputText}
            maxLength={4000}
            onChange={e => setInputText(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                void handleSend();
              }
            }}
            placeholder={language === 'en'
              ? 'Tell eStudy AI about your situation…'
              : 'Explique ta situation ou pose ta question…'}
            aria-label="Message pour eStudy AI"
            className={`${ui.input} block max-h-32 min-h-12 resize-none field-sizing-content rounded-2xl py-3 shadow-xs`}
          />
        </div>
        <button
          type="submit"
          disabled={!inputText.trim() || isLoading || !historyLoaded}
          aria-label="Envoyer"
          title="Envoyer"
          className={`${ui.btnPrimary} h-12 w-12 shrink-0 rounded-2xl px-0`}
        >
          {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        </button>
      </form>
    </div>
  );
};
