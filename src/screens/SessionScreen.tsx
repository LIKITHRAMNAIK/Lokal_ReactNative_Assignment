import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Button, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { AuthStackParamList } from '../types/auth';
import { useSessionTimer } from '../hooks/useSessionTimer';
import { logEvent, AnalyticsEventName } from '../services/analytics';

type SessionScreenNavigationProp = NativeStackNavigationProp<
  AuthStackParamList,
  'Session'
>;

const LOGOUT_EVENT: AnalyticsEventName = 'LOGOUT';

export const SessionScreen: React.FC = () => {
  const navigation = useNavigation<SessionScreenNavigationProp>();
  const [isActive, setIsActive] = useState<boolean>(true);
  const [sessionStart] = useState<Date>(() => new Date());

  const { seconds, reset } = useSessionTimer(isActive);

  useEffect(() => {
    return () => {
      // Ensure timer is stopped on unmount
      reset();
    };
  }, [reset]);

  const formattedStartTime = useMemo(() => {
    return sessionStart.toLocaleTimeString();
  }, [sessionStart]);

  const formattedDuration = useMemo(() => {
    const minutes = Math.floor(seconds / 60)
      .toString()
      .padStart(2, '0');
    const remainingSeconds = (seconds % 60).toString().padStart(2, '0');
    return `${minutes}:${remainingSeconds}`;
  }, [seconds]);

  const handleLogout = useCallback(async () => {
    setIsActive(false);
    reset();

    await logEvent(LOGOUT_EVENT, {
      sessionStart: sessionStart.toISOString(),
      durationSeconds: seconds,
    });

    navigation.reset({
      index: 0,
      routes: [{ name: 'Login' }],
    });
  }, [navigation, reset, seconds, sessionStart]);

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Session started at: {formattedStartTime}</Text>
      <Text style={styles.label}>Duration: {formattedDuration}</Text>
      <View style={styles.buttonContainer}>
        <Button title="Logout" onPress={handleLogout} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: 16,
  },
  label: {
    marginBottom: 8,
  },
  buttonContainer: {
    marginTop: 16,
  },
});

