import React, { useEffect, useMemo, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { useNavigation, useRoute } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import ScreenContainer from "../components/ScreenContainer";
import SegmentedControl from "../components/ui/SegmentedControl";
import ActivitiesHeader from "../components/activities/ActivitiesHeader";
import MyReservations, { type ExploreRange } from "../components/activities/MyReservations";
import SessionSheet from "../components/sessions/SessionSheet";
import { LearningCreateAction, LearningExplore } from "./Learning";
import { useActivitiesFlags } from "../src/featureFlags/useActivitiesFlags";
import { opensReservations, teacherManagementInApp, type ActivitiesKind } from "../src/featureFlags/activities";
import { useMyBookings, useActivitiesPrefs } from "../src/activities/myBookingsQueries";
import { activeUpcoming, defaultActivitiesView, mineMenuSubtitle, type ActivitiesView, type MyBooking } from "../src/activities/myBookings";
import { useLocalDay } from "../src/hooks/useLocalDay";
import { getBottomTabContentPadding } from "../src/lib/tabBarLayout";
import * as ds from "../src/theme/tokens";

/** Subtítulo de Explorar en el menú. Por ahora Explorar muestra solo clases (Agus, 3/12). */
const EXPLORE_SUBTITLE = "Clases";

type Params = { view?: ActivitiesView; from?: string; to?: string; section?: string; kind?: ActivitiesKind; sessionId?: string } | undefined;

/**
 * Pestaña Actividades (ClassesTab), Prototipo 4: un solo tab sin pestañas internas. El título es el
 * selector entre Mis actividades y Explorar. Abre en Mis actividades si la persona reservó alguna vez y en
 * Explorar si nunca reservó. Mis actividades tiene lista y calendario (Mes / Semana) y recuerda la vista.
 * Explorar muestra por ahora solo las clases (Agus, 3/12): sin selector Clases / Sesiones y sin la
 * lista de sesiones. Las sesiones reservadas siguen en Mis actividades y abren su detalle como
 * bottom sheet (P4.15). `section: "mine"` (Home, checkout, SessionDetail) abre Mis actividades.
 */
export default function ClassesHub() {
  const navigation = useNavigation<any>();
  const params = useRoute().params as Params;
  const insets = useSafeAreaInsets();
  const day = useLocalDay();
  const flags = useActivitiesFlags();
  const { bookings, everBooked: loadedEverBooked, isLoading, learning, sessions, respondSupported, refetch } = useMyBookings();
  const [refreshing, setRefreshing] = useState(false);
  const refresh = () => { setRefreshing(true); void refetch().finally(() => setRefreshing(false)); };
  const { prefs, ready, update } = useActivitiesPrefs();
  const everBooked = prefs.everBooked || loadedEverBooked;
  const [view, setView] = useState<ActivitiesView | null>(null);
  const [range, setRange] = useState<ExploreRange | null>(null);
  const [sheetId, setSheetId] = useState<string | null>(null);
  // `now` se recalcula al cambiar de día o de datos; alcanza para "En 2 h" y la lista de próximas.
  const now = useMemo(() => Date.now(), [day, bookings]);

  useEffect(() => {
    if (loadedEverBooked && !prefs.everBooked) update({ everBooked: true });
  }, [loadedEverBooked, prefs.everBooked, update]);
  // Vista inicial: espera a las preferencias y, si todavía no sabemos si reservó, a los datos.
  useEffect(() => {
    if (view || !ready) return;
    if (everBooked || !isLoading) setView(defaultActivitiesView(everBooked));
  }, [view, ready, everBooked, isLoading]);
  // Deep link / navegación con { view, from, to, kind }, { section: "mine" } o
  // { sessionId } desde Home › Próximas actividades (mismo SessionSheet que Mis reservas).
  useEffect(() => {
    const sessionId = typeof params?.sessionId === "string" && params.sessionId ? params.sessionId : undefined;
    if (opensReservations(params) || sessionId) {
      setView("mine");
      if (sessionId) setSheetId(sessionId);
      navigation.setParams({ section: undefined, sessionId: undefined });
      return;
    }
    if (!params?.view) return;
    setView(params.view);
    if (params.view === "explore" && params.from) setRange({ from: params.from, to: params.to ?? params.from });
  }, [params, navigation]);

  const current = view ?? "explore";
  const pending = activeUpcoming(bookings, now).some(item => item.action);
  const explore = (next?: ExploreRange) => {
    setRange(next ?? null);
    setView("explore");
  };
  const open = (booking: MyBooking) => booking.kind === "session"
    ? setSheetId(booking.target.id)
    : navigation.navigate(booking.target.route, { id: booking.target.id });
  const sheetSession = sheetId ? sessions.find(item => item.id === sheetId) ?? null : null;
  const sheetPhoto = sheetSession ? bookings.find(item => item.target.id === sheetSession.id)?.facilitatorPhotoUrl : null;
  const showToggle = current === "mine" && everBooked;
  const right = current === "explore" ? (flags.clases && teacherManagementInApp ? <LearningCreateAction /> : null) : showToggle ? (
    <SegmentedControl
      variant="compact"
      options={[{ key: "list", label: "Ver lista", icon: "list-outline", iconOnly: true }, { key: "calendar", label: "Ver calendario", icon: "calendar-outline", iconOnly: true }] as const}
      selected={prefs.mineView}
      onChange={mineView => update({ mineView })}
    />
  ) : null;

  return (
    <ScreenContainer style={styles.screen}>
      <View style={styles.header}>
        <ActivitiesHeader
          view={current}
          pending={pending}
          mineSubtitle={mineMenuSubtitle(bookings, everBooked, now)}
          exploreSubtitle={EXPLORE_SUBTITLE}
          onChange={next => { setRange(null); setView(next); }}
          right={right}
        />
      </View>
      {view === null ? null : current === "explore" ? (
        // switcher={null} mantiene el layout P4 (búsqueda, filtros, Esta semana) sin el selector Clases / Sesiones.
        <LearningExplore embedded hideMineLink range={range} switcher={null} />
      ) : (
        <ScrollView refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />} contentContainerStyle={[styles.content, { paddingBottom: getBottomTabContentPadding(insets.bottom, ds.spacing[12]) }]}>
          <MyReservations
            bookings={bookings}
            everBooked={everBooked}
            isLoading={isLoading}
            mineView={prefs.mineView}
            calendarMode={prefs.calendarMode}
            onCalendarModeChange={calendarMode => update({ calendarMode })}
            now={now}
            learningData={learning.data}
            onOpen={open}
            onOpenActivity={id => navigation.navigate("LearningActivity", { id })}
            onExplore={explore}
            onHistory={() => navigation.navigate("MyBookingsHistory")}
          />
        </ScrollView>
      )}
      <SessionSheet session={sheetSession} photoUrl={sheetPhoto} respondSupported={respondSupported} onClose={() => setSheetId(null)} />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: ds.colors.bg.screen },
  header: { paddingHorizontal: ds.spacing[5], paddingTop: ds.spacing[3] },
  content: { paddingHorizontal: ds.spacing[5], paddingTop: ds.spacing[5], gap: ds.spacing[5] },
});
