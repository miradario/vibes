import LearningStudentScreen, { LegacyLearningStudentScreen } from "./screens/LearningStudent";
import LearningReservationScreen from "./screens/LearningReservation";
import { useVibesPointsEnabled } from "./src/featureFlags/useVibesPointsEnabled";
import VibesPoints from "./screens/VibesPoints";
import {ExternalCatalogDetailScreen} from "./components/learning/ExternalCatalog";
import Activities, { ClassesTab } from "./screens/Activities";
import MyBookingsHistory from "./screens/MyBookingsHistory";
import { useActivitiesFlags } from "./src/featureFlags/useActivitiesFlags";
import { teacherManagementInApp } from "./src/featureFlags/activities";
import SessionDetailScreen from "./screens/SessionDetail";
import SessionHistoryScreen from "./screens/SessionHistory";
import ClassHistoryScreen from "./screens/ClassHistory";
import ClassBookingDetailScreen from "./screens/ClassBookingDetail";
import ProfessionalDetailScreen from "./screens/ProfessionalDetail";
import {LearningExplore, LearningProfileDetail, LearningActivityDetail, LearningMine, LearningManage, LearningRoster, LearningProfileEditor, LearningActivityEditor} from "./screens/Learning";
import { useMeetPeople } from "./src/queries/meetPeople.queries";
import PastChallenges from "./screens/PastChallenges";
import { getReminderDestination, shouldDeferReminder } from "./src/notifications/reminderNavigation";
import PastEvents from "./screens/PastEvents";
import { checkDeferredLinkOnce, deferredNeedsMainApp, type DeferredDestination } from "./src/deeplinks/deferredLink";
import VibiOverlay from "./components/VibiOverlay";
import FtuxGuide from "./components/ftux/FtuxGuide";
import {
  markFtuxDeferredLinkSettled,
  markFtuxExternalEntry,
  setFtuxPendingExternalProbe,
} from "./src/ftux/entrySignals";
import BootIntroOverlay from "./components/BootIntroOverlay";
import { markBootIntroReady } from "./src/lib/bootIntro";
import { useAuthSession } from "./src/auth/auth.queries";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { startRemoteConfig } from "./src/featureFlags/remoteConfig";
import AppCamera from "./components/AppCamera";
import { useCommunityDeliverySync } from "./src/queries/communityReceipts.queries";
import VerifyEmail from "./screens/VerifyEmail";
import ProfileQuestions from "./screens/ProfileQuestions";
import CommunityGroupChat from "./screens/CommunityGroupChat";
import Vibi from "./screens/Vibi";
/** @format */

