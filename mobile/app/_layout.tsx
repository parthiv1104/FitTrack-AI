import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack, useRouter, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useEffect } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { COLORS } from "../constants/theme";
import { useAuthStore } from "../store/authStore";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 20_000,
    },
  },
});

function AuthGate({ children }: { children: React.ReactNode }) {
  const { user, isHydrated, isAuthenticated, hydrate } = useAuthStore();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (!isHydrated) return;

    const segs = segments as string[];
    const inAuthGroup = segs[0] === "(auth)";
    const inOnboarding = segs[0] === "(auth)" && segs[1] === "onboarding";
    const isAtRootIndex = segs.length === 0 || segs[0] === "index";

    if (!isAuthenticated) {
      if (!inAuthGroup || inOnboarding) {
        router.replace("/(auth)/login");
      }
      return;
    }

    if (user && !user.profile?.onboarding_completed) {
      if (!inOnboarding) {
        router.replace("/(auth)/onboarding");
      }
      return;
    }

    if (inAuthGroup || isAtRootIndex) {
      router.replace("/(tabs)");
    }
  }, [isHydrated, isAuthenticated, user, segments, router]);

  if (!isHydrated) {
    return (
      <View style={styles.splash}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return <>{children}</>;
}

const headerScreenOptions = {
  headerShown: true,
  headerStyle: { backgroundColor: COLORS.background },
  headerTintColor: COLORS.textPrimary,
  headerTitleStyle: { fontWeight: "700" as const },
};

export default function RootLayout() {
  return (
    <QueryClientProvider client={queryClient}>
      <StatusBar style="light" />
      <AuthGate>
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: COLORS.background },
          }}
        >
          <Stack.Screen name="index" />
          <Stack.Screen name="(auth)" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="profile" options={{ ...headerScreenOptions, title: "Profile & Targets" }} />
          <Stack.Screen name="active-workout" options={{ ...headerScreenOptions, title: "Active Workout" }} />
          <Stack.Screen name="exercise-library" options={{ ...headerScreenOptions, title: "Exercise Library" }} />
          <Stack.Screen name="workout-history" options={{ ...headerScreenOptions, title: "Workout History" }} />
          <Stack.Screen name="workout-detail" options={{ ...headerScreenOptions, title: "Workout Details" }} />
          <Stack.Screen name="food-search" options={{ ...headerScreenOptions, title: "Add Food & Meals" }} />
          <Stack.Screen name="body-measurements" options={{ ...headerScreenOptions, title: "Body Measurements" }} />
          <Stack.Screen name="progress-photos" options={{ ...headerScreenOptions, title: "Progress Photos" }} />
          <Stack.Screen name="settings" options={{ ...headerScreenOptions, title: "Settings & Reminders" }} />
          <Stack.Screen name="subscription" options={{ ...headerScreenOptions, title: "Subscription Plans" }} />
        </Stack>
      </AuthGate>
    </QueryClientProvider>
  );
}

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: "center",
    justifyContent: "center",
  },
});
