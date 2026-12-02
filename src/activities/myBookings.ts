import type { LearningData } from "../learning/types";
import type { ReservationRequest } from "../learning/reservations";
import type { StudioStudentData } from "../learning/studioStudent";
import { studentAgenda } from "../learning/studentAgenda";
import { learningLocality } from "../learning/filters";
import { pastSessions, sessionAwaiting, sessionNeedsStudent, sessionStatusLabel, upcomingSessions, type StudentSession } from "../sessions/sessions";

/**
 * Mis actividades (Actividades · Prototipo 4). Modelo único de reserva del alumno para la lista,
 * el calendario y el historial: clases (portal_student y la agenda legacy) y sesiones
 * (portal_student_sessions), con los estados que requieren acción (confirmar o pagar).
 */
export const ACTIVITIES_TIMEZONE = "America/Argentina/Buenos_Aires";

export type BookingKind = "class" | "session";
export type BookingStatus = "confirmed" | "pending" | "waitlist" | "cancelled";
/** Algo que la persona tiene que hacer: confirmar (sesión propuesta) o pagar. Punto coral. */
export type BookingAction = "confirm" | "pay";

export type MyBooking = {
  id: string;
  kind: BookingKind;
  title: string;
  startsAt: string;
  endsAt?: string;
  timezone: string;
  status: BookingStatus;
  action?: BookingAction;
  /** Lugar (nombre del espacio) y dirección en texto, para la card y "Cómo llegar". */
  place?: string;
  address?: string;
  imageUrl?: string | null;
  facilitatorName?: string;
  facilitatorPhotoUrl?: string | null;
  facilitatorId?: string;
  /** Estado de la sesión tal como lo muestra SessionDetail (p. ej. "Esperando el pago"). */
  statusLabel?: string;
  /** Detalle existente. Las sesiones abren el sheet de detalle (P4.15) desde Mis actividades. */
  target: { route: "LearningActivity" | "ExternalCatalogDetail" | "SessionDetail"; id: string };
};

const placeName = (data: LearningData | undefined, placeId: string | null | undefined) =>
  placeId ? data?.profiles.find(profile => profile.id === placeId)?.name : undefined;

/** Agenda legacy (inscripciones + solicitudes) → MyBooking. */
export function bookingsFromAgenda(data: LearningData, requests: ReservationRequest[]): MyBooking[] {
  return studentAgenda(data, requests).map(meeting => {
    const activity = data.activities.find(item => item.id === meeting.sourceId);
    const external = meeting.sourceId.startsWith("clase_");
    return {
      id: `agenda:${meeting.id}`,
      kind: "class" as const,
      title: meeting.title,
      startsAt: meeting.startsAt,
      endsAt: meeting.endsAt,
      timezone: meeting.timezone,
      status: meeting.status,
      place: placeName(data, activity?.place_id),
      address: meeting.location || undefined,
      imageUrl: activity?.image_url ?? null,
      target: { route: external ? "ExternalCatalogDetail" as const : "LearningActivity" as const, id: meeting.sourceId },
    };
  });
}

/** Reservas de estudio (portal_student) → MyBooking. */
export function bookingsFromStudio(studio: StudioStudentData, data?: LearningData): MyBooking[] {
  return studio.bookings.map(booking => {
    const session = studio.sessions.find(item => item.id === booking.session_id);
    const activity = studio.activities.find(item => item.id === session?.activity_id);
    return {
      id: `studio:${booking.id}`,
      kind: "class" as const,
      title: booking.title,
      startsAt: booking.starts_at,
      endsAt: booking.ends_at,
      timezone: booking.timezone ?? activity?.timezone ?? ACTIVITIES_TIMEZONE,
      status: booking.status,
      place: placeName(data, activity?.place_id) ?? activity?.organizer_name,
      address: activity?.location || undefined,
      imageUrl: activity?.image_url ?? null,
      target: { route: "LearningActivity" as const, id: activity?.id ?? booking.session_id },
    };
  });
}

/**
 * Sesiones del alumno → MyBooking. Entran las próximas (incluye canceladas con pago a resolver) y
 * el historial de `pastSessions`; no entran las pendientes que terminaron sin confirmarse.
 */
