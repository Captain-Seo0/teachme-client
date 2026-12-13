import { Redirect, SplashScreen, Stack, usePathname, useSegments, type Href } from 'expo-router';
import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';

import { AppFrame } from '@/components/AppFrame';
import { AuthProvider, useAuth } from '@/features/auth/AuthProvider';
import { ProfileStatusOverlay } from '@/features/auth/components/ProfileStatusOverlay';
import { AUTH_SCREENS } from '@/features/auth/constants';
import { PROFILE_FLOW_SCREENS } from '@/features/onboarding/constants';
import { useAppFonts } from '@/hooks/useAppFonts';

SplashScreen.preventAutoHideAsync();

const includes = (list: readonly string[], value: string | undefined) =>
  value !== undefined && list.includes(value);

// Screens that can be opened again from their address alone after a reload or a shared link.
// Lesson setup / live screens are left out: they need state that only lives in memory.
const RESTORABLE_PATHS = [/^\/(teachtok|my)$/, /^\/profile\/[^/]+$/, /^\/dm\/[^/]+$/, /^\/lesson\/report$/];

/** The address the app was opened at, when it is one the user should be sent back to after the splash. */
function restorableHref(href: string): Href | null {
  const path = href.split('?')[0];
  return RESTORABLE_PATHS.some((re) => re.test(path)) ? (href as Href) : null;
}

export default function RootLayout() {
  return (
    <AppFrame>
      <AuthProvider>
        <RootNavigator />
      </AuthProvider>
    </AppFrame>
  );
}

function RootNavigator() {
  const fontsReady = useAppFonts();
  const { session, loading, profileState, splashDone } = useAuth();
  const segments = useSegments() as string[];
  const pathname = usePathname();

  // Every start goes through the splash, so remember where the app was opened (e.g. a reload on
  // /teachtok on the web) and go back there instead of home once signed in.
  const openedAt = useRef<string | null>(null);
  if (openedAt.current === null) {
    openedAt.current =
      Platform.OS === 'web' && typeof window !== 'undefined'
        ? window.location.pathname + window.location.search
        : pathname;
  }

  // The native splash stays up until fonts, the session and (if signed in) the profile are read.
  const ready = fontsReady && !loading;

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  const inOnboarding = segments[0] === '(onboarding)';

  // Once the signed-in app is showing, the opening address has been used (or skipped).
  const inApp = splashDone && profileState === 'ready' && !inOnboarding;
  useEffect(() => {
    if (inApp) openedAt.current = '';
  }, [inApp]);

  if (!ready) return null;

  const screen = segments[1];
  const onSplash = inOnboarding && screen === 'splash';

  // App start -> splash, then:
  //   no session                      -> login
  //   session, no profiles row        -> onboarding (profile -> school -> concern -> welcome)
  //   session, profiles row exists    -> (tabs)
  // A profile makes onboarding "complete", but welcome (and the screens before it, while the
  // profile is being created) are left alone so the user can finish the flow.
  let redirect: Href | null = null;
  if (!splashDone) {
    if (!onSplash) redirect = '/(onboarding)/splash';
  } else if (!session) {
    if (!inOnboarding || !includes(AUTH_SCREENS, screen)) redirect = '/(onboarding)/login';
  } else if (profileState === 'ready') {
    if (inOnboarding && (screen === 'splash' || includes(AUTH_SCREENS, screen))) {
      redirect = restorableHref(openedAt.current ?? '') ?? '/(tabs)';
    }
  } else if (profileState === 'none') {
    if (!inOnboarding || !includes(PROFILE_FLOW_SCREENS, screen)) redirect = '/(onboarding)/profile';
  }
  // profileState 'loading' / 'error': wait; ProfileStatusOverlay covers the screen.

  return (
    <>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(onboarding)" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="lesson" />
      </Stack>
      {redirect ? <Redirect href={redirect} /> : null}
      <ProfileStatusOverlay />
    </>
  );
}
