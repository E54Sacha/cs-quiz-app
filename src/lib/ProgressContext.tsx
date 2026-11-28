import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";

import { localDay } from "./dates";
import { emptyProgress, parseProgress, recordAnswer, recordDaily, type Progress } from "./progress";

const KEY = "recall/progress/v1";

type ProgressState = {
  progress: Progress;
  /** False until the saved progress has been read (avoid showing an empty profile for a moment) */
  ready: boolean;
  record: (questionId: string, right: boolean) => void;
  /** Marks today's daily challenge as done (bonus XP once a day) */
  finishDaily: (score: number, total: number) => void;
  /** The local day ("YYYY-MM-DD"), worked out again on every render */
  today: string;
};

const ProgressContext = createContext<ProgressState>({ progress: emptyProgress(), ready: false, record: () => {}, finishDaily: () => {}, today: "" });

/** Keeps the player's progress in memory and saves it on the device after every change. */
export function ProgressProvider({ children }: { children: ReactNode }) {
  const [progress, setProgress] = useState<Progress>(emptyProgress);
  const [ready, setReady] = useState(false);
  const latest = useRef(progress);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        const saved = parseProgress(raw);
        latest.current = saved;
        setProgress(saved);
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  const save = useCallback((next: Progress) => {
    latest.current = next;
    setProgress(next);
    AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
  }, []);

  const record = useCallback((questionId: string, right: boolean) => save(recordAnswer(latest.current, questionId, right, localDay())), [save]);
  const finishDaily = useCallback((score: number, total: number) => save(recordDaily(latest.current, localDay(), score, total)), [save]);

  return <ProgressContext.Provider value={{ progress, ready, record, finishDaily, today: localDay() }}>{children}</ProgressContext.Provider>;
}

export const useProgress = () => useContext(ProgressContext);
