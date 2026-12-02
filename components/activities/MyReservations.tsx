import React, { useMemo, useState } from "react";
import { Alert, Linking, StyleSheet, TouchableOpacity, View } from "react-native";
import { Text } from "../Typography";
import Icon from "../Icon";
import IconCircle, { iconCircleIconSize } from "../ui/IconCircle";
import SectionHeader from "../ui/SectionHeader";
import { CardRowSkeleton, SkeletonGroup } from "../ui/Skeleton";
import { buttonLabel, buttonStyle } from "../ui/buttonStyles";
import { cardStyles } from "../ui/surfaceStyles";
import { ActivityCard } from "../learning/LearningUI";
import BookingsCalendar from "./BookingsCalendar";
import { ActionBanner, BookingRow, DayTitle, NextUpCard } from "./BookingRow";
import {
  actionBannerText, activeUpcoming, dayDots, dayKey, fullDayTitle, groupByDay, groupTitle, monthOf, pastBookings,
  upcomingBookings, weekDays, weekRangeText, type CalendarMode, type MineView, type MyBooking,
} from "../../src/activities/myBookings";
import type { LearningData } from "../../src/learning/types";
import { sessionsFor } from "../../src/learning/utils";
import * as ds from "../../src/theme/tokens";

export type ExploreRange = { from: string; to: string };

type Props = {
  bookings: MyBooking[];
  everBooked: boolean;
  isLoading: boolean;
  mineView: MineView;
  calendarMode: CalendarMode;
  onCalendarModeChange: (mode: CalendarMode) => void;
  now: number;
  learningData?: LearningData;
  onOpen: (booking: MyBooking) => void;
  onOpenActivity: (id: string) => void;
  onExplore: (range?: ExploreRange) => void;
  onHistory: () => void;
};

/** Contenido de Mis actividades (P4.1, P4.3, P4.8–P4.12, P4.14): lista o calendario, y sus vacíos. */
export default function MyReservations(props: Props) {
  const { bookings, everBooked, isLoading, mineView, now } = props;
  if (isLoading && !bookings.length) {
    return (
      <SkeletonGroup label="Cargando tus reservas">
        {[0, 1, 2].map(index => <CardRowSkeleton key={index} lines={[{ text: "label", width: "20%" }, { text: "subtitle", width: "60%" }, { text: "bodySmall", width: "80%" }]} pill chevron />)}
      </SkeletonGroup>
    );
  }
  if (!everBooked) return <NeverBooked {...props} />;
  if (mineView === "calendar") return <CalendarView {...props} />;
  return activeUpcoming(bookings, now).length ? <ListView {...props} /> : <NoUpcoming {...props} />;
}

