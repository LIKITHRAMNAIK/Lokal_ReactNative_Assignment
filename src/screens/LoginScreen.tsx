import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Button, StyleSheet, TextInput, View, Text } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { AuthStackParamList } from '../types/auth';
import { otpManager } from '../services/otpManager';
import { logEvent, AnalyticsEventName } from '../services/analytics';

type LoginScreenNavigationProp = NativeStackNavigationProp<
  AuthStackParamList,
  'Login'
>;

const OTP_GENERATED_EVENT: AnalyticsEventName = 'OTP_GENERATED';

export const LoginScreen: React.FC = () => {
  const navigation = useNavigation<LoginScreenNavigationProp>();
  const [email, setEmail] = useState<string>('');
  const [generatedOtp, setGeneratedOtp] = useState<string | null>(null);
  const navigateTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (navigateTimeoutRef.current) {
        clearTimeout(navigateTimeoutRef.current);
      }
    };
  }, []);

  const handleChangeEmail = useCallback((value: string) => {
    setEmail(value);
    // Clear OTP display when email changes
    setGeneratedOtp(null);
  }, []);

  const handleSendOtp = useCallback(async () => {
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      Alert.alert('Validation', 'Email is required.');
      return;
    }

    const otp = otpManager.generateOtp(trimmedEmail);

    await logEvent(OTP_GENERATED_EVENT, {
      email: trimmedEmail,
      otpLength: otp.length,
    });

    // Show OTP on screen instead of alert (avoids React Native Web warnings)
    setGeneratedOtp(otp);
    console.log('🔐 OTP Generated:', otp);
    console.log('📧 Email:', trimmedEmail);

    // Navigate after 5 seconds to show OTP (cleanup on unmount)
    if (navigateTimeoutRef.current) clearTimeout(navigateTimeoutRef.current);
    navigateTimeoutRef.current = setTimeout(() => {
      navigateTimeoutRef.current = null;
      navigation.navigate('Otp', { email: trimmedEmail });
    }, 5000);
  }, [email, navigation]);

  return (
    <View style={styles.container}>
      <TextInput
        style={styles.input}
        placeholder="Email"
        autoCapitalize="none"
        keyboardType="email-address"
        value={email}
        onChangeText={handleChangeEmail}
      />
      <Button title="Send OTP" onPress={handleSendOtp} />
      {generatedOtp && (
        <View style={styles.otpContainer}>
          <Text style={styles.otpLabel}>Your OTP (for testing):</Text>
          <Text style={styles.otpCode}>{generatedOtp}</Text>
          <Text style={styles.otpNote}>Navigating to OTP screen in 5 seconds...</Text>
        </View>
      )}
      <Text style={styles.infoNote}>
        Note: Generated OTP will display for 5 seconds on screen, then the verification page opens. You can also see the OTP in the console (F12).
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    justifyContent: 'center',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    padding: 8,
    marginBottom: 12,
    borderRadius: 4,
  },
  otpContainer: {
    marginTop: 20,
    padding: 16,
    backgroundColor: '#f0f0f0',
    borderRadius: 8,
    alignItems: 'center',
  },
  otpLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  otpCode: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#2196F3',
    letterSpacing: 4,
    marginBottom: 8,
  },
  otpNote: {
    fontSize: 12,
    color: '#999',
    fontStyle: 'italic',
  },
  infoNote: {
    marginTop: 20,
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
    fontStyle: 'italic',
    paddingHorizontal: 16,
  },
});

