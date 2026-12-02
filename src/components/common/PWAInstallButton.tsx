import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, Smartphone } from 'lucide-react';
import { Modal } from './Modal';
import { withI18n } from '../../context/LanguageContext';

// Rendered through a portal, outside the localized tree: localize it explicitly.
const LocalizedModal = withI18n(Modal);
import { ui } from './ui';
import { usePWAInstall } from '../../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  // If already installed in standalone mode, hide
  if (isInstalled) {
    return null;
  }

  // Chromium / Android / Desktop flow
  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        aria-label="Installer l'application"
        className={`${ui.btnSoft} h-9 w-9 px-0 text-xs sm:w-auto sm:px-3`}
        title="Installer l'application sur ton smartphone ou ordinateur"
      >
        <Download className="h-4 w-4" />
        <span className="hidden sm:inline">Installer l'app</span>
      </button>
    );
  }

  // iOS Safari flow
  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          aria-label="Installer sur iPhone / iPad"
          className={`${ui.btnSoft} h-9 w-9 px-0 text-xs sm:w-auto sm:px-3`}
          title="Installer sur iPhone / iPad"
        >
          <Smartphone className="h-4 w-4" />
          <span className="hidden sm:inline">Installer</span>
        </button>

        {showIOSGuide && createPortal(
          <LocalizedModal
            onClose={() => setShowIOSGuide(false)}
            icon={<Smartphone className="w-5 h-5" />}
            title="Installer sur iPhone"
            footer={
              <button type="button" onClick={() => setShowIOSGuide(false)} className={`${ui.btnPrimary} ${ui.sizeMd} w-full sm:w-auto`}>
                Compris !
              </button>
            }
          >
              <div className="space-y-3 text-sm text-[#6B7280]">
                <div className="flex items-start gap-3 p-3 bg-[#F8F9FB] rounded-xl">
                  <span className="shrink-0 w-6 h-6 rounded-full bg-[#EBF0FF] text-[#0045F9] flex items-center justify-center text-xs font-bold">1</span>
                  <p>Dans Safari, appuie sur le bouton de partage <strong className="text-[#17181C]">Partager</strong> (icône carré avec flèche vers le haut).</p>
                </div>
                <div className="flex items-start gap-3 p-3 bg-[#F8F9FB] rounded-xl">
                  <span className="shrink-0 w-6 h-6 rounded-full bg-[#EBF0FF] text-[#0045F9] flex items-center justify-center text-xs font-bold">2</span>
                  <p>Fais défiler la liste vers le bas et choisis <strong className="text-[#17181C]">« Sur l’écran d’accueil »</strong>.</p>
                </div>
                <div className="flex items-start gap-3 p-3 bg-[#F8F9FB] rounded-xl">
                  <span className="shrink-0 w-6 h-6 rounded-full bg-[#EBF0FF] text-[#0045F9] flex items-center justify-center text-xs font-bold">3</span>
                  <p>Valide en haut à droite avec <strong className="text-[#17181C]">Ajouter</strong>.</p>
                </div>
              </div>

          </LocalizedModal>,
          document.body,
        )}
      </>
    );
  }

  return null;
};
