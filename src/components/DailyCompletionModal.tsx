import { useEffect } from 'react';
import { Bell, Moon, Sunrise, X } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import type { DailyMomentSlot } from '../hooks/useDailyReadings';

interface DailyCompletionModalProps {
  slot: DailyMomentSlot | null;
  onClose: () => void;
  onOpenReminderSettings: () => void;
}

export function DailyCompletionModal({
  slot,
  onClose,
  onOpenReminderSettings,
}: DailyCompletionModalProps) {
  const { t } = useLanguage();
  const isOpen = slot !== null;

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!slot) return null;

  const isMorning = slot === 'morning';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="daily-completion-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#34312D]/40 backdrop-blur-[2px] p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="relative w-full max-w-sm rounded-3xl bg-[#FFFCF6] border border-[#E5DED1] shadow-2xl px-6 py-7 sm:px-7 sm:py-8 text-center">
        <button
          type="button"
          onClick={onClose}
          aria-label={t.today.completionPopupCloseAria}
          className="absolute top-3.5 right-3.5 inline-flex items-center justify-center w-10 h-10 rounded-full text-[#827B72] hover:text-[#34312D] hover:bg-[#E5DED1]/40 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#777B61]"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>

        <div
          aria-hidden="true"
          className="inline-flex items-center justify-center gap-2.5 text-[#8B816C] mb-4"
        >
          <Sunrise className="w-4 h-4" strokeWidth={1.6} />
          {!isMorning && (
            <>
              <span className="w-4 h-px bg-[#D8CFC0]" />
              <Moon className="w-4 h-4" strokeWidth={1.6} />
            </>
          )}
        </div>

        <h2
          id="daily-completion-modal-title"
          className="font-serif text-[20px] sm:text-[22px] font-medium text-[#34312D] leading-snug break-keep"
        >
          {isMorning ? t.today.morningPopupTitle : t.today.completionPopupTitle}
        </h2>

        <div className="mt-4 pt-4 border-t border-[#E5DED1]/80 space-y-2">
          <h3 className="text-[14px] sm:text-[15px] font-medium text-[#34312D] break-keep">
            {isMorning
              ? t.today.morningPopupSubheading
              : t.today.completionPopupSubheading}
          </h3>
          <p className="text-[13px] sm:text-[13.5px] leading-[1.7] text-[#6B645C] whitespace-pre-line break-keep">
            {isMorning
              ? t.today.morningPopupBody
              : t.today.completionPopupBody}
          </p>
        </div>

        <div className="mt-6 space-y-3">
          {isMorning ? (
            <button
              type="button"
              onClick={onClose}
              className="w-full min-h-[46px] inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-[#777B61] hover:bg-[#646850] active:scale-[0.995] text-[#FFFCF6] text-[14.5px] font-medium transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#777B61] whitespace-nowrap cursor-pointer"
            >
              <span>{t.today.morningPopupButton}</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={onOpenReminderSettings}
                className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#777B61] hover:bg-[#646850] active:scale-[0.995] text-[#FFFCF6] text-[14.5px] font-medium transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#777B61] whitespace-nowrap cursor-pointer"
              >
                <Bell className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{t.today.completionPopupButton}</span>
              </button>

              <p className="text-xs text-[#827B72]">
                {t.today.completionPopupFooter}
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
