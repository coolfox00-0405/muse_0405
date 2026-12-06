import { FormEvent, useState, useEffect, useRef, useMemo } from 'react';
import {
  Shuffle,
  Check,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  BookOpen,
  Home,
  Sparkles,
  Sunrise,
  Moon,
} from 'lucide-react';
import {
  DeckMode,
  ReflectionRecord,
  SelectedAttemptItem,
  SpreadCardSnapshot,
  TarotCard,
} from '../types/reflection';
import type { ReadingSyncPayload } from '../hooks/useReflections';
import {
  generatePersonalizedAttempts,
  resolveLocalizedAttemptItem,
} from '../utils/attemptGenerator';
import { getCardById } from '../data/cards';
import { TarotCardFlip } from './TarotCardFlip';
import { TarotCardArtwork } from './TarotCardArtwork';
import { CardShuffleSpread, DrawPhase } from './CardShuffleSpread';
import type { ReadingDrawCount } from '../App';
import { useLanguage } from '../i18n/LanguageContext';
import { getLocalizedCard } from '../i18n/cardHelpers';
import { generateOverallSynthesis } from '../utils/readingSynthesis';
import type { DailyMomentSlot, DailyReadingEntry } from '../hooks/useDailyReadings';

const ONBOARDING_KEY = 'lucida_onboarding_dismissed';

interface TodayViewProps {
  phase: DrawPhase;
  readingSessionId: string;
  records: ReflectionRecord[];
  deckMode: DeckMode;
  onChangeDeckMode: (mode: DeckMode) => void;
  drawCount: ReadingDrawCount;
  onChangeDrawCount: (count: ReadingDrawCount) => void;
  allowReversed: boolean;
  onChangeAllowReversed: (allow: boolean) => void;
  spreadCards: TarotCard[];
  selectedCards: TarotCard[];
  selectedOrientations: ('upright' | 'reversed')[];
  onStartShuffle: () => void;
  onSelectCard: (card: TarotCard) => void;
  onSyncAttempts: (
    payload: ReadingSyncPayload
  ) => { ok: boolean; recordId?: string; error?: string };
  onSaveReflection: (
    card: TarotCard,
    note: string,
    selectedAction?: string,
    orientation?: 'upright' | 'reversed',
    spreadCards?: SpreadCardSnapshot[],
    options?: {
      readingSessionId?: string;
      overallMessage?: string;
      selectedActions?: SelectedAttemptItem[];
      actionMemo?: string;
    }
  ) => { ok: boolean; error?: string; record?: ReflectionRecord };
  onStartNewReading: () => void;
  onGoHome: () => void;
  dailyEntries: DailyReadingEntry[];
  remainingReadingsCount: number;
  nextMoment: DailyMomentSlot | null;
  onRevisitDailyReading: (entry: DailyReadingEntry) => void;
  savedRecordCount?: number;
  onGoToJournal: (targetRecordId?: string) => void;
}

