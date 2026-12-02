import React from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { Text } from "../Typography";
import Icon from "../Icon";
import Avatar from "../Avatar";
import SectionHeader from "../ui/SectionHeader";
import Tag from "../ui/Tag";
import { cardStyles } from "../ui/surfaceStyles";
import { useActivitiesFlags } from "../../src/featureFlags/useActivitiesFlags";
import { useCheckoutProcessing, useOrganizerProfilePhoto, useStudentSessions } from "../../src/sessions/sessionsQueries";
import { CHECKOUT_PROCESSING_LABEL } from "../../src/sessions/checkoutReturn";
import { useStudioStudentQuery } from "../../src/learning/studioStudentQueries";
import type { StudioBooking, StudioStudentData } from "../../src/learning/studioStudent";
import { homeActivities, homeActivitiesNotice } from "../../src/sessions/homeActivities";
import { SESSION_TIMEZONE, sessionNeedsStudent, sessionWhen, type StudentSession } from "../../src/sessions/sessions";
import * as ds from "../../src/theme/tokens";

/**
 * Home "Próximas actividades": next class and next session, plus a highlighted notice when
 * sessions wait for the student's confirmation or payment. Renders nothing without flags or data.
 */
export default function UpcomingActivities() {
  const nav = useNavigation<any>();
  const flags = useActivitiesFlags();
  const sessions = useStudentSessions();
  const classes = useStudioStudentQuery();
  if (!flags.visible) return null;
  const data = homeActivities(flags.sesiones ? sessions.data?.sessions ?? [] : [], flags.clases ? classes.data?.bookings ?? [] : []);
  const notice = homeActivitiesNotice(data.toConfirm, data.toPay);
  if (!data.nextClass && !data.nextSession && !notice) return null;
  const openMine = () => nav.navigate("Tab", { screen: "ClassesTab", params: { section: "mine" } });
  return (
    <View style={s.section}>
      <SectionHeader title="Próximas actividades" onPress={openMine} accessibilityLabel="Ver mis actividades" />
      {notice ? (
        <TouchableOpacity accessibilityRole="button" accessibilityLabel={`${notice} Ver mis actividades`} activeOpacity={ds.opacity.pressed} onPress={openMine} style={[cardStyles.accent, cardStyles.padding, s.row]}>
          <Icon name="alert-circle-outline" size={ds.iconSize.md} color={ds.colors.icon.default} />
          <Text style={s.notice}>{notice}</Text>
          <Icon name="chevron-forward" size={ds.iconSize.md} color={ds.colors.icon.muted} />
        </TouchableOpacity>
      ) : null}
      {data.nextClass ? (
        <ClassActivityRow
          title={data.nextClass.title}
          facilitatorName={classFacilitatorName(classes.data, data.nextClass)}
          startsAt={data.nextClass.starts_at}
          endsAt={data.nextClass.ends_at}
          timezone={data.nextClass.timezone}
          onPress={() => nav.navigate("ClassBookingDetail", { id: data.nextClass!.id })}
        />
      ) : null}
      {data.nextSession ? (
        <SessionActivityRow session={data.nextSession} onPress={() => nav.navigate("Tab", { screen: "ClassesTab", params: { section: "mine", sessionId: data.nextSession!.id } })} />
      ) : null}
    </View>
  );
}

function classFacilitatorName(studio: StudioStudentData | undefined, booking: StudioBooking) {
  if (!studio) return undefined;
  const session = studio.sessions.find(item => item.id === booking.session_id);
  const activity = studio.activities.find(item => item.id === session?.activity_id)
    ?? studio.activities.find(item => item.organizer_id === booking.organizer_id);
  const fromActivity = activity?.organizer_name?.trim();
  if (fromActivity) return fromActivity;
  return studio.routines.find(item => item.organizer_id === booking.organizer_id)?.organizer_name?.trim() || undefined;
}