const openDirections = (booking: MyBooking) => {
  const query = [booking.place, booking.address].filter(Boolean).join(", ");
  void Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`)
    .catch(() => Alert.alert("No se pudo abrir el mapa", "Intentá nuevamente más tarde."));
};

/** Grupos por día. En la semana el título no lleva el mes ("Martes 1"); en la lista, el primero sí. */
function Groups({ groups, today, onOpen, withMonth = true }: { groups: { key: string; items: MyBooking[] }[]; today: string; onOpen: (booking: MyBooking) => void; withMonth?: boolean }) {
  return (
    <>
      {groups.map((group, index) => (
        <View key={group.key} style={styles.group}>
          <DayTitle>{groupTitle(group.key, today, index ? groups[index - 1].key : undefined, withMonth)}</DayTitle>
          {group.items.map(item => <BookingRow key={item.id} booking={item} onPress={() => onOpen(item)} />)}
        </View>
      ))}
    </>
  );
}

/** P4.1 / P4.14: aviso, Tu próxima actividad y el resto agrupado por día. */
function ListView({ bookings, now, onOpen }: Props) {
  const today = dayKey(now);
  const next = activeUpcoming(bookings, now)[0];
  const rest = upcomingBookings(bookings, now).filter(item => item.id !== next.id);
  const banner = actionBannerText(bookings, now);
  const hasPlace = !!(next.address || next.place);
  return (
    <>
      {banner ? <ActionBanner text={banner} /> : null}
      <View style={styles.group}>
        <DayTitle>Tu próxima actividad</DayTitle>
        <NextUpCard booking={next} now={now} onOpen={() => onOpen(next)} onDirections={hasPlace ? () => openDirections(next) : undefined} />
      </View>
      <Groups groups={groupByDay(rest)} today={today} onOpen={onOpen} />
    </>
  );
}

function EmptyState({ title, body, action, onAction }: { title: string; body: string; action: string; onAction: () => void }) {
  return (
    <View style={styles.empty}>
      <IconCircle size="lg"><Icon name="star-outline" size={iconCircleIconSize.lg} color={ds.colors.icon.muted} /></IconCircle>
      <Text accessibilityRole="header" style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyBody}>{body}</Text>
      <TouchableOpacity accessibilityRole="button" activeOpacity={ds.opacity.pressed} onPress={onAction} style={[buttonStyle("primary", "md"), styles.emptyAction]}>
        <Text style={buttonLabel("md", "primary")}>{action}</Text>
      </TouchableOpacity>
    </View>
  );
}

/** P4.3: reservó alguna vez pero no tiene próximas. */
function NoUpcoming({ bookings, now, onOpen, onExplore, onHistory }: Props) {
  const previous = pastBookings(bookings, now).slice(0, 2);
  return (
    <>
      <EmptyState
        title="No tenés nada reservado por ahora"
        body="Cuando reserves una clase o una sesión la vas a ver acá, ordenada por día."
        action="Explorar actividades"
        onAction={() => onExplore()}
      />
      {previous.length ? (
        <View style={styles.group}>
          <SectionHeader title="Anteriores" style={styles.sectionHeader} action={{ label: "Ver historial", onPress: onHistory }} />
          {previous.map(item => <BookingRow key={item.id} booking={item} withDay onPress={() => onOpen(item)} />)}
        </View>
      ) : null}
    </>
  );
}

/** P4.8: nunca reservó. Vacío con CTA a Explorar y dos clases de la semana para arrancar. */
function NeverBooked({ now, learningData, onExplore, onOpenActivity }: Props) {
  const suggestions = useMemo(() => {
    if (!learningData) return [];
    const weekEnd = now + 7 * 86400000;
    return learningData.activities
      .filter(activity => activity.status === "published")
      .map(activity => ({ activity, next: sessionsFor(learningData, activity.id).find(session => Date.parse(session.starts_at) > now) }))
      .filter(item => item.next && Date.parse(item.next.starts_at) <= weekEnd)
      .sort((a, b) => Date.parse(a.next!.starts_at) - Date.parse(b.next!.starts_at))
      .slice(0, 2)
      .map(item => item.activity);
  }, [learningData, now]);
  return (
    <>
      <EmptyState
        title="Todavía no tenés reservas"
        body="Explorá clases y sesiones cerca tuyo y reservá la primera. Acá vas a ver tu agenda."
        action="Explorar actividades"
        onAction={() => onExplore()}
      />
      {suggestions.length && learningData ? (
        <View style={styles.group}>
          <SectionHeader title="Para arrancar" style={styles.sectionHeader} action={{ label: "Ver todo", onPress: () => onExplore() }} />
          {suggestions.map(activity => <ActivityCard key={activity.id} activity={activity} data={learningData} compact onPress={() => onOpenActivity(activity.id)} />)}
        </View>
      ) : null}
    </>
  );
}

/** P4.9–P4.12: calendario Mes (día elegido) o Semana (reservas de la semana por día). */
function CalendarView({ bookings, now, calendarMode, onCalendarModeChange, onOpen, onExplore }: Props) {
  const today = dayKey(now);
  const [anchor, setAnchor] = useState(today);
  const [selected, setSelected] = useState(today);
  const byDay = useMemo(() => {
    const map = new Map<string, MyBooking[]>();
    for (const item of bookings) {
      const key = dayKey(item.startsAt, item.timezone);
      map.set(key, [...(map.get(key) ?? []), item]);
    }
    return map;
  }, [bookings]);
  const changeMode = (mode: CalendarMode) => {
    // Mes → Semana: la semana del día elegido. Semana → Mes: el mes de esa semana.
    if (mode === "week") setAnchor(selected);
    onCalendarModeChange(mode);
  };
  const changeAnchor = (key: string) => {
    setAnchor(key);
    if (calendarMode === "month") setSelected(monthOf(key) === monthOf(today) ? today : key);
  };
  const selectedItems = byDay.get(selected) ?? [];
  const week = weekDays(anchor);
  const weekGroups = week.filter(key => byDay.has(key)).map(key => ({ key, items: byDay.get(key)! }));
  const future = (key: string) => key >= today;
  return (
    <>
      <BookingsCalendar
        mode={calendarMode}
        onModeChange={changeMode}
        anchor={anchor}
        onAnchorChange={changeAnchor}
        selected={selected}
        onSelect={setSelected}
        today={today}
        dots={key => dayDots(byDay.get(key) ?? [])}
      />
      {calendarMode === "month" ? (
        <View style={styles.group}>
          <DayTitle>{fullDayTitle(selected)}</DayTitle>
          {selectedItems.length ? selectedItems.map(item => <BookingRow key={item.id} booking={item} onPress={() => onOpen(item)} />) : (
            <View style={[cardStyles.base, styles.emptyCard]}>
              <Text style={styles.emptyCardBody}>No tenés nada reservado este día.</Text>
              {future(selected) ? (
                <TouchableOpacity accessibilityRole="button" activeOpacity={ds.opacity.pressed} onPress={() => onExplore({ from: selected, to: selected })} style={buttonStyle("secondary", "sm")}>
                  <Text style={buttonLabel("sm", "secondary")}>Buscar actividades para ese día</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          )}
        </View>
      ) : weekGroups.length ? (
        <Groups groups={weekGroups} today={today} onOpen={onOpen} withMonth={false} />
      ) : (
        <View style={[cardStyles.base, styles.emptyCard]}>
          <Text style={styles.emptyCardTitle}>No tenés reservas esta semana</Text>
          <Text style={styles.emptyCardHint}>{`Buscá clases y sesiones ${weekRangeText(anchor)}.`}</Text>
          {future(week[6]) ? (
            <TouchableOpacity accessibilityRole="button" activeOpacity={ds.opacity.pressed} onPress={() => onExplore({ from: week[0] < today ? today : week[0], to: week[6] })} style={buttonStyle("secondary", "sm")}>
              <Text style={buttonLabel("sm", "secondary")}>Explorar actividades de esta semana</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  group: { gap: ds.spacing[3] },
  sectionHeader: { minHeight: ds.touchTarget, paddingHorizontal: ds.spacing[4] },
  empty: { alignItems: "center", gap: ds.spacing[3], padding: ds.spacing[6] },
  emptyTitle: { ...ds.textStyles.heading, color: ds.colors.text.primary, textAlign: "center" },
  emptyBody: { ...ds.textStyles.body, color: ds.colors.text.secondary, textAlign: "center" },
  emptyAction: { paddingHorizontal: ds.spacing[8] },
  emptyCard: { borderColor: ds.colors.border.default, padding: ds.spacing[4], gap: ds.spacing[3] },
  emptyCardTitle: { ...ds.textStyles.subtitle, color: ds.colors.text.primary },
  emptyCardHint: { ...ds.textStyles.bodySmall, color: ds.colors.text.secondary },
  emptyCardBody: { ...ds.textStyles.body, color: ds.colors.text.secondary },
});
