import React, { useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { LoginScreen } from './src/screens/LoginScreen';
import { OtpScreen } from './src/screens/OtpScreen';
import { SessionScreen } from './src/screens/SessionScreen';
import { AuthStackParamList } from './src/types/auth';
import { initializeAnalyticsStorage } from './src/services/analytics';

const Stack = createNativeStackNavigator<AuthStackParamList>();

const App: React.FC = () => {
  useEffect(() => {
    initializeAnalyticsStorage().catch((error) => {
      console.error('Failed to initialize analytics storage:', error);
    });
  }, []);

  return (
    <NavigationContainer>
      <Stack.Navigator>
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="Otp" component={OtpScreen} />
        <Stack.Screen name="Session" component={SessionScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default App;
