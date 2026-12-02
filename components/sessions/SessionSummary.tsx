import React, { useState } from "react";
import { ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Avatar from "../Avatar";
import AnimatedSheetModal from "../AnimatedSheetModal";
import IconButton from "../ui/IconButton";
import { buttonLabel, buttonStyle } from "../ui/buttonStyles";
import Icon from "../Icon";
import { Text } from "../Typography";
import Tag from "../ui/Tag";
import { cardStyles } from "../ui/surfaceStyles";
import { NO_REFUND_NOTE, sessionNeedsStudent, sessionPayment, sessionStatusLabel, sessionTime, sessionWhen, type StudentSession } from "../../src/sessions/sessions";
import * as ds from "../../src/theme/tokens";

/** Shared detail layout for reservation sheets, deep links and history. */
export default function SessionSummary({ session, photoUrl, status }: { session: StudentSession; photoUrl?: string | null; status?: string }) {
  const [paymentInfoOpen, setPaymentInfoOpen] = useState(false);
  const insets = useSafeAreaInsets();
  const payment = sessionPayment(session);
  const needsPay = sessionNeedsStudent(session) === "pay";
  const [date, time] = sessionWhen(session).split(" · ");
  const label = status ?? (needsPay ? "Pago pendiente" : sessionStatusLabel(session));
  const tag = <Tag label={label} tone={session.status === "cancelled" ? "neutral" : needsPay ? "warning" : "info"}
    icon={needsPay ? "information-circle-outline" : undefined} />;
  return <View style={s.summary}>
    <Avatar uri={photoUrl} size={ds.componentSize.facilitatorPhoto} shape="rounded" borderRadius={ds.radii.lg} style={s.photo} />
    <View style={s.identity}>
      <Text style={s.name}>{session.organizer_name}</Text>
      {needsPay && label === "Pago pendiente" ? <TouchableOpacity accessibilityRole="button"
        accessibilityLabel="Pago pendiente. Ver información del pago" accessibilityHint="Abre las condiciones y los detalles de Mercado Pago"
        activeOpacity={ds.opacity.pressed} onPress={() => setPaymentInfoOpen(true)} style={s.statusButton}>
        {tag}
      </TouchableOpacity> : tag}
    </View>
    <View style={[cardStyles.base, cardStyles.padding, s.details]}>
      <View style={s.row}>
        <View style={s.icon}><Icon name="calendar-outline" size={ds.iconSize.lg} color={ds.colors.icon.default} /></View>
        <View style={s.copy}><Text style={s.date}>{date.charAt(0).toUpperCase() + date.slice(1)}</Text><Text style={s.secondary}>{time}</Text></View>
      </View>
      {session.location ? <View style={[s.row, s.location]}>
        <View style={s.icon}><Icon name="location-outline" size={ds.iconSize.lg} color={ds.colors.icon.default} /></View>
        <Text style={[s.address, s.copy]}>{session.location}</Text>
      </View> : null}
    </View>
    <AnimatedSheetModal visible={paymentInfoOpen} onClose={() => setPaymentInfoOpen(false)}
      sheetStyle={[s.sheet, { paddingBottom: Math.max(insets.bottom, ds.spacing[6]) }]}>
      <View style={s.row}>
        <Text accessibilityRole="header" style={[s.name, s.copy]}>Información del pago</Text>
        <IconButton icon="close" accessibilityLabel="Cerrar información del pago" onPress={() => setPaymentInfoOpen(false)} />
      </View>
      <ScrollView contentContainerStyle={s.details}>
        <Text style={s.address}>El pago se hace con Mercado Pago en una ventana segura y va directo a la cuenta de {session.organizer_name}. Cuando se acredite, lo vas a ver en el detalle de la sesión.</Text>
        {payment.kind === "hold" ? <Text style={s.address}>{Date.now() < Date.parse(payment.expiresAt)
          ? `Guardamos tu horario hasta las ${sessionTime(payment.expiresAt)}. Si el pago no se acredita a tiempo, el horario se libera.`
          : `Se terminó el tiempo para pagar y el horario se libera. Si pagaste justo ahora, comunicate con ${session.organizer_name}.`}</Text> : null}
        <Text style={s.secondary}>{NO_REFUND_NOTE}</Text>
      </ScrollView>
      <TouchableOpacity accessibilityRole="button" activeOpacity={ds.opacity.pressed} style={buttonStyle("primary", "lg")} onPress={() => setPaymentInfoOpen(false)}>
        <Text style={buttonLabel("lg", "primary")}>Entendido</Text>
      </TouchableOpacity>
    </AnimatedSheetModal>
  </View>;
}

export function SessionTotal({ value }: { value: string }) {
  return <View style={s.total}><Text style={s.date}>Total</Text><Text style={s.amount}>{value}</Text></View>;
}

const s = StyleSheet.create({
  statusButton: { minHeight: ds.touchTarget, justifyContent: "center" },
  sheet: { backgroundColor: ds.colors.bg.surface, borderTopLeftRadius: ds.radii.xl, borderTopRightRadius: ds.radii.xl, padding: ds.spacing[6], gap: ds.spacing[4], maxHeight: "85%" },
  summary: { gap: ds.spacing[4] },
  photo: { width: "100%", height: undefined, aspectRatio: ds.componentSize.sessionDetailPhotoRatio, borderRadius: ds.radii.lg },
  identity: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: ds.spacing[3], justifyContent: "space-between" },
  name: { ...ds.textStyles.title, color: ds.colors.text.primary, flexShrink: 1 },
  details: { gap: ds.spacing[3] },
  row: { flexDirection: "row", alignItems: "center", gap: ds.spacing[3] },
  icon: { width: ds.touchTarget, height: ds.touchTarget, borderRadius: ds.radii.md, backgroundColor: ds.colors.feedback.infoBg, alignItems: "center", justifyContent: "center" },
  copy: { flex: 1, minWidth: 0 },
  date: { ...ds.textStyles.subtitle, color: ds.colors.text.primary },
  secondary: { ...ds.textStyles.body, color: ds.colors.text.secondary },
  address: { ...ds.textStyles.body, color: ds.colors.text.primary },
  location: { borderTopWidth: ds.componentSize.divider, borderTopColor: ds.colors.border.subtle, paddingTop: ds.spacing[3] },
  total: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: ds.spacing[2] },
  amount: { ...ds.textStyles.title, color: ds.colors.text.primary },
});
