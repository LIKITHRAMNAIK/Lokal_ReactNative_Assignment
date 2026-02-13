import { useEffect, useRef, useState, useCallback } from 'react';
import { AppState, AppStateStatus } from 'react-native';

type UseSessionTimerResult = {
  seconds: number;
  reset: () => void;
};

export const useSessionTimer = (isActive: boolean): UseSessionTimerResult => {
  const [seconds, setSeconds] = useState<number>(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
   const appStateRef = useRef<AppStateStatus>(AppState.currentState);
  const lastTimestampRef = useRef<number | null>(null);

  const clearTimer = useCallback(() => {
    if (intervalRef.current !== null) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const reset = useCallback(() => {
    clearTimer();
    setSeconds(0);
  }, [clearTimer]);

  useEffect(() => {
    if (isActive) {
      if (intervalRef.current === null) {
        lastTimestampRef.current = Date.now();
        intervalRef.current = setInterval(() => {
          const now = Date.now();
          const last = lastTimestampRef.current ?? now;
          const diffSeconds = Math.floor((now - last) / 1000);

          if (diffSeconds > 0) {
            lastTimestampRef.current = last + diffSeconds * 1000;
            setSeconds((prev) => prev + diffSeconds);
          }
        }, 1000);
      }
    } else {
      clearTimer();
    }

    return () => {
      clearTimer();
    };
  }, [isActive, clearTimer]);

  useEffect(() => {
    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      const prevAppState = appStateRef.current;
      appStateRef.current = nextAppState;

      if (prevAppState.match(/inactive|background/) && nextAppState === 'active') {
        if (isActive) {
          const now = Date.now();
          const last = lastTimestampRef.current ?? now;
          const diffSeconds = Math.floor((now - last) / 1000);

          if (diffSeconds > 0) {
            lastTimestampRef.current = last + diffSeconds * 1000;
            setSeconds((prev) => prev + diffSeconds);
          }
        }
      } else if (nextAppState.match(/inactive|background/)) {
        lastTimestampRef.current = Date.now();
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);

    return () => {
      subscription.remove();
    };
  }, [isActive]);

  return {
    seconds,
    reset,
  };
};

