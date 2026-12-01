import { useCallback, useEffect, useMemo, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useAuthSession } from "../auth/auth.queries";
import { useLearningData } from "../learning/queries";
import { useReservationRequests } from "../learning/reservationQueries";
import { studioStudentEnabled } from "../learning/studioStudent";
import { useStudioStudentQuery } from "../learning/studioStudentQueries";
import { bookingsFromAgenda, bookingsFromStudio, sortBookings, type CalendarMode, type MineView, type MyBooking } from "./myBookings";

/**
 * Reservas del alumno para Actividades (P4): clases de portal_student (si está habilitado) y la
 * agenda legacy (inscripciones + solicitudes). `everBooked` = tuvo alguna clase o sesión, aunque
 * se haya cancelado; decide si Actividades abre en Mis reservas o en Explorar.
 */
export function useMyBookings() {
  const learning = useLearningData();
  const requests = useReservationRequests();
  const studio = useStudioStudentQuery();
  const bookings = useMemo<MyBooking[]>(() => sortBookings([
    ...(learning.data ? bookingsFromAgenda(learning.data, requests.data ?? []) : []),
    ...(studioStudentEnabled && studio.data ? bookingsFromStudio(studio.data, learning.data) : []),
  ]), [learning.data, requests.data, studio.data]);
  const everBooked = bookings.length > 0 || !!learning.data?.enrollments.length || !!requests.data?.length
    || (studioStudentEnabled && !!(studio.data?.bookings.length || studio.data?.legacy_enrollments.length));
  const isLoading = learning.isLoading || requests.isLoading || (studioStudentEnabled && studio.isLoading);
  const isError = !learning.data && learning.isError;
  const refetch = useCallback(() => Promise.all([learning.refetch(), requests.refetch(), studioStudentEnabled ? studio.refetch() : null]), [learning, requests, studio]);
  return { bookings, everBooked, isLoading, isError, refetch, learning };
}

type ActivitiesPrefs = { mineView: MineView; calendarMode: CalendarMode; everBooked: boolean };
const DEFAULT_PREFS: ActivitiesPrefs = { mineView: "list", calendarMode: "month", everBooked: false };
const prefsKey = (userId: string) => `activities:prefs:${userId}`;

/**
 * Preferencias por usuario (P4): última vista de Mis reservas (lista/calendario), Mes/Semana y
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