function SessionActivityRow({ session, onPress }: { session: StudentSession; onPress: () => void }) {
  const photo = useOrganizerProfilePhoto(session.organizer_id);
  const checkoutProgress = useCheckoutProcessing(session.order_id);
  const needsPay = sessionNeedsStudent(session) === "pay";
  const when = sessionWhen(session);
  const title = session.title?.trim() || "Sesión";
  const name = session.organizer_name?.trim();
  const paymentTag = checkoutProgress.isProcessing ? CHECKOUT_PROCESSING_LABEL : needsPay ? "Pago pendiente" : null;
  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={`Ver ${title}${name ? `, ${name}` : ""}, ${when}${paymentTag ? `, ${paymentTag}` : ""}`}
      activeOpacity={ds.opacity.pressed}
      onPress={onPress}
      style={s.compactCard}
    >
      <Avatar uri={photo.data} size={ds.componentSize.cardThumb} shape="rounded" borderRadius={ds.radii.md} style={s.photo} />
      <View style={s.copy}>
        <Text style={s.title} numberOfLines={2}>{title}</Text>
        {name ? <Text style={s.meta} numberOfLines={1}>{name}</Text> : null}
        <Text style={s.meta}>{when}</Text>
        {paymentTag ? <View style={s.tags}><Tag label={paymentTag} /></View> : null}
      </View>
    </TouchableOpacity>
  );
}

function ClassActivityRow({
  title,
  facilitatorName,
  startsAt,
  endsAt,
  timezone,
  onPress,
}: {
  title: string;
  facilitatorName?: string;
  startsAt: string;
  endsAt: string;
  timezone?: string;
  onPress: () => void;
}) {
  const tz = timezone ?? SESSION_TIMEZONE;
  const day = new Date(startsAt).toLocaleDateString("es-AR", { timeZone: tz, weekday: "long", day: "numeric", month: "long" });
  const start = new Date(startsAt).toLocaleTimeString("es-AR", { timeZone: tz, hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  const end = new Date(endsAt).toLocaleTimeString("es-AR", { timeZone: tz, hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  const when = `${day} · ${start}–${end}`;
  const who = facilitatorName?.trim();
  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={`Ver clase ${title}${who ? `, ${who}` : ""}, ${when}`}
      activeOpacity={ds.opacity.pressed}
      onPress={onPress}
      style={s.compactCard}
    >
      <View style={s.photoFallback}>
        <Icon name="calendar-outline" size={ds.iconSize.md} color={ds.colors.icon.default} />
      </View>
      <View style={s.copy}>
        <Text style={s.title} numberOfLines={2}>{title}</Text>
        {who ? <Text style={s.meta} numberOfLines={1}>{who}</Text> : null}
        <Text style={s.meta}>{when}</Text>
      </View>
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  section: { gap: ds.spacing[3], marginBottom: ds.spacing[6] },
  row: { flexDirection: "row", alignItems: "center", gap: ds.spacing[3] },
  compactCard: { ...cardStyles.base, width: "100%", flexDirection: "row", alignItems: "center", gap: ds.spacing[3], ...cardStyles.paddingCompact },
  photo: { width: ds.componentSize.cardThumb, height: ds.componentSize.cardThumb, borderRadius: ds.radii.md, overflow: "hidden" },
  photoFallback: {
    width: ds.componentSize.cardThumb,
    height: ds.componentSize.cardThumb,
    borderRadius: ds.radii.md,
    backgroundColor: ds.colors.bg.subtle,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  copy: { flex: 1, minWidth: 0, gap: ds.spacing[1] },
  title: { ...ds.textStyles.subtitle, color: ds.colors.text.primary },
  meta: { ...ds.textStyles.bodySmall, color: ds.colors.text.secondary },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: ds.spacing[1], marginTop: ds.spacing[1] },
  notice: { ...ds.textStyles.body, color: ds.colors.text.primary, flex: 1 },
});