import "react-native-url-polyfill/auto";
// Defines the health-challenge background task in global scope (must run at startup).
import "./src/health/healthBackgroundTask";
import { HealthChallengeSync } from "./src/health/HealthChallengeSync";
import React from "react";
import { AppState, Linking, Platform, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { QueryClient, QueryClientProvider, focusManager } from "@tanstack/react-query";
import { NavigationContainer, CommonActions, getStateFromPath } from "@react-navigation/native";
import * as WebBrowser from "expo-web-browser";
import { captureCheckoutReturnUrl } from "./src/sessions/checkoutReturn";
import { createStackNavigator } from "@react-navigation/stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import Toast from "react-native-toast-message";
import { useFonts } from "expo-font";
import { StatusBar } from "expo-status-bar";
import * as SplashScreen from "expo-splash-screen";
import {
  Home,
  Discover,
  Matches,
  Match,
  Connections,
  Profile,
  Welcome,
  Events,
  EditProfile,
  Premium,
  Chat,
  Settings,
  Configuration,
  PreferenceDetail,
  OnboardingOrientation,
  OnboardingInterested,
  OnboardingName,
  OnboardingAge,
  OnboardingCountry,
  OnboardingPhoto,
  OnboardingSpiritualPath,
  VibesOnboardingFlow,
  Login,
  AgeAssurance,
  ResetPassword,
  Signup,
  EventDetail,
  ChallengeDetailScreen,
  EventChat,
  CreateEvent,
  CreateChallenge,
  RestartChallenge,
  Contact,
  Faq,
  TermsConditions,
  Session,
  Startup,
  UpdateGate,
} from "./screens";
import TabBarIcon from "./components/TabBarIcon";
import CustomTabBar from "./components/CustomTabBar";
import VibesMinimalOnboarding from "./src/screens/Onboarding/VibesMinimalOnboarding";
import { I18nProvider, useI18n } from "./src/i18n";
import { PushNotificationsBootstrap } from "./src/notifications/pushNotifications";
import { startAppOpenTracking } from "./src/lib/appOpens";
import { startStoreReviewUsageTracking } from "./src/lib/storeReview";
import { vibesTheme } from "./src/theme/vibesTheme";
import {
  fetchEventFeedItemById,
  type EventType,
} from "./src/queries/events.queries";

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();
// Plain background: the logo lives in the single BootIntroOverlay mounted at the root.
const BootLoading = () => (
  <View style={{ flex: 1, backgroundColor: vibesTheme.colors.background }} />
);
const EntryStack = ({ children, ...props }: React.ComponentProps<typeof Stack.Navigator>) => {
  const { data: session, isLoading } = useAuthSession();
  const [sessionTimedOut, setSessionTimedOut] = React.useState(false);
  React.useEffect(() => {
    if (!isLoading) return;
    const timer = setTimeout(() => setSessionTimedOut(true), 5000);
    return () => clearTimeout(timer);
  }, [isLoading]);
  if (isLoading && !sessionTimedOut) {
    return <BootLoading />;
  }
  return <Stack.Navigator {...props} initialRouteName={session?.user?.id ? "Startup" : "Welcome"}>{children}</Stack.Navigator>;
};
const navigationRef = React.createRef<any>();
const linking = {
  prefixes: [
    "com.gurudevelopers.vibes://",
    "https://vibes.gurudevelopers.dev",
  ],
  config: {
    screens: {
      ResetPassword: "reset-password",
      VerifyEmail: "verify-email",
      EventDetail: "event/:eventId",
      ExternalCatalogDetail: "class/:id",
      LearningActivity: "learning/:id",
      SessionDetail: "session/:id",
      ChallengeDetailScreen: "challenge/:challengeId",
    },
  },
  // A Mercado Pago checkout return uses the same session/:id URL. Don't also push SessionDetail;
  // useSessionCheckout closes the browser and opens Mis reservas.
  getStateFromPath(path: string, options: Parameters<typeof getStateFromPath>[1]) {
    if (captureCheckoutReturnUrl(path)) {
      try { WebBrowser.dismissAuthSession(); } catch { /* already closed */ }
      return undefined;
    }
    return getStateFromPath(path, options);
  },
  subscribe(listener: (url: string) => void) {
    const onReceiveURL = ({ url }: { url: string }) => {
      if (captureCheckoutReturnUrl(url)) {
        // The OS may deliver the return to Linking instead of the auth session; close the Mercado Pago sheet.
        try { WebBrowser.dismissAuthSession(); } catch { /* already closed */ }
        return;
      }
      listener(url);
    };
    const subscription = Linking.addEventListener("url", onReceiveURL);
    return () => subscription.remove();
  },
};
let isNavigationReady = false;
function markBootIntroReadyIfPastStartup() {
  const name = navigationRef.current?.getCurrentRoute()?.name;
  if (name && name !== "Startup") markBootIntroReady(name);
}
let pendingNotificationData: Record<string, unknown> | null = null;
// Deferred deep link (fresh install from a shared link), opened once Startup finishes.
let pendingDeferredDestination: DeferredDestination | null = null;
const deferredLinkCheck = checkDeferredLinkOnce().then((destination) => {
  pendingDeferredDestination = destination;
  // Vibi's onboarding waits for this navigation instead of interrupting it.
  if (destination) markFtuxExternalEntry();
  markFtuxDeferredLinkSettled();
  flushDeferredDestination();
});
setFtuxPendingExternalProbe(() => Boolean(pendingNotificationData || pendingDeferredDestination));
function flushDeferredDestination() {
  const nav = navigationRef.current;
  if (!pendingDeferredDestination || !isNavigationReady || !nav) return;
  // Wait until Startup/UpdateGate reset the stack, and let a tapped notification go first.
  if (pendingNotificationData || shouldDeferReminder(nav.getCurrentRoute()?.name)) return;
  // A session invitation opens after signup/login and onboarding, once the main tabs exist.
  if (deferredNeedsMainApp(pendingDeferredDestination) && !nav.getRootState()?.routes?.some((route: { name: string }) => route.name === "Tab")) return;
  const destination = pendingDeferredDestination;
  pendingDeferredDestination = null;
  nav.dispatch(CommonActions.navigate(destination));
}
void deferredLinkCheck;
let hasHiddenNativeSplash = false;
const FONT_LOAD_TIMEOUT_MS = 3000;
const MIN_NATIVE_SPLASH_MS = Platform.OS === "ios" ? 750 : 500;
const nativeSplashShownAt = Date.now();

void SplashScreen.preventAutoHideAsync().catch(() => {
  console.warn("[boot] failed to prevent native splash auto hide");
  return;
});

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      // "Window focus" = app back to foreground, via focusManager below.
      refetchOnWindowFocus: true,
      refetchOnReconnect: true,
      staleTime: 30_000,
    },
  },
});

