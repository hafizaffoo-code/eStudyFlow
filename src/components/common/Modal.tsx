import React, { useId } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useModalBehavior } from '../../hooks/useModalBehavior';
import { withI18n } from '../../context/LanguageContext';

interface ModalProps {
  onClose: () => void;
  title: string;
  description?: React.ReactNode;
  icon?: React.ReactNode;
  /** Sticky action row at the bottom of the dialog. */
  footer?: React.ReactNode;
  size?: 'md' | 'lg';
  children: React.ReactNode;
}

/**
 * Shared dialog: bottom sheet on mobile, centred card from sm up.
 * Closes with Escape, the close button or a click on the backdrop.
 *
 * Rendered in a portal on <body> so no page container (stacking context,
 * transform, overflow) can push it under the mobile bottom navigation.
 */
export const Modal: React.FC<ModalProps> = props => createPortal(<LocalizedModalSheet {...props} />, document.body);

const ModalSheet: React.FC<ModalProps> = ({ onClose, title, description, icon, footer, size = 'md', children }) => {
  const titleId = useId();
  const dialogProps = useModalBehavior<HTMLDivElement>(true, onClose);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#0B1020]/50 backdrop-blur-[2px] animate-in fade-in sm:items-center sm:p-4"
      onMouseDown={event => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        {...dialogProps}
        aria-labelledby={titleId}
        className={`relative flex max-h-[92dvh] w-full flex-col rounded-t-2xl bg-white shadow-2xl outline-none animate-in slide-in-from-bottom-6 sm:rounded-2xl sm:zoom-in-95 ${
          size === 'lg' ? 'sm:max-w-2xl' : 'sm:max-w-lg'
        }`}
      >
        <div className="flex items-start gap-3 border-b border-gray-100 px-5 py-4 sm:px-6">
          {icon && (
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EBF0FF] text-[#0045F9]">
              {icon}
            </div>
          )}
          <div className="min-w-0 flex-1 pt-0.5">
            <h2 id={titleId} className="text-base font-bold leading-tight text-[#17181C] sm:text-lg">{title}</h2>
            {description && <div className="mt-0.5 text-xs text-[#6B7280]">{description}</div>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            title="Fermer"
            className="-mr-1.5 -mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-gray-400 transition-colors hover:bg-gray-100 hover:text-[#17181C]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="ios-scroll min-h-0 flex-1 overflow-y-auto px-5 py-4 sm:px-6 sm:py-5">
          {children}
        </div>

        {footer && (
          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-gray-100 px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};

// Portal content sits outside the localized tree: localize the sheet explicitly.
const LocalizedModalSheet = withI18n(ModalSheet);
