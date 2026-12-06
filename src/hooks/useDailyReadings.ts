import { useState, useCallback, useEffect } from 'react';
import { DeckMode, TarotCard } from '../types/reflection';
import { getLocalDateString } from './useReflections';

const DAILY_STORAGE_KEY = 'lucida_daily_readings_v1';
export const MAX_DAILY_READINGS = 2;

export type DailyMomentSlot = 'morning' | 'afternoon';

export interface DailyReadingEntry {
  sessionId: string;
  slot: DailyMomentSlot;
  cardIds: string[];
  orientations: ('upright' | 'reversed')[];
  deckMode: DeckMode;
  drawCount: 1 | 3;
  completedAt: string;
}

interface DailyRitualStore {
  date: string;
  entries: DailyReadingEntry[];
  completionPopupShown?: boolean;
}

function readDailyStore(): DailyRitualStore {
  const today = getLocalDateString();
  if (typeof window === 'undefined') {
    return { date: today, entries: [], completionPopupShown: false };
  }

  try {
    const raw = window.localStorage.getItem(DAILY_STORAGE_KEY);
    if (!raw) {
      return { date: today, entries: [], completionPopupShown: false };
    }
    const parsed = JSON.parse(raw) as Partial<DailyRitualStore>;
    if (
      !parsed ||
      typeof parsed.date !== 'string' ||
      parsed.date !== today ||
      !Array.isArray(parsed.entries)
    ) {
      return { date: today, entries: [], completionPopupShown: false };
    }

    const validEntries: DailyReadingEntry[] = parsed.entries
      .filter(
        (item): item is DailyReadingEntry =>
          Boolean(item) &&
          typeof item.sessionId === 'string' &&
          (item.slot === 'morning' || item.slot === 'afternoon') &&
          Array.isArray(item.cardIds) &&
          item.cardIds.length > 0 &&
          Array.isArray(item.orientations)
      )
      .slice(0, MAX_DAILY_READINGS);

    return {
      date: today,
      entries: validEntries,
      completionPopupShown: Boolean(parsed.completionPopupShown),
    };
  } catch {
    return { date: today, entries: [], completionPopupShown: false };
  }
}

function persistDailyStore(store: DailyRitualStore): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DAILY_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage write failures (e.g. private browsing quota)
  }
}

export function useDailyReadings() {
  const [store, setStore] = useState<DailyRitualStore>(() => readDailyStore());

  const syncDateIfNeeded = useCallback((): DailyRitualStore => {
    const today = getLocalDateString();
    if (store.date === today) {
      return store;
    }
    const fresh: DailyRitualStore = {
      date: today,
      entries: [],
      completionPopupShown: false,
    };
    persistDailyStore(fresh);
    setStore(fresh);
    return fresh;
  }, [store]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const handleVisibilityOrFocus = () => {
      const today = getLocalDateString();
      setStore((prev) => {
        if (prev.date === today) return prev;
        const fresh: DailyRitualStore = {
          date: today,
          entries: [],
          completionPopupShown: false,
        };
        persistDailyStore(fresh);
        return fresh;
      });
    };

    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    const intervalId = window.setInterval(handleVisibilityOrFocus, 60_000);

    return () => {
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.clearInterval(intervalId);
    };
  }, []);

  const markCompletionPopupShown = useCallback(() => {
    const today = getLocalDateString();
    setStore((prev) => {
      const base =
        prev.date === today
          ? prev
          : { date: today, entries: [], completionPopupShown: false };
      if (base.completionPopupShown) return base;
      const nextStore: DailyRitualStore = {
        ...base,
        completionPopupShown: true,
      };
      persistDailyStore(nextStore);
      return nextStore;
    });
  }, []);

  const recordCompletedReading = useCallback(
    (params: {
      sessionId: string;
      cards: TarotCard[];
      orientations: ('upright' | 'reversed')[];
      deckMode: DeckMode;
      drawCount: 1 | 3;
    }): { reachedDailyCompletion: boolean } => {
      const today = getLocalDateString();
      const latest = readDailyStore();
      const baseEntries = latest.date === today ? latest.entries : [];

      if (
        baseEntries.some((e) => e.sessionId === params.sessionId) ||
        baseEntries.length >= MAX_DAILY_READINGS
      ) {
        return { reachedDailyCompletion: false };
      }

      const slot: DailyMomentSlot =
        baseEntries.length === 0 ? 'morning' : 'afternoon';
      const nextEntry: DailyReadingEntry = {
        sessionId: params.sessionId,
        slot,
        cardIds: params.cards.map((c) => c.id),
        orientations: params.orientations,
        deckMode: params.deckMode,
        drawCount: params.drawCount,
        completedAt: new Date().toISOString(),
      };

      const nextEntries = [...baseEntries, nextEntry];
      const shouldNotifyCompletion =
        nextEntries.length === MAX_DAILY_READINGS && !latest.completionPopupShown;

      const nextStore: DailyRitualStore = {
        date: today,
        entries: nextEntries,
        completionPopupShown: latest.completionPopupShown,
      };
      persistDailyStore(nextStore);
      setStore(nextStore);

      return { reachedDailyCompletion: shouldNotifyCompletion };
    },
    []
  );

  const today = getLocalDateString();
  const todayEntries = store.date === today ? store.entries : [];
  const usedCount = todayEntries.length;
  const remainingCount = Math.max(0, MAX_DAILY_READINGS - usedCount);
  const isLimitReached = remainingCount === 0;
  const nextMoment: DailyMomentSlot | null =
    usedCount === 0 ? 'morning' : usedCount === 1 ? 'afternoon' : null;

  return {
    todayEntries,
    usedCount,
    remainingCount,
    isLimitReached,
    nextMoment,
    syncDateIfNeeded,
    recordCompletedReading,
    markCompletionPopupShown,
  };
}
