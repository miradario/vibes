import React from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { Text } from "../Typography";
import Icon from "../Icon";
import Avatar from "../Avatar";
import Tag from "../ui/Tag";
import ThumbImage, { InitialThumb } from "../ui/ThumbImage";
import { buttonLabel, buttonStyle } from "../ui/buttonStyles";
import { bannerStyles, cardStyles } from "../ui/surfaceStyles";
import { bookingDetail, bookingDetailParts, bookingTags, durationLabel, nextUpWhen, relativeStart, timeLabel, type MyBooking } from "../../src/activities/myBookings";
import * as ds from "../../src/theme/tokens";

/**
 * BookingRow (Figma P4 · Mock/BookingRow): hora + duración, regla, título, detalle (con avatar del
 * facilitador en sesiones), tags de tipo/estado y chevron. Cancelada: título tachado y texto gris.
 */
export function BookingRow({ booking, onPress, withDay = false }: { booking: MyBooking; onPress: () => void; withDay?: boolean }) {
  const cancelled = booking.status === "cancelled";
  const duration = durationLabel(booking);
  const detail = bookingDetail(booking, withDay);
  const parts = bookingDetailParts(booking, withDay);
  const session = booking.kind === "session" && !!booking.facilitatorName;
  return (
    <TouchableOpacity accessibilityRole="button" accessibilityLabel={`Ver ${booking.title}${cancelled ? ", cancelada" : ""}${session ? `, Sesión con ${booking.facilitatorName}` : ""}`} activeOpacity={ds.opacity.pressed} onPress={onPress} style={styles.row}>
      <View style={styles.time}>
        <Text style={[styles.hour, cancelled && styles.muted]}>{timeLabel(booking.startsAt, booking.timezone)}</Text>
        {duration ? <Text style={styles.duration}>{duration}</Text> : null}
      </View>
      <View style={styles.rule} />
      <View style={styles.copy}>
        <Text style={[styles.title, cancelled && styles.cancelledTitle]} numberOfLines={2}>{booking.title}</Text>
        {session ? (
          /* Sesión: avatar + nombre del facilitador (1 línea) y, debajo, el lugar en hasta 2 líneas (Layla 2/12). */
          <View style={styles.detailRow}>
            <Avatar uri={booking.facilitatorPhotoUrl ?? null} size={ds.iconSize.md} />
            <View style={styles.detailCopy}>
              {parts.lead ? <Text style={styles.detailLine} numberOfLines={1}>{parts.lead}</Text> : null}
              {parts.place ? <Text style={styles.detailLine} numberOfLines={2}>{parts.place}</Text> : null}
            </View>
          </View>
        ) : detail ? (
          <Text style={styles.detail} numberOfLines={2}>{detail}</Text>
        ) : null}
        <View style={styles.tags}>
          {bookingTags(booking).map(tag => <Tag key={tag.label} label={tag.label} tone={tag.tone} />)}
        </View>
      </View>
      <Icon name="chevron-forward" size={ds.iconSize.lg} color={ds.colors.icon.muted} />
    </TouchableOpacity>
  );
}

