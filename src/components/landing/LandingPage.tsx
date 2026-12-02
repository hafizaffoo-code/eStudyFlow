import React from 'react';
import { ArrowRight, Briefcase, CalendarDays, HeartPulse, House, ShieldCheck } from 'lucide-react';
import { AppLogo } from '../common/AppLogo';
import { AssistantRobotIcon } from '../common/AssistantRobotIcon';
import { LanguageSwitch } from '../common/LanguageSwitch';
import { ui } from '../common/ui';

interface LandingPageProps {
  onLogin: () => void;
  onRegister: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onLogin, onRegister }) => {
  const scrollToTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });
  return (
    <div className="min-h-screen bg-[#F8F9FB] text-[#17181C]">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-gray-200/70 bg-white/90 pt-safe backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <button
            type="button"
            onClick={scrollToTop}
            aria-label="eStudyFlow, retour en haut de la page"
            className="-ml-1 flex items-center gap-2 rounded-xl p-1 transition-opacity hover:opacity-80"
          >
            <AppLogo size="sm" />
            <span className="text-lg font-bold text-[#17181C]">eStudyFlow</span>
          </button>
          <div className="flex items-center gap-2 sm:gap-3">
            <LanguageSwitch />
            <button type="button" onClick={onLogin} className={`${ui.btnPrimary} ${ui.sizeSm}`}>
              Se connecter
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-12 sm:py-20 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto text-center">
          <h1 className="text-[clamp(1.25rem,7vw,3rem)] sm:text-4xl md:text-5xl font-extrabold text-[#17181C] mb-4 sm:mb-6 leading-tight">
            <span className="block whitespace-nowrap">Ton parcours étudiant</span>
            <span className="block whitespace-nowrap">en France, <span className="text-[#0045F9]">simplifié</span></span>
          </h1>
          
          <p className="text-base sm:text-lg text-[#4B5563] max-w-2xl mx-auto mb-8 sm:mb-10">
            Les bonnes démarches, au bon moment, selon ta situation.
          </p>
          
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4">
            <button
              type="button"
              onClick={onRegister}
              className={`${ui.btnPrimary} ${ui.sizeLg} group w-full sm:w-auto sm:px-8`}
            >
              Créer mon compte
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
            </button>
            <button
              type="button"
              onClick={onLogin}
              className={`${ui.btnSecondary} ${ui.sizeLg} w-full sm:w-auto sm:px-8`}
            >
              Se connecter
            </button>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-12 sm:py-16 px-4 sm:px-6 bg-white border-y border-gray-100">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-bold text-center text-[#17181C] mb-10 sm:mb-12">
            Tout ce dont tu as besoin
          </h2>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            <FeatureCard
              icon={<ShieldCheck className="w-5 h-5" />}
              title="Titre de séjour & Visa"
              description="Échéances de renouvellement ANEF et suivi des démarches administratives dans ton espace"
            />
            <FeatureCard
              icon={<House className="w-5 h-5" />}
              title="CAF & Logement"
              description="Guide pour ton APL et toutes les démarches liées à ton logement"
            />
            <FeatureCard
              icon={<HeartPulse className="w-5 h-5" />}
              title="Sécurité Sociale"
              description="Affiliation Ameli 100% gratuite et suivi de ta Carte Vitale"
            />
            <FeatureCard
              icon={<Briefcase className="w-5 h-5" />}
              title="Travail étudiant"
              description="Suivi des 964h/an, contrats compatibles et autorisation de travail"
            />
            <FeatureCard
              icon={<CalendarDays className="w-5 h-5" />}
              title="Calendrier personnalisé"
              description="Toutes tes échéances administratives en un seul endroit"
            />
            <FeatureCard
              icon={<AssistantRobotIcon className="w-5 h-5" />}
              title="Assistant IA"
              description="eStudy AI répond à tes questions sur les démarches en France"
            />
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-12 sm:py-16 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-bold text-center text-[#17181C] mb-10 sm:mb-12">
            Comment ça marche ?
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <StepCard
              number="1"
              title="Crée ton compte"
              description="Crée un compte avec un nom d’utilisateur, une adresse e-mail et un mot de passe"
            />
            <StepCard
              number="2"
              title="Renseigne ta situation"
              description="Saisis tes informations réelles pour obtenir un parcours adapté"
            />
            <StepCard
              number="3"
              title="Suis tes démarches"
              description="Retrouve tes échéances et complète tes tâches"
            />
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-12 sm:py-20 px-4 sm:px-6 bg-[#0045F9] text-white">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-2xl sm:text-3xl font-bold mb-4">
            Prêt à simplifier ta vie étudiante en France ?
          </h2>
          <p className="text-white/80 mb-8 text-base sm:text-lg">
            Crée ton compte et garde tes informations dans ton espace personnel
          </p>
          <button
            type="button"
            onClick={onRegister}
            className="group inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-white px-8 text-sm font-semibold text-[#0045F9] transition-colors hover:bg-[#EBF0FF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            Commencer gratuitement
            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
          </button>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 px-4 sm:px-6 border-t border-gray-200 bg-white">
        <div className="max-w-6xl mx-auto flex flex-col items-center justify-center gap-4 text-center">
          <div className="flex flex-col items-center gap-2">
            <AppLogo size="xs" />
            <span className="text-sm font-semibold text-[#17181C]">eStudyFlow</span>
          </div>
          <div className="text-xs text-[#6B7280]">
            © 2026 eStudyFlow. Tous droits réservés.
          </div>
        </div>
      </footer>
    </div>
  );
};

interface FeatureCardProps {
  icon: React.ReactNode;
  title: string;
  description: string;
}

const FeatureCard: React.FC<FeatureCardProps> = ({ icon, title, description }) => {
  return (
    <div className="p-6 rounded-2xl bg-[#F8F9FB] border border-gray-100">
      <div className="w-11 h-11 rounded-xl bg-[#EBF0FF] text-[#0045F9] flex items-center justify-center mb-4">
        {icon}
      </div>
      <h3 className="text-base font-bold text-[#17181C] mb-1.5">{title}</h3>
      <p className="text-sm leading-relaxed text-[#6B7280]">{description}</p>
    </div>
  );
};

interface StepCardProps {
  number: string;
  title: string;
  description: string;
}

const StepCard: React.FC<StepCardProps> = ({ number, title, description }) => {
  return (
    <div className="text-center">
      <div className="w-12 h-12 rounded-full bg-[#EBF0FF] text-[#0045F9] flex items-center justify-center text-lg font-bold mx-auto mb-4">
        {number}
      </div>
      <h3 className="text-lg font-bold text-[#17181C] mb-2">{title}</h3>
      <p className="text-sm text-[#6B7280]">{description}</p>
    </div>
  );
};
