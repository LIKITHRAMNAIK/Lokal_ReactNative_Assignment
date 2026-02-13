export type OtpEntry = {
  email: string;
  otpCode: string;
  createdAt: Date;
  expiresAt: Date;
  attempts: number;
};

export type AuthStackParamList = {
  Login: undefined;
  Otp: {
    email: string;
  };
  Session: {
    sessionToken: string;
  };
};