// React Native has no window focus events: wire React Query's focusManager
// to AppState so stale queries refetch when the app returns to foreground,
// and intervals pause while backgrounded.
focusManager.setEventListener((handleFocus) => {
  const subscription = AppState.addEventListener("change", (state) => {
    handleFocus(state === "active");
  });
  return () => subscription.remove();
});

const CommunityRuntime = () => {
  useCommunityDeliverySync();
  return null;
};
const AppNavigator = () => {
  const { enabled: meetPeopleEnabled } = useMeetPeople();
  const activities = useActivitiesFlags();
  const vibesPointsEnabled = useVibesPointsEnabled();
  React.useEffect(() => startRemoteConfig(), []);
  React.useEffect(() => startAppOpenTracking(), []);
  React.useEffect(() => startStoreReviewUsageTracking(), []);
  React.useEffect(() => {
    // Opened from a universal link: the onboarding waits until it is done.
    void Linking.getInitialURL()
      .then((url) => {
        if (url) markFtuxExternalEntry();
      })
      .catch(() => {});
    const subscription = Linking.addEventListener("url", () => markFtuxExternalEntry());
    return () => subscription.remove();
  }, []);
  const { t } = useI18n();
  const [vibiRoute, setVibiRoute] = React.useState({ name: "Startup", hasBottomBar: false });
  const syncVibiRoute = React.useCallback(() => {
    const root = navigationRef.current?.getRootState();
    const top = root?.routes[root.index ?? 0];
    const name = navigationRef.current?.getCurrentRoute()?.name ?? "Startup";
    const hasBottomBar = top?.name === "Tab";
    setVibiRoute(current => current.name === name && current.hasBottomBar === hasBottomBar ? current : { name, hasBottomBar });
  }, []);
  const [fontsLoaded, fontError] = useFonts({
    "Inter-Regular": require("@expo-google-fonts/inter/400Regular/Inter_400Regular.ttf"),
    "Inter-Medium": require("@expo-google-fonts/inter/500Medium/Inter_500Medium.ttf"),
    "Inter-SemiBold": require("@expo-google-fonts/inter/600SemiBold/Inter_600SemiBold.ttf"),
    "Inter-Bold": require("@expo-google-fonts/inter/700Bold/Inter_700Bold.ttf"),
    "Inter-ExtraBold": require("@expo-google-fonts/inter/800ExtraBold/Inter_800ExtraBold.ttf"),
  });
  const [fontLoadTimedOut, setFontLoadTimedOut] = React.useState(false);

  React.useEffect(() => {
    console.log("[boot] AppNavigator mounted");
  }, []);

  React.useEffect(() => {
    if (fontsLoaded) {
      console.log("[boot] fonts loaded");
      return;
    }

    if (fontError) {
      console.error("[boot] fonts failed to load", fontError);
      return;
    }

    const timeout = setTimeout(() => {
      console.warn(
        "[boot] fonts load timed out, continuing without custom fonts"
      );
      setFontLoadTimedOut(true);
    }, FONT_LOAD_TIMEOUT_MS);

    return () => {
      clearTimeout(timeout);
    };
  }, [fontError, fontsLoaded]);

  const [introFrameReady, setIntroFrameReady] = React.useState(false);
  const handleIntroFirstFrame = React.useCallback(() => setIntroFrameReady(true), []);
  React.useEffect(() => {
    if (hasHiddenNativeSplash) return;
    // Hide only once the overlay shows the exact splash image, so the handoff is invisible.
    if (!introFrameReady) return;
    if (!fontsLoaded && !fontError && !fontLoadTimedOut) return;

    const elapsedMs = Date.now() - nativeSplashShownAt;
    const remainingMs = Math.max(0, MIN_NATIVE_SPLASH_MS - elapsedMs);
    const hideSplash = () => {
      if (hasHiddenNativeSplash) return;
      hasHiddenNativeSplash = true;
      const totalElapsedMs = Date.now() - nativeSplashShownAt;
      console.log("[boot] hiding native splash", {
        fontsLoaded,
        hasFontError: Boolean(fontError),
        fontLoadTimedOut,
        minSplashMs: MIN_NATIVE_SPLASH_MS,
        totalElapsedMs,
      });
      void SplashScreen.hideAsync().catch((error) => {
        console.warn("[boot] failed to hide native splash", error);
      });
    };

    if (remainingMs > 0) {
      const timeout = setTimeout(hideSplash, remainingMs);
      return () => clearTimeout(timeout);
    }

    hideSplash();
  }, [fontError, fontLoadTimedOut, fontsLoaded, introFrameReady]);

  const fontsReady = Boolean(fontsLoaded || fontError || fontLoadTimedOut);

  const navigateToMessages = () => {
    if (!isNavigationReady || !navigationRef.current) {
      pendingNotificationData = {};
      return;
    }

    navigationRef.current.dispatch(
      CommonActions.navigate({
        name: "Tab",
        params: {
          screen: "Calendar",
          params: { initialSection: "chat" },
        },
      })
    );
  };

  const navigateFromNotification = async (data: Record<string, unknown>) => {
    markFtuxExternalEntry();
    if (!isNavigationReady || !navigationRef.current) {
      pendingNotificationData = data;
      return;
    }

    if (data.type === "connection_request") {
      navigationRef.current.dispatch(CommonActions.navigate({
        name: "Tab", params: { screen: "Discover", params: { incomingRequestKey: Date.now() } },
      }));
      return;
    }

    if (
      data.type === "direct_message" &&
      typeof data.matchId === "string" &&
      typeof data.senderId === "string"
    ) {
      navigationRef.current.dispatch(
        CommonActions.navigate({
          name: "Chat",
          params: {
            matchId: data.matchId,
            otherUserId: data.senderId,
          },
        })
      );
      return;
    }

    const reminderDestination = getReminderDestination(data);
    if (reminderDestination) {
      if (shouldDeferReminder(navigationRef.current.getCurrentRoute()?.name)) {
        pendingNotificationData = data;
        return;
      }
      navigationRef.current.dispatch(CommonActions.navigate(reminderDestination));
      return;
    }

    if (data.type === "event_message" && typeof data.eventId === "string") {
      const eventType: EventType =
        data.eventType === "challenge" ? "challenge" : "event";

      try {
        const event = await fetchEventFeedItemById(data.eventId, eventType);
        if (event) {
          navigationRef.current.dispatch(
            CommonActions.navigate({
              name: "EventChat",
              params: { event },
            })
          );
          return;
        }
      } catch (error) {
        console.warn("[push] failed to resolve event chat notification", error);
      }
    }

    if (Object.keys(data).length === 0) {
      console.warn("[push] notification tap without data, falling back to messages");
    }
    navigateToMessages();
  };

  // The overlay keeps the same position in the tree across boot phases so it never remounts.
  return (
    <View style={{ flex: 1, backgroundColor: vibesTheme.colors.background }}>
    {fontsReady ? (
    <GestureHandlerRootView style={{ flex: 1 }}>
        <CommunityRuntime />
        <StatusBar style="dark" />
        <NavigationContainer
          ref={navigationRef}
          linking={linking}
          onStateChange={() => {
            markBootIntroReadyIfPastStartup();
            syncVibiRoute();
            flushDeferredDestination();
            if (!pendingNotificationData || shouldDeferReminder(navigationRef.current?.getCurrentRoute()?.name)) return;
            const nextData = pendingNotificationData;
            pendingNotificationData = null;
            void navigateFromNotification(nextData);
          }}
          onReady={() => {
            isNavigationReady = true;
            markBootIntroReadyIfPastStartup();
            syncVibiRoute();
            flushDeferredDestination();
            if (!pendingNotificationData) return;
            const nextData = pendingNotificationData;
            pendingNotificationData = null;
            navigateFromNotification(nextData);
          }}
        >
          <HealthChallengeSync />
          <PushNotificationsBootstrap
            navigateFromNotification={navigateFromNotification}
            getCurrentRoute={() =>
              navigationRef.current?.getCurrentRoute() ?? null
            }
          />
          <EntryStack
            screenOptions={{
              gestureDirection: "horizontal",
              cardStyleInterpolator: ({ current, layouts }) => ({
                cardStyle: {
                  transform: [
                    {
                      translateX: current.progress.interpolate({
                        inputRange: [0, 1],
                        outputRange: [layouts.screen.width, 0],
                      }),
                    },
                  ],
                },
              }),
            }}
          >
            <Stack.Screen
              name="Startup"
              component={Startup}
              options={{ headerShown: false, animationEnabled: false }}
            />
            <Stack.Screen
              name="UpdateGate"
              component={UpdateGate}
              options={{
                headerShown: false,
                animationEnabled: true,
                gestureEnabled: false,
              }}
            />
            <Stack.Screen
              name="Welcome"
              component={Welcome}
              options={{
                headerShown: false,
                animationEnabled: true,
                gestureDirection: "vertical",
                transitionSpec: {
                  open: {
                    animation: "timing",
                    config: { duration: 460 },
                  },
                  close: {
                    animation: "timing",
                    config: { duration: 360 },
                  },
                },
                cardStyleInterpolator: ({ current, layouts }) => ({
                  cardStyle: {
                    opacity: current.progress.interpolate({
                      inputRange: [0, 0.25, 1],
                      outputRange: [0, 0.55, 1],
                    }),
                    transform: [
                      {
                        translateY: current.progress.interpolate({
                          inputRange: [0, 1],
                          outputRange: [layouts.screen.height, 0],
                        }),
                      },
                    ],
                  },
                }),
              }}
            />
            <Stack.Screen
              name="Tab"
              options={{
                headerShown: false,
                animationEnabled: true,
                gestureEnabled: false,
                transitionSpec: {
                  open: {
                    animation: "timing",
                    config: { duration: 420 },
                  },
                  close: {
                    animation: "timing",
                    config: { duration: 260 },
                  },
                },
                cardStyleInterpolator: ({ current }) => ({
                  cardStyle: {
                    opacity: current.progress.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, 1],
                    }),
                  },
                }),
              }}
            >
              {() => (
                <View style={{ flex: 1 }}>
                <Tab.Navigator
                  initialRouteName="Home"
                  tabBar={(props) => <CustomTabBar {...props} />}
                >
                  <Tab.Screen
                    name="Home"
                    component={Home}
                    options={{
                      tabBarLabel: t("tabs.home"),
                      tabBarIcon: ({ focused }) => (
                        <TabBarIcon focused={focused} iconName="home" />
                      ),
                    }}
                  />
                  <Tab.Screen
                    name="Flow"
                    component={Events}
                    initialParams={{ section: "challenge" }}
                    options={{
                      tabBarLabel: t("tabs.challenges"),
                      tabBarIcon: ({ focused }) => (
                        <TabBarIcon
                          focused={focused}
                          iconName="trophy-outline"
                        />
                      ),
                    }}
                  />
                  <Tab.Screen
                    name="EventsTab"
                    component={Activities}
                    initialParams={{ section: "event" }}
                    options={{
                      tabBarLabel: "Eventos",
                      tabBarIcon: ({ focused }) => (
                        <TabBarIcon
                          focused={focused}
                          iconName="calendar-outline"
                        />
                      ),
                    }}
                  />
                  {activities.visible ? (
                    <Tab.Screen name="ClassesTab" component={ClassesTab} options={{ tabBarLabel: activities.label }} />
                  ) : null}
                  {meetPeopleEnabled ? (
                  <Tab.Screen
                    name="Discover"
                    component={Discover}
                    options={{
                      tabBarLabel: t("tabs.discover"),
                      tabBarIcon: ({ focused }) => (
                        <TabBarIcon focused={focused} iconName="compass" />
                      ),
                    }}
                  />
                  ) : null}
                  <Tab.Screen
                    name="Calendar"
                    component={Connections}
                    options={{
                      tabBarLabel: t("tabs.connections"),
                      tabBarIcon: ({ focused }) => (
                        <TabBarIcon
                          focused={focused}
                          iconName="chatbubble-ellipses"
                        />
                      ),
                    }}
                  />
                  <Tab.Screen
                    name="Aura"
                    component={Profile}
                    options={{
                      tabBarButton: () => null,
                      tabBarLabel: t("tabs.aura"),
                      tabBarIcon: ({ focused }) => (
                        <TabBarIcon
                          focused={focused}
                          iconName="person-circle"
                        />
                      ),
                    }}
                  />
                </Tab.Navigator>
                </View>
              )}
            </Stack.Screen>
            <Stack.Screen name="ExternalCatalogDetail" component={ExternalCatalogDetailScreen} options={{headerShown:false}} />
            {vibesPointsEnabled ? <Stack.Screen name="VibesPoints" component={VibesPoints} options={{headerShown:false}} /> : null}
            <Stack.Screen name="LearningExplore" component={LearningExplore} options={{headerShown:false}} />
            <Stack.Screen name="LearningProfile" component={LearningProfileDetail} options={{headerShown:false}} />
            <Stack.Screen name="LearningActivity" component={LearningActivityDetail} options={{headerShown:false}} />
            <Stack.Screen name="LearningReservation" component={LearningReservationScreen} options={{headerShown:false}} />
            <Stack.Screen name="LearningMine" component={LearningStudentScreen} options={{headerShown:false}} />
            <Stack.Screen name="LearningLegacyMine" component={LegacyLearningStudentScreen} options={{headerShown:false}} />
            <Stack.Screen name="MyBookingsHistory" component={MyBookingsHistory} options={{headerShown:false}} />
            {/* Teacher management lives in the web portal; in-app editors only behind the build flag. */}
            {teacherManagementInApp ? <Stack.Screen name="LearningManage" component={LearningManage} options={{headerShown:false}} /> : null}
            {teacherManagementInApp ? <Stack.Screen name="LearningRoster" component={LearningRoster} options={{headerShown:false}} /> : null}
            {teacherManagementInApp ? <Stack.Screen name="LearningProfileEditor" component={LearningProfileEditor} options={{headerShown:false}} /> : null}
            {teacherManagementInApp ? <Stack.Screen name="LearningActivityEditor" component={LearningActivityEditor} options={{headerShown:false}} /> : null}
            <Stack.Screen name="SessionDetail" component={SessionDetailScreen} options={{headerShown:false}} />
            <Stack.Screen name="SessionHistory" component={SessionHistoryScreen} options={{headerShown:false}} />
            <Stack.Screen name="ClassHistory" component={ClassHistoryScreen} options={{headerShown:false}} />
            <Stack.Screen name="ClassBookingDetail" component={ClassBookingDetailScreen} options={{headerShown:false}} />
            <Stack.Screen name="ProfessionalDetail" component={ProfessionalDetailScreen} options={{headerShown:false}} />
            <Stack.Screen
              name="Login"
              component={Login}
              options={{ headerShown: false, animationEnabled: true }}
            />
            <Stack.Screen
              name="VerifyEmail"
              component={VerifyEmail}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="ResetPassword"
              component={ResetPassword}
              options={{ headerShown: false, animationEnabled: true }}
            />
            <Stack.Screen
              name="AgeAssurance"
              component={AgeAssurance}
              options={{ headerShown: false, animationEnabled: true }}
            />
            <Stack.Screen
              name="Signup"
              component={Signup}
              options={{ headerShown: false, animationEnabled: true }}
            />
            <Stack.Screen
              name="VibesMinimalOnboarding"
              component={VibesMinimalOnboarding}
              options={{ headerShown: false, animationEnabled: true }}
            />
            <Stack.Screen
              name="VibesOnboardingFlow"
              component={VibesOnboardingFlow}
              options={{ headerShown: false, animationEnabled: true }}
            />
            <Stack.Screen
              name="OnboardingName"
              component={OnboardingName}
              options={{ headerShown: false, animationEnabled: true }}
            />
            <Stack.Screen
              name="OnboardingAge"
              component={OnboardingAge}
              options={{ headerShown: false, animationEnabled: true }}
            />
            <Stack.Screen
              name="OnboardingCountry"
              component={OnboardingCountry}
              options={{ headerShown: false, animationEnabled: true }}
            />
            <Stack.Screen
              name="OnboardingPhoto"
              component={OnboardingPhoto}
              options={{ headerShown: false, animationEnabled: true }}
            />
            <Stack.Screen
              name="OnboardingSpiritualPath"
              component={OnboardingSpiritualPath}
              options={{ headerShown: false, animationEnabled: true }}
            />
            <Stack.Screen
              name="Events"
              component={Events}
              options={{ headerShown: false, animationEnabled: true }}
            />
            <Stack.Screen
              name="EventDetail"
              component={EventDetail}
              options={{ headerShown: false, animationEnabled: true }}
            />
            <Stack.Screen
              name="Vibi"
              component={Vibi}
              options={{
                headerShown: false,
                animationEnabled: false,
                gestureEnabled: false,
                cardStyle: { backgroundColor: "transparent" },
                cardOverlayEnabled: false,
                detachPreviousScreen: false,
              }}
            />
            <Stack.Screen
              name="ChallengeDetailScreen"
              component={ChallengeDetailScreen}
              options={{ headerShown: false, animationEnabled: true }}
            />
            <Stack.Screen
              name="CommunityGroupChat"
              component={CommunityGroupChat}
              options={{ headerShown: false, animationEnabled: true }}
            />
            <Stack.Screen name="PastEvents" component={PastEvents} options={{ headerShown: false }} />
            <Stack.Screen name="PastChallenges" component={PastChallenges} options={{ headerShown: false }} />
            <Stack.Screen
              name="EventChat"
              component={EventChat}
              options={{ headerShown: false, animationEnabled: true }}
            />
            <Stack.Screen
              name="CreateEvent"
              component={CreateEvent}
              options={{ headerShown: false, animationEnabled: true }}
            />
            <Stack.Screen
              name="CreateChallenge"
              component={CreateChallenge}
              options={{ headerShown: false, animationEnabled: true }}
            />
            <Stack.Screen
              name="RestartChallenge"
              component={RestartChallenge}
              options={{ headerShown: false, animationEnabled: true }}
            />
            <Stack.Screen
              name="ProfileQuestions"
              component={ProfileQuestions}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="EditProfile"
              component={EditProfile}
              options={{ headerShown: false, animationEnabled: true }}
            />
            <Stack.Screen
              name="Premium"
              component={Premium}
              options={{ headerShown: false, animationEnabled: true }}
            />
            <Stack.Screen
              name="Chat"
              component={Chat}
              options={{ headerShown: false, animationEnabled: true }}
            />
            <Stack.Screen
              name="Match"
              component={Match}
              options={{ headerShown: false, animationEnabled: true }}
            />
            <Stack.Screen
              name="Settings"
              component={Settings}
              options={{ headerShown: false, animationEnabled: true }}
            />
            <Stack.Screen
              name="Configuration"
              component={Configuration}
              options={{ headerShown: false, animationEnabled: true }}
            />
            <Stack.Screen
              name="PreferenceDetail"
              component={PreferenceDetail}
              options={{ headerShown: false, animationEnabled: true }}
            />
            <Stack.Screen
              name="Contact"
              component={Contact}
              options={{ headerShown: false, animationEnabled: true }}
            />
            <Stack.Screen
              name="Faq"
              component={Faq}
              options={{ headerShown: false, animationEnabled: true }}
            />
            <Stack.Screen
              name="TermsConditions"
              component={TermsConditions}
              options={{ headerShown: false, animationEnabled: true }}
            />
            <Stack.Screen
              name="Session"
              component={Session}
              options={{ headerShown: false, animationEnabled: true }}
            />
            <Stack.Screen
              name="OnboardingOrientation"
              component={OnboardingOrientation}
              options={{ headerShown: false, animationEnabled: true }}
            />
            <Stack.Screen
              name="OnboardingInterested"
              component={OnboardingInterested}
              options={{ headerShown: false, animationEnabled: true }}
            />
          </EntryStack>
        </NavigationContainer>
        <VibiOverlay routeName={vibiRoute.name} hasBottomBar={vibiRoute.hasBottomBar}
          onPress={() => { if (isNavigationReady) navigationRef.current?.navigate("Vibi"); }} />
        <FtuxGuide
          routeName={vibiRoute.name}
          hasBottomBar={vibiRoute.hasBottomBar}
          navigate={(name, params) => {
            if (isNavigationReady) navigationRef.current?.dispatch(CommonActions.navigate({ name, params }));
          }}
        />
        <AppCamera />
        <Toast />
    </GestureHandlerRootView>
    ) : null}
    <BootIntroOverlay onFirstFrameReady={handleIntroFirstFrame} />
    </View>
  );
};

const App = () => (
  <SafeAreaProvider>
    <I18nProvider>
      <QueryClientProvider client={queryClient}>
        <AppNavigator />
      </QueryClientProvider>
    </I18nProvider>
  </SafeAreaProvider>
);

export default App;
