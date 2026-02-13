import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import { Alert, Button, StyleSheet, TextInput, View, Text } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';

import { AuthStackParamList } from '../types/auth';
import { otpManager } from '../services/otpManager';
import { logEvent, AnalyticsEventName } from '../services/analytics';

type OtpScreenNavigationProp = NativeStackNavigationProp<
  AuthStackParamList,
  'Otp'
>;

type OtpScreenRouteProp = RouteProp<AuthStackParamList, 'Otp'>;

const OTP_SUCCESS_EVENT: AnalyticsEventName = 'OTP_SUCCESS';
const OTP_FAILURE_EVENT: AnalyticsEventName = 'OTP_FAILURE';
const OTP_GENERATED_EVENT: AnalyticsEventName = 'OTP_GENERATED';

export const OtpScreen: React.FC = () => {
  const navigation = useNavigation<OtpScreenNavigationProp>();
  const route = useRoute<OtpScreenRouteProp>();

  const [otp, setOtp] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(60);
  const isMountedRef = useRef<boolean>(true);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const email = route.params?.email;

  const startTimer = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }

    setRemainingSeconds(60);

    intervalRef.current = setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          if (intervalRef.current) {
            clearInterval(intervalRef.current);
            intervalRef.current = null;
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    startTimer();

    return () => {
      isMountedRef.current = false;
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [startTimer]);

  useEffect(() => {
    if (!email) {
      Alert.alert('Error', 'Missing email parameter.');
      navigation.goBack();
    }
  }, [email, navigation]);

  const handleChangeOtp = useCallback((value: string) => {
    setOtp(value);
  }, []);

  const getReasonMessage = (reason?: string): string => {
    switch (reason) {
      case 'no_otp':
        return 'No OTP found. Please request a new one.';
      case 'expired':
        return 'OTP has expired. Please request a new one.';
      case 'max_attempts_exceeded':
        return 'Maximum attempts exceeded. Please request a new OTP.';
      case 'invalid_otp':
        return 'Invalid OTP. Please try again.';
      default:
        return 'OTP verification failed.';
    }
  };

  const handleVerifyOtp = useCallback(async () => {
    if (!email) {
      return;
    }

    const trimmedOtp = otp.trim();
    if (!trimmedOtp) {
      if (isMountedRef.current) {
        setErrorMessage('OTP is required.');
      }
      return;
    }

    const result = otpManager.validateOtp(email, trimmedOtp);

    if (!result.success) {
      const message = getReasonMessage(result.reason);

      await logEvent(OTP_FAILURE_EVENT, {
        email,
        reason: result.reason,
      });

      if (isMountedRef.current) {
        setErrorMessage(message);
      }

      return;
    }

    await logEvent(OTP_SUCCESS_EVENT, { email });

    if (isMountedRef.current) {
      setErrorMessage(null);
      navigation.navigate('Session', { sessionToken: 'session-token' });
    }
  }, [email, otp, navigation]);

  const handleResendOtp = useCallback(async () => {
    if (!email) {
      return;
    }

    const newOtp = otpManager.generateOtp(email);

    await logEvent(OTP_GENERATED_EVENT, {
      email,
      otpLength: newOtp.length,
      reason: 'resend',
    });

    if (isMountedRef.current) {
      setErrorMessage(null);
      setOtp('');
    }
    startTimer();
  }, [email, startTimer]);

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Enter OTP sent to {email}</Text>
      <Text style={styles.timer}>Time remaining: {remainingSeconds}s</Text>
      <TextInput
        style={styles.input}
        placeholder="OTP"
        keyboardType="numeric"
        maxLength={6}
        value={otp}
        onChangeText={handleChangeOtp}
      />
      {errorMessage ? <Text style={styles.error}>{errorMessage}</Text> : null}
      <View style={styles.buttonContainer}>
        <Button title="Verify" onPress={handleVerifyOtp} />
      </View>
      <View style={styles.buttonContainer}>
        <Button title="Resend OTP" onPress={handleResendOtp} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    justifyContent: 'center',
  },
  label: {
    marginBottom: 8,
  },
  timer: {
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    padding: 8,
    marginBottom: 12,
    borderRadius: 4,
  },
  error: {
    color: 'red',
    marginBottom: 12,
  },
  buttonContainer: {
    marginBottom: 8,
  },
});

