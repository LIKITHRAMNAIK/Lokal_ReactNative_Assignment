import { OtpEntry } from '../types/auth';

type ValidationResult = {
  success: boolean;
  reason?: 'no_otp' | 'expired' | 'max_attempts_exceeded' | 'invalid_otp';
};

const OTP_LENGTH = 6;
const OTP_EXPIRY_MS = 60 * 1000; // 60 seconds
const MAX_ATTEMPTS = 3;

const createOtpManager = () => {
  const store = new Map<string, OtpEntry>();

  const generateOtp = (email: string): string => {
    const otpCode = Array.from({ length: OTP_LENGTH }, () =>
      Math.floor(Math.random() * 10).toString()
    ).join('');

    const now = new Date();
    const entry: OtpEntry = {
      email,
      otpCode,
      createdAt: now,
      expiresAt: new Date(now.getTime() + OTP_EXPIRY_MS),
      attempts: 0,
    };

    store.set(email, entry);

    return otpCode;
  };

  const validateOtp = (email: string, inputOtp: string): ValidationResult => {
    const entry = store.get(email);

    if (!entry) {
      return { success: false, reason: 'no_otp' };
    }

    const now = new Date();
    if (now > entry.expiresAt) {
      store.delete(email);
      return { success: false, reason: 'expired' };
    }

    if (entry.attempts >= MAX_ATTEMPTS) {
      store.delete(email);
      return { success: false, reason: 'max_attempts_exceeded' };
    }

    if (entry.otpCode !== inputOtp) {
      entry.attempts += 1;
      store.set(email, entry);

      if (entry.attempts >= MAX_ATTEMPTS) {
        store.delete(email);
        return { success: false, reason: 'max_attempts_exceeded' };
      }

      return { success: false, reason: 'invalid_otp' };
    }

    // Successful validation: consume OTP
    store.delete(email);
    return { success: true };
  };

  return {
    generateOtp,
    validateOtp,
  };
};

export const otpManager = createOtpManager();

