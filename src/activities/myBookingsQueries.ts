import { useCallback, useEffect, useMemo, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "../lib/supabase";
import { useStudentSessions } from "../sessions/sessionsQueries";
import { useSesionesEnabled } from "../featureFlags/useSesionesEnabled";
import { useAuthSession } from "../auth/auth.queries";
import { useLearningData } from "../learning/queries";
import { useReservationRequests } from "../learning/reservationQueries";
import { useClasesEnabled } from "../featureFlags/useClasesEnabled";
import { useStudioStudentQuery } from "../learning/studioStudentQueries";
import { bookingsFromAgenda, bookingsFromSessions, bookingsFromStudio, sortBookings, type CalendarMode, type MineView, type MyBooking } from "./myBookings";

/** Fotos de los facilitadores de las sesiones (`learning_profiles.image_url`), en una sola consulta. */
function useFacilitatorPhotos(ids: string[]) {
  const key = [...new Set(ids)].sort();
  return useQuery({
    queryKey: ["sessions", "organizer-photos", key] as const,
    enabled: key.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase.from("learning_profiles").select("id,image_url").in("id", key);
      if (error) throw error;
      return Object.fromEntries((data ?? []).map((row: { id: string; image_url: string | null }) => [row.id, row.image_url])) as Record<string, string | null>;
    },
    staleTime: 5 * 60_000,
    retry: 1,
  });
}

/**
 * Reservas del alumno para Actividades (P4): clases de portal_student (flag `clases`), la
 * agenda legacy (inscripciones + solicitudes) y sesiones (flag `sesiones`). `everBooked` = tuvo
 * alguna clase o sesión, aunque se haya cancelado; decide si abre en Mis actividades o en Explorar.
 */
export function useMyBookings() {
  const learning = useLearningData();
  const requests = useReservationRequests();
  const studio = useStudioStudentQuery();
  const studioStudentEnabled = useClasesEnabled();
  const sesiones = useSesionesEnabled();
  const sessions = useStudentSessions();
  const sessionList = useMemo(() => (sesiones ? sessions.data?.sessions ?? [] : []), [sesiones, sessions.data]);
  const photos = useFacilitatorPhotos(sessionList.map(item => item.organizer_id).filter(Boolean));
  const bookings = useMemo<MyBooking[]>(() => sortBookings([
    ...(learning.data ? bookingsFromAgenda(learning.data, requests.data ?? []) : []),
    ...(studioStudentEnabled && studio.data ? bookingsFromStudio(studio.data, learning.data) : []),
    ...bookingsFromSessions(sessionList, photos.data ?? {}),
  ]), [learning.data, requests.data, studio.data, sessionList, photos.data]);
  const everBooked = bookings.length > 0 || !!learning.data?.enrollments.length || !!requests.data?.length || sessionList.length > 0
    || (studioStudentEnabled && !!(studio.data?.bookings.length || studio.data?.legacy_enrollments.length));
  const isLoading = learning.isLoading || requests.isLoading || (studioStudentEnabled && studio.isLoading) || (sesiones && sessions.isLoading);
  const isError = !learning.data && learning.isError;
  const refetch = useCallback(() => Promise.all([learning.refetch(), requests.refetch(), studioStudentEnabled ? studio.refetch() : null, sesiones ? sessions.refetch() : null]), [learning, requests, studio, studioStudentEnabled, sesiones, sessions]);
  return { bookings, everBooked, isLoading, isError, refetch, learning, sessions: sessionList, respondSupported: sessions.data?.respondSupported ?? false };
}

type ActivitiesPrefs = { mineView: MineView; calendarMode: CalendarMode; everBooked: boolean };
const DEFAULT_PREFS: ActivitiesPrefs = { mineView: "list", calendarMode: "month", everBooked: false };
const prefsKey = (userId: string) => `activities:prefs:${userId}`;

/**
 * Preferencias por usuario (P4): última vista de Mis actividades (lista/calendario), Mes/Semana y
 * "reservó alguna vez" (una vez true queda fijo, para no saltar de vista mientras carga).
 * `ready` = ya se leyó AsyncStorage.
 */
export function useActivitiesPrefs() {
  const { data: session } = useAuthSession();
  const userId = session?.user.id;
  const [prefs, setPrefs] = useState<ActivitiesPrefs>(DEFAULT_PREFS);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let active = true;
    setReady(false);
    if (!userId) { setPrefs(DEFAULT_PREFS); return; }
    AsyncStorage.getItem(prefsKey(userId))
      .then(raw => { if (active) setPrefs({ ...DEFAULT_PREFS, ...(raw ? JSON.parse(raw) as Partial<ActivitiesPrefs> : {}) }); })
      .catch(() => { if (active) setPrefs(DEFAULT_PREFS); })
      .finally(() => { if (active) setReady(true); });
    return () => { active = false; };
  }, [userId]);
  const update = useCallback((patch: Partial<ActivitiesPrefs>) => {
    setPrefs(previous => {
      const next = { ...previous, ...patch };
      if (userId) void AsyncStorage.setItem(prefsKey(userId), JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, [userId]);
  return { prefs, ready, update };
}
