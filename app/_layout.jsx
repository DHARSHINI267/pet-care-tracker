import { Stack } from 'expo-router';
import { useState } from 'react';
import SplashScreen from './SplashScreen';

export default function RootLayout() {
  const [showSplash, setShowSplash] = useState(true);

  if (showSplash) {
    return <SplashScreen onFinish={() => setShowSplash(false)} />;
  }

  return (
    <Stack>
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="PetMeLogin" options={{ headerShown: false }} />
      <Stack.Screen name="PetMeSignup" options={{ headerShown: false }} />
      <Stack.Screen name="UserLogin" options={{ headerShown: false }} />
      <Stack.Screen name="ShopLogin" options={{ headerShown: false }} />
      <Stack.Screen name="UserSignup" options={{ headerShown: false }} />
      <Stack.Screen name="ShopSignup" options={{ headerShown: false }} />
      <Stack.Screen name="AuthSelect" options={{ headerShown: false }} />
      <Stack.Screen name="PetMeUserDashboard" options={{ headerShown: false }} />
      <Stack.Screen name="PetShopOwnerDashboard" options={{ headerShown: false }} />
      <Stack.Screen name="AddPet" options={{ headerShown: false }} />
      {/* other screens */}
    </Stack>
  );
}