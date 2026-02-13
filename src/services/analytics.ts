import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = 'auth_logs';

export type AnalyticsEventName =
  | 'OTP_GENERATED'
  | 'OTP_SUCCESS'
  | 'OTP_FAILURE'
  | 'LOGOUT';

export type AnalyticsMetadata = Record<string, unknown>;

export type AnalyticsLogEntry = {
  event: AnalyticsEventName;
  metadata?: AnalyticsMetadata;
  timestamp: string;
};

const parseLogs = (raw: string | null): AnalyticsLogEntry[] => {
  if (!raw) {
    return [];
  }

  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed as AnalyticsLogEntry[];
    }
  } catch {
    // Ignore parse errors and fall back to empty array
  }

  return [];
};

const serializeLogs = (logs: AnalyticsLogEntry[]): string => {
  return JSON.stringify(logs);
};

export const initializeAnalyticsStorage = async (): Promise<void> => {
  const existing = await AsyncStorage.getItem(STORAGE_KEY);

  if (existing === null) {
    const empty: AnalyticsLogEntry[] = [];
    await AsyncStorage.setItem(STORAGE_KEY, serializeLogs(empty));
  }
};

const getLogs = async (): Promise<AnalyticsLogEntry[]> => {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  return parseLogs(raw);
};

const saveLogs = async (logs: AnalyticsLogEntry[]): Promise<void> => {
  await AsyncStorage.setItem(STORAGE_KEY, serializeLogs(logs));
};

export const logEvent = async (
  eventName: AnalyticsEventName,
  metadata?: AnalyticsMetadata
): Promise<void> => {
  const logs = await getLogs();

  const entry: AnalyticsLogEntry = {
    event: eventName,
    metadata,
    timestamp: new Date().toISOString(),
  };

  const updatedLogs = [...logs, entry];
  await saveLogs(updatedLogs);
};