export function bookingsFromSessions(sessions: StudentSession[], photos: Record<string, string | null> = {}, now = Date.now()): MyBooking[] {
  const shown = new Map<string, StudentSession>();
  for (const session of [...upcomingSessions(sessions, now), ...pastSessions(sessions, now)]) shown.set(session.id, session);
  for (const session of sessions) if (session.status === "cancelled" && Date.parse(session.ends_at) > now) shown.set(session.id, session);
  return [...shown.values()].map(session => {
    const needs = sessionNeedsStudent(session, now);
    const awaiting = sessionAwaiting(session);
    return {
      id: `session:${session.id}`,
      kind: "session" as const,
      title: session.title?.trim() || "Sesión",
      startsAt: session.starts_at,
      endsAt: session.ends_at,
      timezone: ACTIVITIES_TIMEZONE,
      status: session.status,
      action: needs ?? undefined,
      place: session.location || undefined,
      facilitatorName: session.organizer_name || undefined,
      facilitatorId: session.organizer_id,
      facilitatorPhotoUrl: photos[session.organizer_id] ?? null,
      statusLabel: session.status === "pending" && awaiting !== "student" ? sessionStatusLabel(session) : undefined,
      target: { route: "SessionDetail" as const, id: session.id },
    };
  });
}

export function sortBookings(bookings: MyBooking[]) {
  return bookings.filter(item => Number.isFinite(Date.parse(item.startsAt))).sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
}

export const isPastBooking = (booking: MyBooking, now = Date.now()) => Date.parse(booking.endsAt ?? booking.startsAt) <= now;
/** Próximas: no terminaron todavía. Incluye canceladas (se muestran tachadas en la lista y el calendario). */
export const upcomingBookings = (bookings: MyBooking[], now = Date.now()) => bookings.filter(item => !isPastBooking(item, now));
/** Próximas activas (no canceladas): cuentan para "N próximas" y para Tu próxima actividad. */
export const activeUpcoming = (bookings: MyBooking[], now = Date.now()) => upcomingBookings(bookings, now).filter(item => item.status !== "cancelled");
/** Anteriores: más recientes primero, sin depender del orden de entrada. */
export const pastBookings = (bookings: MyBooking[], now = Date.now()) =>
  sortBookings(bookings.filter(item => isPastBooking(item, now))).reverse();
export const pendingActions = (bookings: MyBooking[], action: BookingAction, now = Date.now()) =>
  activeUpcoming(bookings, now).filter(item => item.action === action).length;

/** Banner de Mis actividades (P4.1 / P4.14). Pagar tiene prioridad sobre confirmar. */
export function actionBannerText(bookings: MyBooking[], now = Date.now()) {
  const pay = pendingActions(bookings, "pay", now);
  if (pay) return `Tenés ${pay} ${pay === 1 ? "sesión pendiente" : "sesiones pendientes"} de pago.`;
  const confirm = pendingActions(bookings, "confirm", now);
  if (confirm) return `Tenés ${confirm} ${confirm === 1 ? "sesión" : "sesiones"} para confirmar.`;
  return null;
}

/** Subtítulo de "Mis actividades" en el menú del título (P4.2 / P4.5). */
export function mineMenuSubtitle(bookings: MyBooking[], everBooked: boolean, now = Date.now()) {
  if (!everBooked) return "Todavía no tenés reservas";
  const upcoming = activeUpcoming(bookings, now).length;
  const actions = activeUpcoming(bookings, now).filter(item => item.action).length;
  const base = upcoming ? `${upcoming} ${upcoming === 1 ? "próxima" : "próximas"}` : "Sin reservas próximas";
  return actions ? `${base} · ${actions} para confirmar` : base;
}

/** Tags de una fila (P4 leyenda): tipo (info) + estado. */
export function bookingTags(booking: MyBooking): { label: string; tone: "info" | "neutral" | "warning" }[] {
  const tags: { label: string; tone: "info" | "neutral" | "warning" }[] = [{ label: booking.kind === "session" ? "Sesión" : "Clase", tone: "info" }];
  if (booking.status === "cancelled") tags.push({ label: "Cancelada", tone: "neutral" });
  else if (booking.action === "pay") tags.push({ label: "Pago pendiente", tone: "warning" });
  else if (booking.action === "confirm") tags.push({ label: "Te toca confirmar", tone: "info" });
  else if (booking.status === "waitlist") tags.push({ label: "Lista de espera", tone: "info" });
  else if (booking.status === "pending") tags.push({ label: booking.statusLabel ?? (booking.kind === "session" ? "Esperando confirmación del facilitador" : "Pendiente de confirmación"), tone: "info" });
  return tags;
}

