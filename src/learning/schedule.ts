import type { LearningSession } from "./types";

export function learningSchedulePreview(sessions: LearningSession[], now = Date.now()) {
  const ordered = sessions.filter(session => Number.isFinite(Date.parse(session.starts_at)) && Number.isFinite(Date.parse(session.ends_at)) && Date.parse(session.ends_at) > now)
    .slice().sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at));
  const preview = ordered.slice(0, 3);
  return { ordered, preview, nextId: ordered.find(session => Date.parse(session.starts_at) >= now)?.id ?? null };
}

const stripDot = (value: string) => value.replace(/\./g, "").trim();
const capitalize = (value: string) => {
  const chars = Array.from(value);
  if (!chars.length) return value;
  return chars[0].toLocaleUpperCase("es-AR") + chars.slice(1).join("").toLocaleLowerCase("es-AR");
};

/** Chip de un encuentro próximo en la zona de la clase: "Vie 4 dic · 19:30". */
export function upcomingMeetingLabel(iso: string, timezone: string) {
  const date = new Date(iso);
  const weekday = capitalize(stripDot(date.toLocaleDateString("es-AR", { weekday: "short", timeZone: timezone })));
  const day = date.toLocaleDateString("es-AR", { day: "numeric", timeZone: timezone });
  const month = stripDot(date.toLocaleDateString("es-AR", { month: "short", timeZone: timezone })).toLocaleLowerCase("es-AR");
  const time = date.toLocaleTimeString("es-AR", { timeZone: timezone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  return `${weekday} ${day} ${month} · ${time}`;
}