/** Tu próxima actividad (Figma P4 · NextUpCard): borde 2 `border/selected`, miniatura 76, acciones sm. */
export function NextUpCard({ booking, onOpen, onDirections, now }: { booking: MyBooking; onOpen: () => void; onDirections?: () => void; now: number }) {
  const session = booking.kind === "session";
  const lead = session ? bookingDetailParts(booking).lead : "";
  const thumbSize = ds.componentSize.cardThumb;
  const location = [booking.place, booking.address].filter(Boolean).join(", ");
  return (
    <View style={styles.nextCard}>
      <View style={styles.nextRow}>
        <View style={styles.thumb}>
          {session
            ? (booking.facilitatorPhotoUrl
              ? <ThumbImage uri={booking.facilitatorPhotoUrl} style={styles.thumbImage} accessibilityLabel={booking.facilitatorName ?? booking.title} />
              : <InitialThumb name={booking.facilitatorName ?? booking.title} size={thumbSize} />)
            : <ThumbImage uri={booking.imageUrl} style={styles.thumbImage} accessibilityLabel={booking.title} />}
        </View>
        <View style={styles.nextCopy}>
          <Text style={styles.relative}>{relativeStart(booking, now)}</Text>
          <Text style={styles.nextTitle} numberOfLines={2}>{booking.title}</Text>
          <Text style={styles.nextWhen}>{nextUpWhen(booking, now)}</Text>
          {lead ? <Text style={styles.detailLine} numberOfLines={1}>{lead}</Text> : null}
          {onDirections && location ? (
            <TouchableOpacity accessibilityRole="button" accessibilityLabel={`Cómo llegar a ${location}`} activeOpacity={ds.opacity.pressed} onPress={onDirections} style={styles.directions}>
              <Icon name="location-outline" size={ds.iconSize.md} color={ds.colors.icon.accent} />
              <Text style={styles.directionsLabel} numberOfLines={2}>{location}</Text>
              <Icon name="chevron-forward" size={ds.iconSize.md} color={ds.colors.icon.accent} />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel={`Ver detalle de ${booking.title}`} activeOpacity={ds.opacity.pressed} onPress={onOpen} style={buttonStyle("secondary", "sm")}>
        <Text style={buttonLabel("sm", "secondary")}>Ver detalle</Text>
      </TouchableOpacity>
    </View>
  );
}

/** Banner warning (DS §5.21) de Mis actividades: algo para confirmar o pagar. */
export function ActionBanner({ text }: { text: string }) {
  return (
    <View style={[bannerStyles.base, bannerStyles.warning, styles.banner]} accessibilityRole="alert">
      <Icon name="warning-outline" size={ds.iconSize.md} color={ds.colors.icon.default} />
      <Text style={styles.bannerText}>{text}</Text>
    </View>
  );
}

/** Título de un grupo de días ("Martes 1 de diciembre"). */
export function DayTitle({ children }: { children: string }) {
  return <Text accessibilityRole="header" style={styles.dayTitle}>{children}</Text>;
}

const styles = StyleSheet.create({
  row: { ...cardStyles.base, borderColor: ds.colors.border.default, flexDirection: "row", alignItems: "center", gap: ds.spacing[3], padding: ds.spacing[4] },
  /* Columna de hora de la fila (Figma P4 · BookingRow: 52). */
  time: { width: 52, gap: ds.spacing[0] },
  hour: { ...ds.textStyles.label, color: ds.colors.text.primary },
  duration: { ...ds.textStyles.caption, color: ds.colors.text.secondary },
  /* Regla vertical entre hora y texto (Figma P4 · BookingRow: 1 × 44). */
  rule: { width: ds.componentSize.divider, height: 44, backgroundColor: ds.colors.border.subtle },
  copy: { flex: 1, gap: ds.spacing[1] },
  title: { ...ds.textStyles.subtitle, color: ds.colors.text.primary },
  cancelledTitle: { color: ds.colors.text.secondary, textDecorationLine: "line-through" },
  muted: { color: ds.colors.text.secondary },
  detailRow: { flexDirection: "row", alignItems: "flex-start", gap: ds.spacing[2] },
  detailCopy: { flex: 1, minWidth: 0 },
  detail: { flex: 1, ...ds.textStyles.bodySmall, color: ds.colors.text.secondary },
  detailLine: { ...ds.textStyles.bodySmall, color: ds.colors.text.secondary },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: ds.spacing[2], paddingTop: ds.spacing[1] },
  nextCard: { ...cardStyles.base, borderWidth: 2, borderColor: ds.colors.border.selected, padding: ds.spacing[4], gap: ds.spacing[4] },
  nextRow: { flexDirection: "row", alignItems: "flex-start", gap: ds.spacing[4] },
  thumb: { width: ds.componentSize.cardThumb, height: ds.componentSize.cardThumb, borderRadius: ds.radii.md, overflow: "hidden", backgroundColor: ds.colors.bg.subtle, alignItems: "center", justifyContent: "center" },
  thumbImage: { ...StyleSheet.absoluteFillObject },
  nextCopy: { flex: 1, gap: ds.spacing[1] },
  relative: { ...ds.textStyles.caption, color: ds.colors.text.accent },
  nextTitle: { ...ds.textStyles.heading, color: ds.colors.text.primary },
  nextWhen: { ...ds.textStyles.bodySmall, color: ds.colors.text.primary },
  directions: { minHeight: ds.touchTarget, flexDirection: "row", alignItems: "center", gap: ds.spacing[2] },
  directionsLabel: { flex: 1, minWidth: 0, ...ds.textStyles.bodySmall, color: ds.colors.text.accent, textDecorationLine: "underline" },
  banner: { flexDirection: "row", alignItems: "center", gap: ds.spacing[3] },
  bannerText: { flex: 1, ...ds.textStyles.bodySmall, color: ds.colors.text.primary },
  dayTitle: { ...ds.textStyles.label, color: ds.colors.text.secondary },
});
