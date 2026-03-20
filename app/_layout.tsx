import { QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import React, { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { queryClient } from "@/lib/query-client";
import { useFonts, Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold } from "@expo-google-fonts/inter";
import { StatusBar } from "expo-status-bar";
import Colors from "@/constants/colors";

SplashScreen.preventAutoHideAsync();

function RootLayoutNav() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: Colors.background },
        animation: "slide_from_right",
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen name="admin-login" />
      <Stack.Screen name="admin-dashboard" />
      <Stack.Screen name="admin-masjids" />
      <Stack.Screen name="admin-nikahs" />
      <Stack.Screen name="admin-settings" />
      <Stack.Screen name="masjid-register" />
      <Stack.Screen name="masjid-login" />
      <Stack.Screen name="masjid-dashboard" />
      <Stack.Screen name="nikah-register" />
      <Stack.Screen name="nikah-list" />
      <Stack.Screen name="certificate-search" />
      <Stack.Screen name="certificate/[id]" />
      <Stack.Screen name="masjid-detail/[id]" />
      <Stack.Screen name="admin-edit-nikah" />
      <Stack.Screen name="matrimony" />
      <Stack.Screen name="matrimony-add" />
      <Stack.Screen name="jobs" />
      <Stack.Screen name="job-post" />
      <Stack.Screen name="job-profile-create" />
      <Stack.Screen name="job-profiles" />
      <Stack.Screen name="donate" />
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) return null;

  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <GestureHandlerRootView style={{ flex: 1 }}>
          <KeyboardProvider>
            <StatusBar style="light" />
            <RootLayoutNav />
          </KeyboardProvider>
        </GestureHandlerRootView>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
