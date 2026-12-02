import React from 'react';
import { useLanguage } from '../../context/LanguageContext';

/** FR / EN segmented control, used on the landing page and in the app header. */
export const LanguageSwitch: React.FC<{ className?: string }> = ({ className = '' }) => {
  const { language, setLanguage } = useLanguage();
  return (
    <div role="group" aria-label="Langue / Language" className={`inline-flex rounded-lg bg-[#F3F4F6] p-0.5 ${className}`}>
      {(['fr', 'en'] as const).map(option => (
        <button
          key={option}
          type="button"
          lang={option}
          aria-label={option === 'fr' ? 'Français' : 'English'}
          aria-pressed={language === option}
          onClick={() => void setLanguage(option)}
          className={`h-7 min-w-8 rounded-md px-2 text-[11px] font-bold transition-colors ${
            language === option ? 'bg-white text-[#0045F9] shadow-xs' : 'text-[#6B7280] hover:text-[#17181C]'
          }`}
        >
          {option.toUpperCase()}
        </button>
      ))}
    </div>
  );
};