export function TodayView({
  phase,
  readingSessionId,
  records,
  deckMode,
  onChangeDeckMode,
  drawCount,
  onChangeDrawCount,
  allowReversed,
  onChangeAllowReversed,
  spreadCards,
  selectedCards,
  selectedOrientations,
  onStartShuffle,
  onSelectCard,
  onSyncAttempts,
  onSaveReflection,
  onStartNewReading,
  onGoHome,
  dailyEntries,
  remainingReadingsCount,
  nextMoment,
  onRevisitDailyReading,
  savedRecordCount = 0,
  onGoToJournal,
}: TodayViewProps) {
  const { language, t } = useLanguage();

  const [onboardingDismissed, setOnboardingDismissed] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(ONBOARDING_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [onboardingOpen, setOnboardingOpen] = useState(false);

  const [selectedAttempts, setSelectedAttempts] = useState<SelectedAttemptItem[]>(
    () => {
      const existing = records.find(
        (r) => r.readingSessionId === readingSessionId
      );
      return existing?.selectedActions ?? [];
    }
  );
  const [hasSyncedAttemptNotice, setHasSyncedAttemptNotice] = useState(false);
  const lastSyncedRecordIdRef = useRef<string | undefined>(
    records.find((r) => r.readingSessionId === readingSessionId)?.id
  );

  const [noteDraft, setNoteDraft] = useState('');
  const [noteFeedback, setNoteFeedback] = useState<{
    type: 'success' | 'error';
    code?: 'empty' | 'saved' | 'error';
    text?: string;
  } | null>(null);

  const [cardFlipped, setCardFlipped] = useState(false);
  const [activeRevealIndex, setActiveRevealIndex] = useState(0);

  const activeCard =
    selectedCards[activeRevealIndex] ?? selectedCards[0] ?? null;
  const activeOrientation: 'upright' | 'reversed' =
    selectedOrientations[activeRevealIndex] ?? selectedOrientations[0] ?? 'upright';

  const currentSessionRecord = useMemo(
    () => records.find((r) => r.readingSessionId === readingSessionId) ?? null,
    [records, readingSessionId]
  );

  // Restore attempt checkboxes only when switching to a different readingSessionId
  useEffect(() => {
    const existing = records.find(
      (r) => r.readingSessionId === readingSessionId
    );
    const nextAttempts = existing?.selectedActions ?? [];
    lastSyncedRecordIdRef.current = existing?.id;
    setSelectedAttempts(nextAttempts);
    setHasSyncedAttemptNotice(false);
    setNoteDraft('');
    setNoteFeedback(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [readingSessionId]);

  useEffect(() => {
    setActiveRevealIndex(0);
  }, [selectedCards]);

  useEffect(() => {
    if (phase === 'revealed' && activeCard) {
      setCardFlipped(false);
      const timer = window.setTimeout(() => {
        setCardFlipped(true);
      }, 60);
      return () => window.clearTimeout(timer);
    }
    setCardFlipped(false);
    return undefined;
  }, [phase, activeCard?.id]);

  const buildSpreadSnapshot = (): SpreadCardSnapshot[] | undefined => {
    if (selectedCards.length <= 1) return undefined;
    return selectedCards.map((c, idx) => ({
      cardId: c.id,
      cardName: c.nameKo,
      cardNameEn: c.nameEn,
      orientation: selectedOrientations[idx] ?? 'upright',
      positionLabel: t.today.threeCardPositions[idx],
    }));
  };

  const computeOverallMessage = (): string =>
    generateOverallSynthesis({
      cards: selectedCards,
      orientations: selectedOrientations,
      language,
    });

  const overallSynthesisSnapshot = computeOverallMessage();

  const personalizedAttempts = useMemo(
    () =>
      generatePersonalizedAttempts(
        selectedCards,
        selectedOrientations,
        overallSynthesisSnapshot,
        language
      ),
    [selectedCards, selectedOrientations, overallSynthesisSnapshot, language]
  );

  const syncCurrentAttempts = (nextAttempts: SelectedAttemptItem[]) => {
    const rootCard = selectedCards[0] ?? activeCard;
    if (!rootCard) return;
    const rootOrientation = selectedOrientations[0] ?? activeOrientation;

    const result = onSyncAttempts({
      readingSessionId,
      card: rootCard,
      orientation: rootOrientation,
      spreadCards: buildSpreadSnapshot(),
      overallMessage: computeOverallMessage(),
      selectedActions: nextAttempts,
    });

    if (result.ok) {
      lastSyncedRecordIdRef.current = result.recordId;
      setHasSyncedAttemptNotice(nextAttempts.length > 0);
    }
  };

  const isAttemptSame = (a: SelectedAttemptItem, b: SelectedAttemptItem) => {
    if (a.attemptId && b.attemptId) return a.attemptId === b.attemptId;
    return a.cardId === b.cardId && a.actionText === b.actionText;
  };

  const isAttemptChecked = (candidate: SelectedAttemptItem) =>
    selectedAttempts.some((item) => isAttemptSame(item, candidate));

  const handleToggleAttempt = (candidate: SelectedAttemptItem) => {
    const exists = isAttemptChecked(candidate);
    const nextAttempts = exists
      ? selectedAttempts.filter((item) => !isAttemptSame(item, candidate))
      : [...selectedAttempts, candidate];

    setSelectedAttempts(nextAttempts);
    syncCurrentAttempts(nextAttempts);
  };

  const handleOpenLinkedJournal = () => {
    onGoToJournal(lastSyncedRecordIdRef.current);
  };

  const handleDismissOnboarding = () => {
    setOnboardingDismissed(true);
    try {
      window.localStorage.setItem(ONBOARDING_KEY, 'true');
    } catch {
      // Ignore storage error
    }
  };

  const handleSaveInsightNote = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = noteDraft.trim();
    if (!trimmed) {
      setNoteFeedback({
        type: 'error',
        code: 'empty',
      });
      return;
    }

    const rootCard = selectedCards[0] ?? activeCard;
    if (!rootCard) return;
    const rootOrientation = selectedOrientations[0] ?? activeOrientation;

    const result = onSaveReflection(
      rootCard,
      trimmed,
      undefined,
      rootOrientation,
      buildSpreadSnapshot(),
      {
        readingSessionId,
        overallMessage: computeOverallMessage(),
        selectedActions: selectedAttempts,
      }
    );

    if (result.ok) {
      if (result.record?.id) {
        lastSyncedRecordIdRef.current = result.record.id;
      }
      setNoteDraft('');
      setNoteFeedback({
        type: 'success',
        code: 'saved',
      });
    } else {
      setNoteFeedback({
        type: 'error',
        code: 'error',
        text: result.error,
      });
    }
  };

  const resetReadingTransientState = () => {
    lastSyncedRecordIdRef.current = undefined;
    setHasSyncedAttemptNotice(false);
    setSelectedAttempts([]);
    setNoteDraft('');
    setNoteFeedback(null);
    setActiveRevealIndex(0);
    setCardFlipped(false);
  };

  const handleReshuffle = () => {
    resetReadingTransientState();
    onStartShuffle();
  };

  const handleStartNewReadingClick = () => {
    resetReadingTransientState();
    onStartNewReading();
  };

  const handleGoHomeClick = () => {
    resetReadingTransientState();
    onGoHome();
  };

  if (phase !== 'revealed' || !activeCard) {
    const isIdle = phase === 'idle';
    return (
      <section
        aria-label={t.today.sectionShuffleAria}
        className={`w-full max-w-2xl mx-auto px-5 sm:px-8 pb-8 flex flex-col items-center text-center ${
          isIdle ? 'pt-3 sm:pt-7' : 'pt-3 sm:pt-7'
        }`}
      >
        <div
          className={`w-full flex flex-col items-center ${
            isIdle
              ? 'min-h-[calc(100dvh-7.75rem)] sm:min-h-0 pt-2 pb-2 [@media(max-height:700px)]:pt-1 [@media(max-height:700px)]:pb-1 sm:pt-2 sm:pb-0'
              : ''
          }`}
        >
          <div className={`w-full flex flex-col items-center ${isIdle ? 'my-auto sm:my-0' : ''}`}>
            <header
              className={
                isIdle
                  ? 'mb-3.5 [@media(max-height:700px)]:mb-2.5 [@media(max-height:620px)]:mb-1.5 sm:mb-6'
                  : 'mb-2.5 sm:mb-4'
              }
            >
              {isIdle && (
                <p className="block font-display text-[16px] sm:text-[18px] font-medium tracking-[0.28em] text-[#756E65] mb-2 [@media(max-height:620px)]:mb-1.5 sm:mb-2.5 leading-none select-none">
                  LUCIDA
                </p>
              )}
              <div className="space-y-1.5 sm:space-y-2">
                <h1 className="font-serif text-[27px] sm:text-4xl font-medium text-[#34312D] leading-tight sm:leading-normal">
                  {t.today.heroTitle}
                </h1>
                <p className="text-[13.5px] sm:text-[15px] leading-relaxed text-[#7A736A] max-w-md mx-auto">
                  {t.today.heroLead}
                </p>
                {isIdle && (
                  <p className="text-[12px] sm:text-[13.5px] leading-[1.58] text-[#7A736A]/90 max-w-md mx-auto whitespace-pre-line pt-0.5 break-keep">
                    {t.today.dailyRhythmIntro}
                  </p>
                )}
              </div>
            </header>

            <div className="w-full my-0 sm:my-1 overflow-x-clip">
              <CardShuffleSpread
                phase={phase === 'revealed' ? 'idle' : phase}
                spreadCards={spreadCards}
                selectedCards={selectedCards}
                disabled={isIdle && remainingReadingsCount === 0}
                onStartShuffle={onStartShuffle}
                onSelectCard={onSelectCard}
              />
            </div>

            <div
              id="reading-setup-controls"
              className={`w-full max-w-md scroll-mt-24 ${
                isIdle
                  ? 'mt-3.5 [@media(max-height:700px)]:mt-2.5 [@media(max-height:620px)]:mt-1.5 sm:mt-6'
                  : 'mt-2.5 sm:mt-5 space-y-2'
              }`}
            >
              {isIdle && remainingReadingsCount === 0 && (
                <div className="rounded-2xl bg-[#FFFCF6] border border-[#E5DED1] px-5 py-6 sm:px-7 sm:py-7 text-center space-y-4">
                  <div
                    aria-hidden="true"
                    className="inline-flex items-center justify-center gap-2.5 text-[#8B816C]"
                  >
                    <Sunrise className="w-4 h-4" strokeWidth={1.6} />
                    <span className="w-4 h-px bg-[#D8CFC0]" />
                    <Moon className="w-4 h-4" strokeWidth={1.6} />
                  </div>

                  <div className="space-y-3">
                    <h2 className="font-serif text-[20px] sm:text-[22px] font-medium text-[#34312D] leading-snug break-keep">
                      {t.today.dailyCompletedTitle}
                    </h2>
                    <div className="space-y-2.5 text-[13.5px] sm:text-[14.5px] leading-[1.75] text-[#5E574E] max-w-sm mx-auto break-keep">
                      <p>{t.today.dailyCompletedBody[0]}</p>
                      <p>{t.today.dailyCompletedBody[1]}</p>
                    </div>
                  </div>

                  <div className="border-t border-[#E5DED1]/80 pt-4 space-y-3">
                    <p className="text-xs leading-relaxed text-[#827B72] break-keep">
                      {t.today.dailyCompletedNoteHint}
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      {dailyEntries.map((entry) => (
                        <button
                          key={entry.sessionId}
                          type="button"
                          onClick={() => onRevisitDailyReading(entry)}
                          className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E5DED1] bg-[#FAF7EF] hover:bg-[#E5DED1]/45 text-xs font-medium text-[#5E574E] hover:text-[#34312D] transition-colors cursor-pointer whitespace-nowrap"
                        >
                          {entry.slot === 'morning' ? (
                            <Sunrise className="w-3.5 h-3.5 text-[#8B816C]" aria-hidden="true" />
                          ) : (
                            <Moon className="w-3.5 h-3.5 text-[#777B61]" aria-hidden="true" />
                          )}
                          <span>{t.today.dailyDoneRevisitButton(entry.slot)}</span>
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => onGoToJournal()}
                        className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#777B61] hover:bg-[#646850] text-[#FFFCF6] text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t.today.dailyCompletedOpenNotes}</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {isIdle && remainingReadingsCount > 0 && (
                <>
                  <div className="flex flex-col items-center gap-2 [@media(max-height:620px)]:gap-1.5 sm:gap-2.5">
                    <div
                      role="group"
                      aria-label={t.today.deckGroupAria}
                      className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#FFFCF6] border border-[#E7E0D5]"
                    >
                      <button
                        type="button"
                        onClick={() => onChangeDeckMode('full')}
                        aria-pressed={deckMode === 'full'}
                        className={`min-h-[32px] sm:min-h-[36px] px-3 sm:px-3.5 py-1 sm:py-1.5 rounded-lg text-[11.5px] sm:text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                          deckMode === 'full'
                            ? 'bg-[#777B61] text-[#FFFCF6]'
                            : 'text-[#827B72] hover:text-[#34312D]'
                        }`}
                      >
                        {t.today.deckFull}
                      </button>
                      <button
                        type="button"
                        onClick={() => onChangeDeckMode('major')}
                        aria-pressed={deckMode === 'major'}
                        className={`min-h-[32px] sm:min-h-[36px] px-3 sm:px-3.5 py-1 sm:py-1.5 rounded-lg text-[11.5px] sm:text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                          deckMode === 'major'
                            ? 'bg-[#777B61] text-[#FFFCF6]'
                            : 'text-[#827B72] hover:text-[#34312D]'
                        }`}
                      >
                        {t.today.deckMajor}
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-2.5">
                      <div
                        role="group"
                        aria-label={t.today.drawCountGroupAria}
                        className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#FFFCF6] border border-[#E7E0D5]"
                      >
                        <button
                          type="button"
                          onClick={() => onChangeDrawCount(1)}
                          aria-pressed={drawCount === 1}
                          className={`min-h-[32px] sm:min-h-[36px] px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-lg text-[11.5px] sm:text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                            drawCount === 1
                              ? 'bg-[#777B61] text-[#FFFCF6]'
                              : 'text-[#827B72] hover:text-[#34312D]'
                          }`}
                        >
                          {t.today.drawOne}
                        </button>
                        <button
                          type="button"
                          onClick={() => onChangeDrawCount(3)}
                          aria-pressed={drawCount === 3}
                          className={`min-h-[32px] sm:min-h-[36px] px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-lg text-[11.5px] sm:text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                            drawCount === 3
                              ? 'bg-[#777B61] text-[#FFFCF6]'
                              : 'text-[#827B72] hover:text-[#34312D]'
                          }`}
                        >
                          {t.today.drawThree}
                        </button>
                      </div>

                      <div
                        role="group"
                        aria-label={t.today.perspectiveGroupAria}
                        className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#FFFCF6] border border-[#E7E0D5]"
                      >
                        <button
                          type="button"
                          onClick={() => onChangeAllowReversed(false)}
                          aria-pressed={!allowReversed}
                          className={`min-h-[32px] sm:min-h-[36px] px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg text-[11.5px] sm:text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                            !allowReversed
                              ? 'bg-[#777B61] text-[#FFFCF6]'
                              : 'text-[#827B72] hover:text-[#34312D]'
                          }`}
                        >
                          {t.today.perspectiveStandard}
                        </button>
                        <button
                          type="button"
                          onClick={() => onChangeAllowReversed(true)}
                          aria-pressed={allowReversed}
                          className={`min-h-[32px] sm:min-h-[36px] px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg text-[11.5px] sm:text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                            allowReversed
                              ? 'bg-[#777B61] text-[#FFFCF6]'
                              : 'text-[#827B72] hover:text-[#34312D]'
                          }`}
                        >
                          {t.today.perspectiveOpen}
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 [@media(max-height:700px)]:mt-2 sm:mt-5 flex items-center justify-center gap-2.5 text-[11.5px] sm:text-xs text-[#7A736A]">
                    <span
                      className={`inline-flex items-center gap-1 ${
                        dailyEntries.some((e) => e.slot === 'morning')
                          ? 'text-[#827B72]'
                          : nextMoment === 'morning'
                          ? 'text-[#34312D] font-medium'
                          : 'text-[#827B72]'
                      }`}
                    >
                      <Sunrise className="w-3.5 h-3.5 text-[#8B816C]" aria-hidden="true" />
                      <span>{t.today.dailyMoments.morningTitle}</span>
                      {dailyEntries.some((e) => e.slot === 'morning') && (
                        <Check className="w-3 h-3 text-[#777B61]" aria-hidden="true" />
                      )}
                    </span>
                    <span aria-hidden="true" className="text-[#C8BFA8]">
                      ·
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 ${
                        nextMoment === 'afternoon'
                          ? 'text-[#34312D] font-medium'
                          : 'text-[#827B72]'
                      }`}
                    >
                      <Moon className="w-3.5 h-3.5 text-[#777B61]" aria-hidden="true" />
                      <span>{t.today.dailyMoments.afternoonTitle}</span>
                    </span>
                  </div>

                  <p className="mt-1.5 sm:mt-2 text-[13px] sm:text-[14.5px] leading-snug sm:leading-relaxed text-[#34312D]/85">
                    {nextMoment
                      ? t.today.dailyMomentReadyLabel(nextMoment)
                      : t.today.idlePrompt}
                  </p>

                  <div className="mt-2.5 [@media(max-height:700px)]:mt-2 sm:mt-3.5">
                    <button
                      type="button"
                      onClick={onStartShuffle}
                      className="w-full max-w-[332px] sm:max-w-[300px] mx-auto min-h-[46px] sm:min-h-[46px] [@media(max-height:700px)]:min-h-[42px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#777B61] hover:bg-[#646850] active:scale-[0.995] text-[#FFFCF6] text-[14.5px] sm:text-[15px] font-medium shadow-xs transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#777B61] whitespace-nowrap cursor-pointer"
                    >
                      <Shuffle className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{t.today.shuffleButton}</span>
                    </button>
                  </div>

                  <p className="mt-2 sm:mt-3 text-xs leading-relaxed text-[#827B72]">
                    {t.today.idleSubHint}
                  </p>

                  {(dailyEntries.length > 0 || savedRecordCount > 0) && (
                    <div className="mt-2 pt-0.5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-xs text-[#777B61]">
                      {dailyEntries.map((entry) => (
                        <button
                          key={entry.sessionId}
                          type="button"
                          onClick={() => onRevisitDailyReading(entry)}
                          className="inline-flex items-center gap-1 underline underline-offset-4 hover:text-[#34312D] transition-colors cursor-pointer"
                        >
                          <span>{t.today.dailyDoneRevisitButton(entry.slot)}</span>
                        </button>
                      ))}
                      {savedRecordCount > 0 && (
                        <button
                          type="button"
                          onClick={() => onGoToJournal()}
                          className="inline-flex items-center gap-1 underline underline-offset-4 hover:text-[#34312D] transition-colors cursor-pointer"
                        >
                          <span>{t.today.savedNotesBanner(savedRecordCount)}</span>
                          <ArrowRight className="w-3 h-3" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  )}
                </>
              )}

          {phase === 'shuffling' && (
            <p
              role="status"
              aria-live="polite"
              className="text-[15px] leading-relaxed text-[#777B61] py-3"
            >
              {t.today.shufflingStatus}
            </p>
          )}

          {phase === 'selecting' && (
            <>
              <p
                role="status"
                aria-live="polite"
                className="text-[14.5px] sm:text-[15px] leading-relaxed text-[#34312D]/90"
              >
                {drawCount === 1
                  ? t.today.selectingSinglePrompt
                  : t.today.selectingThreePrompt(selectedCards.length)}
              </p>

              {drawCount === 3 && (
                <div className="grid grid-cols-3 gap-2 pt-0.5 text-left">
                  {t.today.threeCardPositions.map((label, idx) => {
                    const picked = Boolean(selectedCards[idx]);
                    return (
                      <div
                        key={idx}
                        className={`rounded-xl border px-2.5 sm:px-3 py-1.5 sm:py-2 text-xs transition-colors ${
                          picked
                            ? 'bg-[#777B61]/10 border-[#777B61]/40 text-[#34312D]'
                            : 'bg-[#FFFCF6] border-[#E5DED1] text-[#827B72]'
                        }`}
                      >
                        <p className="font-display text-[11px] text-[#777B61]">
                          0{idx + 1}.
                        </p>
                        <p className="font-medium mt-0.5 leading-snug">{label}</p>
                        <p className="text-[11px] mt-0.5">
                          {picked ? t.today.slotPicked : t.today.slotWaiting}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="w-[88%] sm:w-full sm:max-w-[300px] mx-auto grid grid-cols-2 gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={handleReshuffle}
                  className="min-w-0 min-h-[40px] sm:min-h-[42px] inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl border border-[#E5DED1] bg-[#FFFCF6] hover:bg-[#E5DED1]/45 text-[11.5px] sm:text-xs font-medium text-[#6B645C] hover:text-[#34312D] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#777B61] whitespace-nowrap cursor-pointer"
                >
                  <Shuffle className="w-3.5 h-3.5 text-[#777B61] shrink-0" aria-hidden="true" />
                  <span>{t.today.reshuffleButton}</span>
                </button>

                <button
                  type="button"
                  onClick={handleGoHomeClick}
                  className="min-w-0 min-h-[40px] sm:min-h-[42px] inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl border border-[#E5DED1] bg-[#FFFCF6] hover:bg-[#E5DED1]/45 text-[11.5px] sm:text-xs font-medium text-[#6B645C] hover:text-[#34312D] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#777B61] whitespace-nowrap cursor-pointer"
                >
                  <Home className="w-3.5 h-3.5 text-[#777B61] shrink-0" aria-hidden="true" />
                  <span>{t.today.goHomeButton}</span>
                </button>
              </div>

              {savedRecordCount > 0 && (
                <p className="text-xs text-[#777B61] pt-0.5">
                  <button
                    type="button"
                    onClick={() => onGoToJournal()}
                    className="inline-flex items-center gap-1 underline underline-offset-4 hover:text-[#34312D] transition-colors cursor-pointer"
                  >
                    <span>{t.today.savedNotesBanner(savedRecordCount)}</span>
                    <ArrowRight className="w-3 h-3" aria-hidden="true" />
                  </button>
                </p>
              )}
            </>
          )}
            </div>
          </div>
        </div>

        {/* Gentle below-the-fold guide preview */}
        <div className="w-full mt-7 sm:mt-11 pt-6 border-t border-[#E5DED1] text-left space-y-4">
          {!onboardingDismissed && isIdle && (
            <aside
              aria-label={t.today.onboardingAsideAria}
              className="w-full rounded-2xl bg-[#FFFCF6] border border-[#E5DED1] px-3.5 py-2 sm:px-4 sm:py-3 text-left"
            >
              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setOnboardingOpen((prev) => !prev)}
                  aria-expanded={onboardingOpen}
                  className="inline-flex items-center gap-2 text-xs font-medium text-[#777B61] cursor-pointer min-h-[28px] sm:min-h-[32px] text-left"
                >
                  <span>{t.today.onboardingToggle}</span>
                  {onboardingOpen ? (
                    <ChevronUp className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleDismissOnboarding}
                  className="text-xs text-[#827B72] hover:text-[#34312D] underline underline-offset-2 whitespace-nowrap cursor-pointer min-h-[28px] sm:min-h-[32px] shrink-0"
                >
                  {t.today.onboardingDismiss}
                </button>
              </div>

              {onboardingOpen && (
                <ul className="mt-2.5 space-y-1.5 text-xs sm:text-[13px] leading-relaxed text-[#34312D]/85 border-t border-[#E5DED1] pt-2.5">
                  {t.today.onboardingBullets.map((line, idx) => (
                    <li key={idx}>{line}</li>
                  ))}
                </ul>
              )}
            </aside>
          )}
          <div className="space-y-3 pt-1">
            <h2 className="font-serif text-base sm:text-lg font-medium text-[#34312D]">
              {t.today.dailyGuideHeading}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-xl bg-[#FFFCF6] border border-[#E5DED1] p-4 space-y-1.5">
                <div className="flex items-center gap-2 text-[#8B816C]">
                  <Sunrise className="w-4 h-4 shrink-0" strokeWidth={1.6} aria-hidden="true" />
                  <p className="font-serif text-[15px] font-medium text-[#34312D]">
                    {t.today.dailyMoments.morningTitle}
                  </p>
                </div>
                <p className="text-xs sm:text-[13px] leading-relaxed text-[#6B645C] break-keep">
                  {t.today.dailyMoments.morningDesc}
                </p>
              </div>
              <div className="rounded-xl bg-[#FFFCF6] border border-[#E5DED1] p-4 space-y-1.5">
                <div className="flex items-center gap-2 text-[#777B61]">
                  <Moon className="w-4 h-4 shrink-0" strokeWidth={1.6} aria-hidden="true" />
                  <p className="font-serif text-[15px] font-medium text-[#34312D]">
                    {t.today.dailyMoments.afternoonTitle}
                  </p>
                </div>
                <p className="text-xs sm:text-[13px] leading-relaxed text-[#6B645C] break-keep">
                  {t.today.dailyMoments.afternoonDesc}
                </p>
              </div>
            </div>
            <p className="text-xs leading-relaxed text-[#827B72] break-keep">
              {t.today.dailyGuideFootnote}
            </p>
          </div>

          <div className="pt-2 space-y-3">
            <h2 className="font-serif text-base sm:text-lg font-medium text-[#34312D]">
              {t.today.guideTitle}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {t.today.guideSteps.map((step) => (
                <div
                  key={step.num}
                  className="rounded-xl bg-[#FFFCF6] border border-[#E5DED1] p-4 space-y-1"
                >
                  <p className="font-display text-xs font-medium tracking-[0.14em] text-[#777B61]">
                    {step.num}
                  </p>
                  <p className="text-sm font-medium text-[#34312D]">{step.title}</p>
                  <p className="text-xs leading-relaxed text-[#827B72]">
                    {step.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    );
  }

  const activeLoc = getLocalizedCard(activeCard, language, activeOrientation);

  const getOverallSynthesisMessage = () =>
    generateOverallSynthesis({
      cards: selectedCards,
      orientations: selectedOrientations,
      language,
    });

  const resolvedNoteFeedbackText = noteFeedback
    ? noteFeedback.code === 'empty'
      ? t.today.noteErrorEmpty
      : noteFeedback.code === 'saved'
      ? t.today.noteSavedFeedback
      : noteFeedback.text || t.today.noteSaveErrorFallback
    : null;

  return (
    <section
      aria-label={t.today.sectionResultAria}
      className="w-full max-w-5xl mx-auto px-4 sm:px-8 pt-2 sm:pt-7 pb-8"
    >
      {/* Multi-card spread selector when 3 cards are drawn */}
      {selectedCards.length > 1 && (
        <div
          aria-label={t.today.spreadSelectorAria}
          className="mb-3.5 sm:mb-6 grid grid-cols-3 gap-2 sm:gap-4"
        >
          {selectedCards.map((card, idx) => {
            const isActive = idx === activeRevealIndex;
            const loc = getLocalizedCard(
              card,
              language,
              selectedOrientations[idx] ?? 'upright'
            );
            const positionLabel =
              t.today.threeCardPositions[idx] || t.today.positionFallback(idx);
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => {
                  setActiveRevealIndex(idx);
                }}
                aria-pressed={isActive}
                className={`flex items-center gap-2 sm:gap-3.5 p-2 sm:p-3.5 rounded-xl sm:rounded-2xl border text-left transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#FFFCF6] border-[#777B61] ring-1 ring-[#777B61]/30'
                    : 'bg-[#FFFCF6]/70 border-[#E5DED1] hover:border-[#777B61]/60'
                }`}
              >
                <div className="w-9 sm:w-12 aspect-[896/1200] rounded-lg overflow-hidden border border-[#E5DED1] bg-[#FFFCF6] shrink-0">
                  <TarotCardArtwork
                    card={card}
                    size="thumbnail"
                    isReversed={selectedOrientations[idx] === 'reversed'}
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] sm:text-[11px] font-medium text-[#777B61] leading-tight">
                    0{idx + 1}. {positionLabel}
                  </p>
                  <p className="font-serif text-xs sm:text-sm font-medium text-[#34312D] leading-snug break-keep mt-0.5">
                    {loc.displayName}
                  </p>
                  {language !== 'en' && (
                    <p className="hidden sm:block font-display text-[11px] text-[#827B72] leading-tight break-words mt-0.5">
                      {card.nameEn}
                    </p>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* 1. Main Reading Result: Card Artwork + Interpretation + Overall Synthesis */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 sm:gap-7 lg:gap-9 items-start">
        {/* 1-1. Selected Card & Card Title */}
        <div className="lg:col-span-5 flex flex-row sm:flex-col items-center gap-[18px] sm:gap-0 w-full">
          <div className="shrink-0">
            <TarotCardFlip
              card={activeCard}
              isRevealed={cardFlipped}
              isReversed={activeOrientation === 'reversed'}
            />
          </div>

          <div className="flex-1 min-w-0 sm:mt-3.5 text-left sm:text-center space-y-2 sm:space-y-1">
            {(() => {
              const metaParts = [
                selectedCards.length > 1
                  ? t.today.threeCardPositions[activeRevealIndex]
                  : null,
                activeLoc.suitTheme || null,
              ].filter(Boolean);
              if (metaParts.length === 0) return null;
              return (
                <p className="text-[12px] sm:text-xs tracking-[0.04em] text-[#7D766D] sm:text-[#827B72] leading-snug break-keep">
                  {metaParts.join(' · ')}
                </p>
              );
            })()}
            <h1 className="font-serif text-[23px] sm:text-[24px] font-semibold sm:font-medium text-[#34312D] leading-[1.3] sm:leading-snug break-keep">
              {activeLoc.displayName}
            </h1>
            <p className="text-[12.5px] sm:text-xs text-[#6F745A] sm:text-[#777B61]/90 leading-[1.58] sm:leading-relaxed break-keep">
              {activeLoc.keywords.join(' · ')}
            </p>
          </div>
        </div>

        {/* 1-2. Card Interpretation, Reflection Question & Overall Synthesis */}
        <div className="lg:col-span-7 space-y-2.5 sm:space-y-4">
          <div className="bg-[#FAF7EF] border border-[#E8E3D6]/80 rounded-2xl p-4 sm:p-6 space-y-3.5 sm:space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11.5px] sm:text-xs font-medium tracking-[0.06em] text-[#777B61]">
                {t.today.messageHeading}
              </p>
              <p className="hidden sm:block text-[11px] text-[#827B72]">
                {activeLoc.keywords.join(' · ')}
              </p>
            </div>
            <blockquote className="font-serif text-[18.5px] sm:text-[22px] font-medium leading-[1.56] sm:leading-[1.6] text-[#2B2824] break-keep">
              “{activeLoc.insight}”
            </blockquote>
            <p className="text-[14px] sm:text-[15px] leading-[1.72] text-[#34312D]/80 break-keep">
              {activeLoc.meaningGuide}
            </p>
            <div className="rounded-xl bg-[#F2F1E6]/85 border border-[#E2DFCF]/75 px-4 py-3.5 sm:px-5 sm:py-4 space-y-2">
              <h2 className="text-[11px] font-medium tracking-[0.06em] text-[#777B61]/90">
                {t.today.questionHeading}
              </h2>
              <p className="font-question text-[16.5px] sm:text-[20px] font-medium leading-[1.8] sm:leading-[1.72] text-[#34312D] break-keep">
                {activeLoc.reflectionQuestion}
              </p>
            </div>
            {(() => {
              const pastMatches = records.filter(
                (r) =>
                  r.readingSessionId !== readingSessionId &&
                  (r.cardId === activeCard.id ||
                    r.spreadCards?.some((s) => s.cardId === activeCard.id))
              );
              if (pastMatches.length === 0) return null;
              return (
                <div className="pt-2 border-t border-[#E8E3D6]/75 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-[#827B72]">
                    {t.today.pastRecordNotice(
                      activeLoc.displayName,
                      pastMatches.length
                    )}
                  </span>
                  <button
                    type="button"
                    onClick={() => onGoToJournal(pastMatches[0].id)}
                    className="inline-flex items-center gap-1 font-medium text-[#777B61] hover:text-[#34312D] underline underline-offset-4 cursor-pointer"
                  >
                    <span>{t.today.pastRecordButton}</span>
                    <ArrowRight className="w-3 h-3" aria-hidden="true" />
                  </button>
                </div>
              );
            })()}
          </div>

          <aside
            aria-label={t.today.synthesisAria}
            className="rounded-2xl bg-[#F5F4EA]/90 border border-[#E6E3D5]/80 p-3.5 sm:p-5 space-y-1.5 sm:space-y-2.5"
          >
            <p className="text-[11px] sm:text-xs font-medium tracking-[0.05em] text-[#777B61]">
              {t.today.synthesisHeading}
            </p>
            {selectedCards.length > 1 && (
              <div className="hidden sm:grid sm:grid-cols-3 gap-2 text-xs">
                {selectedCards.map((card, idx) => {
                  const loc = getLocalizedCard(card, language);
                  return (
                    <div
                      key={`${card.id}-summary`}
                      className="rounded-xl bg-[#FAF7EF] border border-[#E6E3D5]/80 px-3 py-2"
                    >
                      <p className="text-[11px] font-medium text-[#777B61]">
                        0{idx + 1}. {t.today.threeCardPositions[idx]}
                      </p>
                      <p className="font-serif text-sm text-[#34312D] mt-0.5">
                        {loc.displayName}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
            <p className="text-[13px] sm:text-[14.5px] leading-[1.68] sm:leading-[1.72] text-[#34312D]/85">
              {getOverallSynthesisMessage()}
            </p>
          </aside>
        </div>
      </div>

      {/* 2. Primary CTA & Compact Secondary Pair */}
      <div
        aria-label={t.today.nextActionsAria}
        className="mt-3.5 sm:mt-6 flex flex-col items-center space-y-2"
      >
        {remainingReadingsCount > 0 ? (
          <>
            <button
              type="button"
              onClick={handleStartNewReadingClick}
              className="w-[72%] sm:w-full sm:max-w-[280px] mx-auto min-h-[40px] sm:min-h-[42px] inline-flex items-center justify-center gap-2 px-5 py-2 rounded-xl bg-[#777B61] hover:bg-[#646850] active:scale-[0.995] text-[#FFFCF6] text-[14.5px] sm:text-[15px] font-medium shadow-xs transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#777B61] whitespace-nowrap cursor-pointer"
            >
              <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t.today.newReadingButton}</span>
            </button>

            <div className="w-[88%] sm:w-full sm:max-w-[300px] mx-auto grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleReshuffle}
                className="min-w-0 min-h-[36px] sm:min-h-[38px] inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl border border-[#E5DED1] bg-[#FFFCF6]/75 hover:bg-[#E5DED1]/40 text-[11.5px] sm:text-xs font-medium text-[#6B645C] hover:text-[#34312D] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#777B61] whitespace-nowrap cursor-pointer"
              >
                <Shuffle className="w-3.5 h-3.5 text-[#777B61] shrink-0" aria-hidden="true" />
                <span>{t.today.reshuffleButton}</span>
              </button>

              <button
                type="button"
                onClick={handleGoHomeClick}
                className="min-w-0 min-h-[36px] sm:min-h-[38px] inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl border border-[#E5DED1] bg-[#FFFCF6]/75 hover:bg-[#E5DED1]/40 text-[11.5px] sm:text-xs font-medium text-[#6B645C] hover:text-[#34312D] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#777B61] whitespace-nowrap cursor-pointer"
              >
                <Home className="w-3.5 h-3.5 text-[#777B61] shrink-0" aria-hidden="true" />
                <span>{t.today.goHomeButton}</span>
              </button>
            </div>

            <p className="text-[11px] sm:text-xs leading-relaxed text-[#827B72] text-center pt-0.5">
              {t.today.preserveNotesHint}
            </p>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={handleGoHomeClick}
              className="w-[72%] sm:w-full sm:max-w-[280px] mx-auto min-h-[40px] sm:min-h-[42px] inline-flex items-center justify-center gap-2 px-5 py-2 rounded-xl bg-[#777B61] hover:bg-[#646850] active:scale-[0.995] text-[#FFFCF6] text-[14.5px] sm:text-[15px] font-medium shadow-xs transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#777B61] whitespace-nowrap cursor-pointer"
            >
              <Home className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t.today.finishTodayButton}</span>
            </button>

            <button
              type="button"
              onClick={handleOpenLinkedJournal}
              className="w-[72%] sm:w-full sm:max-w-[280px] mx-auto min-h-[36px] sm:min-h-[38px] inline-flex items-center justify-center gap-1.5 px-4 py-1.5 rounded-xl border border-[#E5DED1] bg-[#FFFCF6]/75 hover:bg-[#E5DED1]/40 text-[11.5px] sm:text-xs font-medium text-[#6B645C] hover:text-[#34312D] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#777B61] whitespace-nowrap cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#777B61] shrink-0" aria-hidden="true" />
              <span>{t.today.dailyCompletedOpenNotes}</span>
            </button>

            <p className="text-[11px] sm:text-xs leading-relaxed text-[#827B72] text-center pt-0.5 max-w-md break-keep">
              {t.today.dailyLimitRevealedHint}
            </p>
          </>
        )}
      </div>

      {/* 3. Selectable Attempts (4 personalized items, auto-synced to Insight Note) */}
      <div
        aria-label={t.today.attemptsAria}
        className="mt-7 sm:mt-9 pt-6 border-t border-[#E5DED1] space-y-4"
      >
        <div className="space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-medium tracking-wide text-[#777B61]">
              {t.today.attemptsHeading}
            </h2>
            {selectedAttempts.length > 0 && (
              <span className="text-xs font-medium text-[#777B61] tabular-nums">
                {t.today.attemptsSelectedBadge(selectedAttempts.length)}
              </span>
            )}
          </div>
          <p className="text-xs leading-relaxed text-[#827B72]">
            {t.today.attemptsHint}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {personalizedAttempts.map((candidate, idx) => {
            const checked = isAttemptChecked(candidate);

            return (
              <label
                key={candidate.attemptId || `${candidate.cardId}-${idx}`}
                className={`flex items-start gap-3 p-3.5 sm:p-4 rounded-xl border cursor-pointer transition-colors ${
                  checked
                    ? 'bg-[#777B61]/10 border-[#777B61] ring-1 ring-[#777B61]/25'
                    : 'bg-[#FFFCF6]/80 border-[#E7E0D5] hover:border-[#777B61]/55'
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => handleToggleAttempt(candidate)}
                  className="mt-1 w-4 h-4 accent-[#777B61] rounded cursor-pointer shrink-0"
                />
                <div className="space-y-1 min-w-0">
                  {(candidate.categoryLabel || candidate.positionLabel) && (
                    <p className="text-[11px] font-medium text-[#777B61]">
                      {[
                        candidate.categoryLabel,
                        candidate.positionLabel
                          ? `${candidate.positionLabel} (${candidate.cardName})`
                          : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  )}
                  <span
                    className={`block text-[14.5px] sm:text-[15px] leading-relaxed ${
                      checked
                        ? 'text-[#34312D] font-medium'
                        : 'text-[#34312D]/90'
                    }`}
                  >
                    {candidate.actionText}
                  </span>
                </div>
              </label>
            );
          })}
        </div>

        {(hasSyncedAttemptNotice || selectedAttempts.length > 0) && (
          <div
            role="status"
            aria-live="polite"
            className="rounded-xl bg-[#777B61]/8 border border-[#777B61]/20 px-4 py-3 space-y-1.5 text-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-[#777B61]">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{t.today.attemptsSyncedNotice(selectedAttempts.length)}</span>
              </span>
              <button
                type="button"
                onClick={handleOpenLinkedJournal}
                className="inline-flex items-center gap-1 font-medium underline underline-offset-4 hover:text-[#34312D] transition-colors cursor-pointer"
              >
                <span>{t.today.viewInJournal}</span>
                <ArrowRight className="w-3 h-3" aria-hidden="true" />
              </button>
            </div>
            {selectedAttempts.length > 0 && (
              <ul className="space-y-0.5 pl-5 text-[11px] text-[#34312D]/80 list-disc">
                {selectedAttempts.map((item, idx) => {
                  const matchedLive = personalizedAttempts.find(
                    (p) => p.attemptId && p.attemptId === item.attemptId
                  );
                  const resolved =
                    matchedLive ??
                    resolveLocalizedAttemptItem(item, getCardById, language);
                  return (
                    <li key={item.attemptId || `${item.cardId}-${idx}`}>
                      {resolved.actionText}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}
      </div>

      {/* 4. Insight Note Direct Input Space */}
      <div
        aria-label={t.today.noteSectionAria}
        className="mt-7 sm:mt-9 pt-6 border-t border-[#E5DED1] space-y-3.5"
      >
        <div className="space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-medium tracking-wide text-[#777B61]">
              {t.today.noteHeading}
            </h2>
            {currentSessionRecord?.userNote?.trim() && (
              <button
                type="button"
                onClick={() => onGoToJournal(currentSessionRecord.id)}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#777B61] hover:text-[#34312D] underline underline-offset-4 cursor-pointer"
              >
                <span>{t.today.viewInJournal}</span>
                <ArrowRight className="w-3 h-3" aria-hidden="true" />
              </button>
            )}
          </div>
          <p className="text-xs leading-relaxed text-[#827B72]">
            {t.today.noteSectionHint}
          </p>
        </div>

        {currentSessionRecord?.userNote?.trim() && (
          <div className="rounded-xl bg-[#FFFCF6]/85 border border-[#E5DED1] px-4 py-3 space-y-1.5">
            <p className="text-[11px] font-medium text-[#777B61]">
              {t.today.savedReadingNoteLabel}
            </p>
            <p className="text-sm leading-relaxed text-[#34312D] whitespace-pre-wrap">
              {currentSessionRecord.userNote}
            </p>
          </div>
        )}

        <form onSubmit={handleSaveInsightNote} className="space-y-3">
          <textarea
            id="reading-insight-note"
            aria-label={t.today.noteInputAria}
            rows={4}
            value={noteDraft}
            onChange={(e) => {
              setNoteDraft(e.target.value);
              if (noteFeedback) setNoteFeedback(null);
            }}
            placeholder={
              currentSessionRecord?.userNote?.trim()
                ? t.today.notePlaceholderFollowUp
                : t.today.notePlaceholderEmpty
            }
            className="w-full rounded-xl border border-[#E5DED1] bg-[#FFFCF6] px-4 py-3 text-[14.5px] sm:text-[15px] leading-relaxed text-[#34312D] placeholder:text-[#827B72]/75 focus:outline-none focus:border-[#777B61] focus:ring-1 focus:ring-[#777B61]/30 resize-y"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-h-[20px]">
              {noteFeedback && resolvedNoteFeedbackText && (
                <p
                  role="status"
                  aria-live="polite"
                  className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                    noteFeedback.type === 'success'
                      ? 'text-[#777B61]'
                      : 'text-[#A65D4E]'
                  }`}
                >
                  {noteFeedback.type === 'success' && (
                    <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  )}
                  <span>{resolvedNoteFeedbackText}</span>
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={!noteDraft.trim()}
              className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-5 py-2 rounded-xl bg-[#777B61] hover:bg-[#646850] disabled:opacity-45 disabled:cursor-not-allowed text-[#FFFCF6] text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#777B61] whitespace-nowrap cursor-pointer"
            >
              <span>{t.today.noteSaveButton}</span>
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
