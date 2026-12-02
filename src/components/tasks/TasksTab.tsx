import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  Plus,
  ChevronRight,
  ChevronLeft,
  MoreHorizontal,
  Calendar,
  Building,
  Home,
  GraduationCap,
  Globe2,
  Check,
  Loader2,
  RotateCcw,
  ListChecks,
} from 'lucide-react';
import { Modal } from '../common/Modal';
import { ui } from '../common/ui';
import confetti from 'canvas-confetti';
import { useAuth } from '../../context/AuthContext';
import { UserTask, TaskCategory, TaskStatus } from '../../types';

interface TasksTabProps {
  onOpenCalendar?: () => void;
  onOpenDocuments?: () => void;
}

export const TasksTab: React.FC<TasksTabProps> = ({ onOpenCalendar, onOpenDocuments }) => {
  const { tasks, toggleTaskStatus, updateTaskSteps, addTask, profile } = useAuth();
  
  // Detail view state: if non-null, shows Screen 3
  const [selectedTaskDetail, setSelectedTaskDetail] = useState<UserTask | null>(null);

  // Status Filter for Screen 2: 'todo' | 'in_progress' | 'completed'
  const [statusFilter, setStatusFilter] = useState<'todo' | 'in_progress' | 'completed'>('todo');

  // Add custom task modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<TaskCategory>('on_arrival');
  const [newDescription, setNewDescription] = useState('');
  const [newWhen, setNewWhen] = useState('');
  const [showMenu, setShowMenu] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [savingStep, setSavingStep] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close the "more" menu on outside click or Escape.
  useEffect(() => {
    if (!showMenu) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setShowMenu(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setShowMenu(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [showMenu]);

  const openTask = (task: UserTask) => {
    setSelectedTaskDetail(task);
    setShowMenu(false);
    window.scrollTo({ top: 0 });
  };

  // Calculate totals
  const completedTasksCount = tasks.filter(t => t.status === 'completed').length;
  const inProgressTasksCount = tasks.filter(t => t.status === 'in_progress').length;
  const todoTasksCount = tasks.filter(t => t.status === 'todo').length;
  const totalTasksCount = tasks.length;
  const remainingCount = totalTasksCount - completedTasksCount;

  // Filter tasks based on statusFilter
  const filteredTasks = tasks.filter(task => {
    if (statusFilter === 'todo') return task.status === 'todo';
    if (statusFilter === 'in_progress') return task.status === 'in_progress';
    if (statusFilter === 'completed') return task.status === 'completed';
    return true;
  });

  // Group into categories for Screen 2: "Installation", "Études", "Séjour & Titre"
  const installationTasks = filteredTasks.filter(t => t.category === 'before_arrival' || t.category === 'on_arrival');
  const studyTasks = filteredTasks.filter(t => t.category === 'during_studies');
  const permitTasks = filteredTasks.filter(t => t.category === 'end_of_studies');
  const otherTasks = filteredTasks.filter(t => !['before_arrival', 'on_arrival', 'during_studies', 'end_of_studies'].includes(t.category));

  const handleToggle = async (taskId: string, currentStatus: TaskStatus) => {
    if (currentStatus !== 'completed') {
      try {
        confetti({
          particleCount: 55,
          spread: 70,
          origin: { y: 0.8 }
        });
      } catch (e) {
        // canvas ignore
      }
    }
    setTogglingId(taskId);
    try {
      await toggleTaskStatus(taskId);
      setActionError(null);
    } catch (error) {
      console.error('Could not update task:', error);
      setActionError('Impossible de sauvegarder cette démarche.');
    } finally {
      setTogglingId(null);
    }
  };

  const handleToggleStep = async (task: UserTask, stepKey: string) => {
    const currentSteps = task.completedSteps || [];
    const completedSteps = currentSteps.includes(stepKey)
      ? currentSteps.filter(key => key !== stepKey)
      : [...currentSteps, stepKey];
    setSavingStep(stepKey);
    try {
      await updateTaskSteps(task.id, completedSteps);
      setActionError(null);
    } catch (error) {
      console.error('Could not update task steps:', error);
      setActionError('Impossible de sauvegarder la progression des étapes.');
    } finally {
      setSavingStep(null);
    }
  };

  const handleCreateCustomTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    setCreating(true);
    try {
      await addTask({
      title: newTitle.trim(),
      category: newCategory,
      shortDescription: newDescription.trim(),
      whyImportant: 'Démarche ajoutée par toi.',
      whenToDo: newWhen.trim(),
      requiredDocuments: [],
      officialLink: '',
      officialSource: '',
      status: 'todo',
      });
      setActionError(null);
    } catch (error) {
      console.error('Could not add task:', error);
      setActionError('Impossible d’ajouter cette démarche.');
      return;
    } finally {
      setCreating(false);
    }

    setNewTitle('');
    setNewDescription('');
    setNewWhen('');
    setShowAddModal(false);
  };

  // Helper for task icon and box color
  const getTaskIcon = (task: UserTask) => {
    const t = task.title.toLowerCase();
    if (t.includes('vls-ts') || t.includes('visa') || t.includes('titre') || t.includes('renouvellement')) {
      return {
        icon: <FileText className="w-5 h-5" />,
        bg: 'bg-[#EBF0FF] text-[#0045F9]'
      };
    }
    if (t.includes('banque') || t.includes('compte')) {
      return {
        icon: <Building className="w-5 h-5" />,
        bg: 'bg-[#EBF0FF] text-[#0045F9]'
      };
    }
    if (t.includes('logement') || t.includes('assurance')) {
      return {
        icon: <Home className="w-5 h-5" />,
        bg: 'bg-[#EBF0FF] text-[#0045F9]'
      };
    }
    if (t.includes('université') || t.includes('inscription') || t.includes('cours')) {
      return {
        icon: <GraduationCap className="w-5 h-5" />,
        bg: 'bg-[#EBF0FF] text-[#0045F9]'
      };
    }
    return {
      icon: <FileText className="w-5 h-5" />,
      bg: 'bg-[#EBF0FF] text-[#0045F9]'
    };
  };

  // Default steps for the task detail view
  const getTaskSteps = (task: UserTask) => {
    const t = task.title.toLowerCase();
    if (t.includes('vls-ts') || t.includes('validation')) {
      return [
        { key: 'step-1', label: 'Créer ton compte en ligne sur l’ANEF' },
        { key: 'step-2', label: 'Saisir ta date d’arrivée en France' },
        { key: 'step-3', label: 'Payer la taxe de séjour (timbre fiscal)' },
        { key: 'step-4', label: 'Télécharger la confirmation de validation' }
      ];
    }
    if (t.includes('banque')) {
      return [
        { key: 'step-1', label: 'Choisir une banque partenaire ou en ligne' },
        { key: 'step-2', label: 'Transmettre ton passeport et attestation de scolarité' },
        { key: 'step-3', label: 'Signer la convention d’ouverture' },
        { key: 'step-4', label: 'Récupérer ton RIB pour la CAF et le salaire' }
      ];
    }
    if (t.includes('logement') || t.includes('assurance')) {
      return [
        { key: 'step-1', label: 'Vérifier les garanties de responsabilité civile' },
        { key: 'step-2', label: 'Souscrire en ligne auprès d’un assureur' },
        { key: 'step-3', label: 'Transmettre l’attestation au propriétaire ou CROUS' }
      ];
    }
    if (t.includes('université') || t.includes('inscription')) {
      return [
        { key: 'step-1', label: 'Régler la CVEC sur messervices.etudiant.gouv.fr' },
        { key: 'step-2', label: 'Finaliser l’inscription administrative en ligne' },
        { key: 'step-3', label: 'Récupérer le certificat de scolarité et la carte étudiante' }
      ];
    }
    return [
      { key: 'step-1', label: 'Rassembler les pièces justificatives' },
      { key: 'step-2', label: 'Déposer la demande sur la plateforme officielle' },
      { key: 'step-3', label: 'Suivre l’état d’avancement jusqu’à confirmation' }
    ];
  };

  const statusBadge = (status: TaskStatus) =>
    status === 'completed'
      ? { label: 'Terminée', className: 'bg-emerald-50 text-emerald-700' }
      : status === 'in_progress'
      ? { label: 'En cours', className: 'bg-[#EBF0FF] text-[#0045F9]' }
      : { label: 'À faire', className: 'bg-amber-50 text-amber-700' };

  // =========================================================================
  // SCREEN 3: DÉTAIL DÉMARCHE (e.g. "Valider mon VLS-TS")
  // =========================================================================
  if (selectedTaskDetail) {
    const currentTask = tasks.find(t => t.id === selectedTaskDetail.id) || selectedTaskDetail;
    const isCompleted = currentTask.status === 'completed';
    const steps = getTaskSteps(currentTask);
    const doneSteps = steps.filter(st => currentTask.completedSteps?.includes(st.key) || isCompleted).length;
    const badge = statusBadge(currentTask.status);
    const isToggling = togglingId === currentTask.id;
    const requiredDocs = currentTask.requiredDocuments && currentTask.requiredDocuments.length > 0
      ? currentTask.requiredDocuments
      : ['Passeport en cours de validité', 'Visa VLS-TS', 'Justificatif de domicile en France'];

    return (
      <div className="mx-auto max-w-2xl space-y-4 animate-in fade-in">
        {/* Top Back Navigation Bar */}
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => setSelectedTaskDetail(null)}
            className={`${ui.btnGhost} ${ui.sizeSm} -ml-2`}
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Mes démarches</span>
          </button>

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setShowMenu(open => !open)}
              aria-label="Plus d’actions"
              aria-haspopup="menu"
              aria-expanded={showMenu}
              className={ui.iconBtn}
            >
              <MoreHorizontal className="w-5 h-5" />
            </button>
            {showMenu && (
              <div role="menu" className="absolute right-0 z-30 mt-1 w-56 rounded-xl border border-gray-100 bg-white p-1 shadow-lg animate-in fade-in slide-in-from-top-2">
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    void handleToggle(currentTask.id, currentTask.status);
                    setShowMenu(false);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium text-[#17181C] hover:bg-gray-50"
                >
                  {isCompleted ? <RotateCcw className="h-4 w-4 text-[#6B7280]" /> : <CheckCircle2 className="h-4 w-4 text-[#6B7280]" />}
                  {isCompleted ? 'Marquer comme à faire' : 'Marquer comme terminée'}
                </button>
                {currentTask.officialLink && (
                  <a
                    role="menuitem"
                    href={currentTask.officialLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setShowMenu(false)}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium text-[#17181C] hover:bg-gray-50"
                  >
                    <ExternalLink className="h-4 w-4 text-[#6B7280]" />
                    Consulter la source officielle
                  </a>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Title */}
        <div>
          <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${badge.className}`}>
            <Clock className="h-3 w-3" />
            {badge.label}
          </span>
          <h1 className="mt-2 break-words text-2xl font-extrabold tracking-tight text-[#17181C] sm:text-3xl">
            {currentTask.title}
          </h1>
        </div>
        {actionError && <p role="alert" className={ui.alertError}>{actionError}</p>}

        {currentTask.shortDescription && (
          <section className={`${ui.card} p-5`}>
            <h2 className="mb-2 text-sm font-bold text-[#17181C]">En bref</h2>
            <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-[#4B5563]">
              {currentTask.shortDescription}
            </p>
          </section>
        )}

        {(currentTask.whenToDo || currentTask.dueDate) && (
          <section className={`${ui.card} p-5`}>
            <h2 className="mb-2 text-sm font-bold text-[#17181C]">Quand faire cette démarche</h2>
            {currentTask.whenToDo && (
              <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-[#4B5563]">
                {currentTask.whenToDo}
              </p>
            )}
            {currentTask.dueDate && (
              <p className="mt-2 flex items-center gap-1.5 text-sm font-semibold text-[#17181C]">
                <Calendar className="h-4 w-4 text-[#0045F9]" />
                Échéance : {currentTask.dueDate}
              </p>
            )}
          </section>
        )}

        {/* Card: Pourquoi pour toi */}
        <section className={`${ui.card} p-5`}>
          <div className="mb-2 flex items-center gap-2">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EBF0FF] text-[#0045F9]">
              <Globe2 className="h-4 w-4" />
            </div>
            <h2 className="text-sm font-bold text-[#17181C]">Pourquoi pour toi</h2>
          </div>
          <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-[#4B5563]">
            {currentTask.whyImportant || `Tu as un profil ${profile?.nationality || 'étudiant'} avec un visa ${profile?.visaType || 'étudiant'} : cette formalité est requise après ton arrivée en France.`}
          </p>
          {currentTask.officialSource && (
            <p className="mt-2 break-words text-xs font-medium text-[#6B7280]">
              Source : {currentTask.officialSource}
            </p>
          )}
        </section>

        {/* Section: Étapes à suivre */}
        <section>
          <div className="mb-2 flex items-baseline justify-between px-1">
            <h2 className="text-sm font-bold text-[#17181C]">Étapes à suivre</h2>
            <span className="text-xs tabular-nums text-[#6B7280]">{doneSteps}/{steps.length}</span>
          </div>
          <div className={`${ui.card} divide-y divide-gray-100 overflow-hidden`}>
            {steps.map((st) => {
              const isChecked = currentTask.completedSteps?.includes(st.key) || isCompleted;
              const isSaving = savingStep === st.key;
              return (
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={isChecked}
                  key={st.key}
                  disabled={isCompleted || isSaving}
                  onClick={() => void handleToggleStep(currentTask, st.key)}
                  className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-[#F8F9FB] disabled:opacity-100"
                >
                  <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                    isChecked ? 'border-[#0045F9] bg-[#0045F9] text-white' : 'border-gray-300 bg-white'
                  }`}>
                    {isSaving ? <Loader2 className="h-3 w-3 animate-spin text-[#0045F9]" /> : isChecked && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                  </span>
                  <span className={`min-w-0 flex-1 whitespace-normal break-words text-sm ${
                    isChecked ? 'text-gray-400 line-through' : 'font-medium text-[#17181C]'
                  }`}>
                    {st.label}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Section: Documents nécessaires */}
        <section>
          <h2 className="mb-2 px-1 text-sm font-bold text-[#17181C]">Documents nécessaires</h2>
          <div className={`${ui.card} divide-y divide-gray-100 overflow-hidden`}>
            {requiredDocs.map((doc, idx) => (
              <button
                type="button"
                key={idx}
                onClick={onOpenDocuments}
                className="group flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-[#F8F9FB]"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EBF0FF] text-[#0045F9]">
                  <FileText className="h-4 w-4" />
                </span>
                <span className="min-w-0 flex-1 whitespace-normal break-words text-sm font-medium text-[#17181C]">
                  {doc}
                </span>
                <ChevronRight className="h-4 w-4 shrink-0 text-gray-400 transition-transform group-hover:translate-x-0.5" />
              </button>
            ))}
          </div>
        </section>

        {/* Bottom Action Buttons */}
        <div className="flex flex-col gap-2 pt-2 sm:flex-row-reverse">
          <button
            type="button"
            disabled={isToggling}
            onClick={() => void handleToggle(currentTask.id, currentTask.status)}
            className={`${isCompleted ? ui.btnSecondary : ui.btnPrimary} ${ui.sizeLg} w-full sm:flex-1`}
          >
            {isToggling ? <Loader2 className="h-4 w-4 animate-spin" /> : isCompleted ? <RotateCcw className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
            <span>{isCompleted ? 'Marquer comme à faire' : 'Marquer comme terminée'}</span>
          </button>

          {currentTask.officialLink && (
            <a
              href={currentTask.officialLink}
              target="_blank"
              rel="noopener noreferrer"
              className={`${ui.btnSoft} ${ui.sizeLg} w-full sm:flex-1`}
            >
              <span>Consulter la source officielle</span>
              <ExternalLink className="h-4 w-4" />
            </a>
          )}
        </div>
      </div>
    );
  }

  // =========================================================================
  // SCREEN 2: MES DÉMARCHES (LIST VIEW)
  // =========================================================================
  const circleCircumference = 2 * Math.PI * 30; // r = 30
  const progressRatio = totalTasksCount > 0 ? completedTasksCount / totalTasksCount : 0;
  const circleOffset = circleCircumference - (circleCircumference * progressRatio);

  const renderTaskCard = (task: UserTask) => {
    const isCompleted = task.status === 'completed';
    const { icon, bg } = getTaskIcon(task);
    const badge = statusBadge(task.status);

    return (
      <button
        type="button"
        key={task.id}
        onClick={() => openTask(task)}
        className="group flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-[#F8F9FB]"
      >
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${isCompleted ? 'bg-gray-100 text-gray-400' : bg}`}>
          {isCompleted ? <Check className="h-5 w-5" /> : icon}
        </span>
        <span className="min-w-0 flex-1">
          <span className={`block truncate text-sm font-semibold ${
            isCompleted ? 'text-[#6B7280] line-through' : 'text-[#17181C]'
          }`}>
            {task.title}
          </span>
          {task.isUrgent && !isCompleted ? (
            <span className="mt-0.5 block text-xs font-semibold text-[#E5484D]">
              À traiter en priorité
            </span>
          ) : task.whenToDo ? (
            <span className="mt-0.5 block truncate text-xs text-[#6B7280]">
              {task.whenToDo}
            </span>
          ) : null}
        </span>

        <span className="flex shrink-0 items-center gap-1.5">
          <span className={`hidden rounded-full px-2 py-0.5 text-[11px] font-semibold xs:inline ${badge.className}`}>
            {badge.label}
          </span>
          <ChevronRight className="h-4 w-4 text-gray-400 transition-transform group-hover:translate-x-0.5" />
        </span>
      </button>
    );
  };

  const sections = [
    { title: 'Installation', items: installationTasks },
    { title: 'Études', items: studyTasks },
    { title: 'Séjour & Titre', items: permitTasks },
    { title: 'Autres démarches', items: otherTasks },
  ].filter(section => section.items.length > 0);

  const filterTabs = [
    { key: 'todo' as const, label: 'À faire', count: todoTasksCount },
    { key: 'in_progress' as const, label: 'En cours', count: inProgressTasksCount },
    { key: 'completed' as const, label: 'Terminées', count: completedTasksCount },
  ];

  return (
    <div className="mx-auto max-w-2xl space-y-4 animate-in fade-in">
      {/* Title */}
      <div className="flex items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#17181C] sm:text-3xl">
            Mes démarches
          </h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            Avance étape par étape.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className={`${ui.btnPrimary} ${ui.sizeSm} shrink-0`}
        >
          <Plus className="h-4 w-4" />
          <span>Ajouter</span>
        </button>
      </div>

      {actionError && <p role="alert" className={ui.alertError}>{actionError}</p>}

      {/* Progress Card */}
      <section className={`${ui.card} p-5`}>
        <div className="flex items-center gap-5">
          <div
            className="relative flex h-20 w-20 shrink-0 items-center justify-center"
            role="img"
            aria-label={`${completedTasksCount} sur ${totalTasksCount}`}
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
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-base font-extrabold leading-none tabular-nums text-[#17181C]">
                {completedTasksCount}/{totalTasksCount}
              </span>
            </div>
          </div>

          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold leading-snug text-[#17181C] sm:text-base">
              {totalTasksCount === 0
                ? 'Aucune démarche personnalisée pour le moment.'
                : remainingCount > 0
                ? `Encore ${remainingCount} démarches à terminer.`
                : 'Toutes les démarches sont terminées.'}
            </p>
            <p className="mt-1 text-xs text-[#6B7280]">
              {totalTasksCount === 0 ? 'Complète ton profil ou ajoute une démarche.' : 'La progression reflète tes démarches enregistrées.'}
            </p>
          </div>
        </div>
      </section>

      {/* Filter Tabs */}
      <div role="tablist" aria-label="Filtrer par statut" className="grid grid-cols-3 gap-1 rounded-xl bg-[#EEF0F3] p-1">
        {filterTabs.map(tab => {
          const isActive = statusFilter === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setStatusFilter(tab.key)}
              className={`flex h-9 items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition-colors sm:text-sm ${
                isActive ? 'bg-white text-[#17181C] shadow-xs' : 'text-[#6B7280] hover:text-[#17181C]'
              }`}
            >
              <span>{tab.label}</span>
              <span className={`tabular-nums text-[11px] ${isActive ? 'text-[#0045F9]' : 'text-gray-400'}`}>{tab.count}</span>
            </button>
          );
        })}
      </div>

      {/* Categorized Tasks Sections */}
      <div className="space-y-5">
        {sections.map(section => (
          <section key={section.title}>
            <h2 className="mb-2 px-1 text-xs font-semibold uppercase tracking-wide text-[#6B7280]">
              {section.title}
            </h2>
            <div className={`${ui.card} divide-y divide-gray-100 overflow-hidden`}>
              {section.items.map(renderTaskCard)}
            </div>
          </section>
        ))}

        {filteredTasks.length === 0 && (
          <div className={ui.emptyState}>
            <ListChecks className="mx-auto mb-2 h-8 w-8 text-gray-300" />
            <h3 className="text-sm font-semibold text-[#17181C]">Aucune démarche ici</h3>
            <p className="mt-1 text-xs text-[#6B7280]">
              {tasks.length === 0 ? 'Complète ton profil pour générer ton parcours.' : 'Aucune démarche ne correspond à ce filtre actuellement.'}
            </p>
            {tasks.length > 0 && (
              <button type="button" onClick={() => setShowAddModal(true)} className={`${ui.link} mt-3 text-sm`}>
                <Plus className="h-4 w-4" />
                Ajouter une démarche
              </button>
            )}
          </div>
        )}
      </div>

      {/* Bottom Quick Action Shortcuts */}
      <div className="grid grid-cols-2 gap-2.5 pt-1">
        <button type="button" onClick={onOpenCalendar} className={`${ui.btnSecondary} ${ui.sizeLg}`}>
          <Calendar className="h-4 w-4 text-[#0045F9]" />
          <span>Calendrier</span>
        </button>
        <button type="button" onClick={onOpenDocuments} className={`${ui.btnSecondary} ${ui.sizeLg}`}>
          <FileText className="h-4 w-4 text-[#0045F9]" />
          <span>Documents</span>
        </button>
      </div>

      {/* Modal: Add custom task */}
      {showAddModal && (
        <Modal
          onClose={() => setShowAddModal(false)}
          icon={<Plus className="h-5 w-5" />}
          title="Nouvelle démarche"
          footer={
            <>
              <button type="button" onClick={() => setShowAddModal(false)} className={`${ui.btnGhost} ${ui.sizeMd}`}>
                Annuler
              </button>
              <button type="submit" form="new-task-form" disabled={creating || !newTitle.trim()} className={`${ui.btnPrimary} ${ui.sizeMd}`}>
                {creating && <Loader2 className="h-4 w-4 animate-spin" />}
                Ajouter
              </button>
            </>
          }
        >
          <form id="new-task-form" onSubmit={handleCreateCustomTask} className="space-y-4">
            <div>
              <label htmlFor="new-task-title" className={ui.label}>Titre</label>
              <input
                id="new-task-title"
                type="text"
                required
                autoFocus
                maxLength={120}
                value={newTitle}
                onChange={e => setNewTitle(e.target.value)}
                placeholder="Ex: Demander mon attestation CAF"
                className={`${ui.input} mt-1.5`}
              />
            </div>

            <div>
              <label htmlFor="new-task-category" className={ui.label}>Catégorie</label>
              <select
                id="new-task-category"
                value={newCategory}
                onChange={e => setNewCategory(e.target.value as TaskCategory)}
                className={`${ui.input} mt-1.5`}
              >
                <option value="on_arrival">Installation / À l'arrivée</option>
                <option value="during_studies">Études</option>
                <option value="end_of_studies">Séjour & Titre</option>
              </select>
            </div>

            <div>
              <label htmlFor="new-task-when" className={ui.label}>Délai / Échéance</label>
              <input
                id="new-task-when"
                type="text"
                value={newWhen}
                onChange={e => setNewWhen(e.target.value)}
                placeholder="Ex: avant le 30 novembre"
                className={`${ui.input} mt-1.5`}
              />
            </div>

            <div>
              <label htmlFor="new-task-description" className={ui.label}>Note (facultative)</label>
              <textarea
                id="new-task-description"
                rows={3}
                maxLength={500}
                value={newDescription}
                onChange={e => setNewDescription(e.target.value)}
                className={`${ui.input} mt-1.5 resize-none`}
              />
            </div>
          </form>
        </Modal>
      )}

    </div>
  );
};