export type DotKind = "class" | "session" | "action" | "cancelled";
/** Puntos de un día del calendario, en el orden de la leyenda y sin repetir. */
export function dayDots(bookings: MyBooking[]): DotKind[] {
  const kinds = new Set<DotKind>();
  for (const item of bookings) {
    if (item.status === "cancelled") kinds.add("cancelled");
    else {
      kinds.add(item.kind);
      if (item.action) kinds.add("action");
    }
  }
  return (["class", "session", "action", "cancelled"] as const).filter(kind => kinds.has(kind));
}

// ---- Fechas (siempre en hora de Buenos Aires) ----

const parts = (iso: string | number, timezone = ACTIVITIES_TIMEZONE) => Object.fromEntries(
  new Intl.DateTimeFormat("en-CA", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
    .formatToParts(new Date(iso)).map(part => [part.type, part.value]),
);
/** `YYYY-MM-DD` del día en Buenos Aires. */
export const dayKey = (iso: string | number, timezone = ACTIVITIES_TIMEZONE) => { const p = parts(iso, timezone); return `${p.year}-${p.month}-${p.day}`; };
export const timeLabel = (iso: string, timezone = ACTIVITIES_TIMEZONE) => { const p = parts(iso, timezone); return `${p.hour}:${p.minute}`; };

/** Fecha de calendario (sin hora) a partir de `YYYY-MM-DD`, al mediodía UTC para operar sin saltos de zona. */
const keyDate = (key: string) => new Date(`${key}T12:00:00Z`);
const keyOf = (date: Date) => date.toISOString().slice(0, 10);
export const addDays = (key: string, days: number) => { const date = keyDate(key); date.setUTCDate(date.getUTCDate() + days); return keyOf(date); };
/** Lunes de la semana del día dado (semana L–D). */
export const weekStart = (key: string) => addDays(key, -((keyDate(key).getUTCDay() + 6) % 7));
export const weekDays = (key: string) => Array.from({ length: 7 }, (_, index) => addDays(weekStart(key), index));
export const monthOf = (key: string) => key.slice(0, 7);
export const addMonths = (month: string, delta: number) => {
  const [year, m] = month.split("-").map(Number);
  const date = new Date(Date.UTC(year, m - 1 + delta, 1, 12));
  return keyOf(date).slice(0, 7);
};
/** Grilla L–D del mes: semanas completas, con los días del mes anterior/siguiente. */
export function monthGrid(month: string) {
  const first = `${month}-01`;
  const start = weekStart(first);
  const weeks: string[][] = [];
  for (let cursor = start; monthOf(cursor) <= month || weeks.length === 0; cursor = addDays(cursor, 7)) {
    if (monthOf(cursor) > month) break;
    weeks.push(Array.from({ length: 7 }, (_, index) => addDays(cursor, index)));
  }
  return weeks;
}

const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const WEEKDAYS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const SHORT_WEEKDAYS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
export const WEEKDAY_INITIALS = ["L", "M", "X", "J", "V", "S", "D"];
const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const dayNumber = (key: string) => Number(key.slice(8, 10));
const weekday = (key: string) => WEEKDAYS[keyDate(key).getUTCDay()];
const monthName = (key: string) => MONTHS[Number(key.slice(5, 7)) - 1];

/** "Diciembre 2026". */
export const monthTitle = (month: string) => `${capitalize(MONTHS[Number(month.slice(5, 7)) - 1])} ${month.slice(0, 4)}`;
/** "Sep 2026": título del mes en pantallas angostas (Layla 1/12). */
export const monthShortTitle = (month: string) => `${capitalize(MONTHS[Number(month.slice(5, 7)) - 1].slice(0, 3))} ${month.slice(0, 4)}`;
/** "30 nov – 6 dic" / "21 – 27 dic". */
export function weekTitle(key: string) {
  const days = weekDays(key);
  const [from, to] = [days[0], days[6]];
  const short = (day: string) => monthName(day).slice(0, 3);
  return monthOf(from) === monthOf(to) ? `${dayNumber(from)} – ${dayNumber(to)} ${short(to)}` : `${dayNumber(from)} ${short(from)} – ${dayNumber(to)} ${short(to)}`;
}
/** "entre el 21 y el 27 de diciembre" (P4.12). */
export function weekRangeText(key: string) {
  const days = weekDays(key);
  const [from, to] = [days[0], days[6]];
  return monthOf(from) === monthOf(to)
    ? `entre el ${dayNumber(from)} y el ${dayNumber(to)} de ${monthName(to)}`
    : `entre el ${dayNumber(from)} de ${monthName(from)} y el ${dayNumber(to)} de ${monthName(to)}`;
}
/** "Jueves 10 de diciembre" (título de día con mes). */
export const fullDayTitle = (key: string) => `${capitalize(weekday(key))} ${dayNumber(key)} de ${monthName(key)}`;
/**
 * Título de un grupo de la lista (P4.1 / P4.11): "Hoy · lunes 30", "Martes 1 de diciembre" en el
 * primer grupo o al cambiar de mes, y "Miércoles 2" en los siguientes. En la semana, sin mes.
 */
export function groupTitle(key: string, today: string, previous?: string, withMonth = true) {
  if (key === today) return `Hoy · ${weekday(key)} ${dayNumber(key)}`;
  if (withMonth && (!previous || monthOf(previous) !== monthOf(key))) return fullDayTitle(key);
  return `${capitalize(weekday(key))} ${dayNumber(key)}`;
}
/** "Sáb 21 nov" (filas del historial, P4.3). */
export const shortDayLabel = (key: string) => `${SHORT_WEEKDAYS[keyDate(key).getUTCDay()]} ${dayNumber(key)} ${monthName(key).slice(0, 3)}`;

export function durationLabel(booking: MyBooking) {
  if (!booking.endsAt) return undefined;
  const minutes = Math.round((Date.parse(booking.endsAt) - Date.parse(booking.startsAt)) / 60000);
  return minutes > 0 ? `${minutes} min` : undefined;
}
/** "Hoy · 18:00 a 19:00" / "Mañana · …" / "Miércoles 2 · …" (Tu próxima actividad). */
export function nextUpWhen(booking: MyBooking, now = Date.now()) {
  const key = dayKey(booking.startsAt, booking.timezone);
  const today = dayKey(now, booking.timezone);
  const day = key === today ? "Hoy" : key === addDays(today, 1) ? "Mañana" : `${capitalize(weekday(key))} ${dayNumber(key)}`;
  const time = `${timeLabel(booking.startsAt, booking.timezone)}${booking.endsAt ? ` a ${timeLabel(booking.endsAt, booking.timezone)}` : ""}`;
  return `${day} · ${time}`;
}
/** "En 2 h" / "En 25 min" / "Ahora" / "Mañana" / "En 3 días". */
export function relativeStart(booking: MyBooking, now = Date.now()) {
  const minutes = Math.round((Date.parse(booking.startsAt) - now) / 60000);
  if (minutes <= 0) return "Ahora";
  if (minutes < 60) return `En ${minutes} min`;
  const key = dayKey(booking.startsAt, booking.timezone);
  const today = dayKey(now, booking.timezone);
  if (key === today) return `En ${Math.round(minutes / 60)} h`;
  if (key === addDays(today, 1)) return "Mañana";
  const days = Math.round((keyDate(key).getTime() - keyDate(today).getTime()) / 86400000);
  return `En ${days} días`;
}
/**
 * Detalle de una fila en dos partes: `lead` (día y el nombre del facilitador) y `place` (lugar · localidad).
 * En sesiones, BookingRow muestra el nombre y, debajo, `place` en hasta 2 líneas (Figma P4.1, Layla 2/12).
 */
export function bookingDetailParts(booking: MyBooking, withDay = false) {
  const locality = booking.address ? learningLocality(booking.address) : "";
  const where = [booking.place, locality && locality !== booking.place ? locality : ""].filter(Boolean).join(" · ") || booking.address || "";
  const who = booking.kind === "session" && booking.facilitatorName ? booking.facilitatorName : "";
  const day = withDay ? shortDayLabel(dayKey(booking.startsAt, booking.timezone)) : "";
  return { lead: [day, who].filter(Boolean).join(" · "), place: withDay ? booking.place ?? where : where };
}

export function bookingDetail(booking: MyBooking, withDay = false) {
  const { lead, place } = bookingDetailParts(booking, withDay);
  return [lead, place].filter(Boolean).join(" · ");
}

/** Agrupa por día de Buenos Aires, manteniendo el orden de entrada. */
export function groupByDay(bookings: MyBooking[]) {
  const groups: { key: string; items: MyBooking[] }[] = [];
  for (const item of bookings) {
    const key = dayKey(item.startsAt, item.timezone);
    const group = groups.find(entry => entry.key === key);
    if (group) group.items.push(item); else groups.push({ key, items: [item] });
  }
  return groups;
}

export type MineView = "list" | "calendar";
export type CalendarMode = "month" | "week";
export type ActivitiesView = "mine" | "explore";
/** Vista por defecto (decisión Agus 30/11): Mis actividades si reservó alguna vez; si no, Explorar. */
export const defaultActivitiesView = (everBooked: boolean): ActivitiesView => everBooked ? "mine" : "explore";
