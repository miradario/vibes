import React, { useEffect, useState } from "react";
import { Linking, ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Text } from "../Typography";
import Icon from "../Icon";
import Avatar from "../Avatar";
import AnimatedSheetModal from "../AnimatedSheetModal";
import Tag, { type TagTone } from "../ui/Tag";
import { buttonDisabled, buttonLabel, buttonStyle, type ButtonVariant } from "../ui/buttonStyles";
import { bannerStyles, cardStyles } from "../ui/surfaceStyles";
import {
  canCancelSession, formatCountdown, formatMoney, holdSecondsLeft, isCheckoutProcessing, NO_REFUND_NOTE, PAYMENT_METHOD_LABELS,
  sessionAwaiting, sessionError, sessionNeedsStudent, sessionPayment, sessionStatusLabel, sessionTime, sessionWhen, whatsappLink,
  type StudentSession,
} from "../../src/sessions/sessions";
import { CHECKOUT_PROCESSING_DETAIL, CHECKOUT_PROCESSING_LABEL, CHECKOUT_RETRY_WARNING } from "../../src/sessions/checkoutReturn";
import { useCheckoutProcessing, useOrganizerContact, useSessionCheckout, useSessionMutation } from "../../src/sessions/sessionsQueries";
import * as ds from "../../src/theme/tokens";

type Props = {
  session: StudentSession | null;
  photoUrl?: string | null;
  /** `portal_student_sessions` acepta accept/decline (si no está desplegado, Confirmar queda deshabilitado). */
  respondSupported: boolean;
  onClose: () => void;
};

type Confirming = "cancel" | "decline" | null;

/** Re-render cada segundo mientras `active` (cuenta regresiva de la retención de Mercado Pago). */
function useNow(active: boolean) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!active) return undefined;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [active]);
  return now;
}

function Action({ label, variant, onPress, disabled }: { label: string; variant: ButtonVariant; onPress: () => void; disabled?: boolean }) {
  return (
    <TouchableOpacity accessibilityRole="button" accessibilityState={{ disabled: !!disabled }} disabled={disabled} activeOpacity={ds.opacity.pressed}
      onPress={onPress} style={[buttonStyle(variant, "md"), styles.full, disabled && buttonDisabled]}>
      <Text style={buttonLabel("md", variant)}>{label}</Text>
    </TouchableOpacity>
  );
}

const statusTone = (session: StudentSession, needs: ReturnType<typeof sessionNeedsStudent>): TagTone =>
  session.status === "cancelled" ? "neutral" : needs === "pay" ? "warning" : "info";

/**
 * P4.15 · Detalle de sesión como bottom sheet desde Mis reservas: resumen (facilitador, fecha,
 * lugar, estado), Pago (Pagar con Mercado Pago, efectivo / transferencia, a coordinar…),
 * confirmar o rechazar si el facilitador la agendó, WhatsApp y cancelar. Las reglas son las de
 * `src/sessions/sessions.ts` (las mismas de SessionDetail, que sigue para deep links e historial).
 */
export default function SessionSheet({ session, photoUrl, respondSupported, onClose }: Props) {
  const insets = useSafeAreaInsets();
  const [shown, setShown] = useState<StudentSession | null>(session);
  useEffect(() => { if (session) setShown(session); }, [session]);
  return (
    <AnimatedSheetModal visible={!!session} onClose={onClose} onClosed={() => setShown(null)}
      sheetStyle={[styles.sheet, { paddingBottom: Math.max(insets.bottom, ds.spacing[8]) }]}>
      <View style={styles.handleRow}><View style={styles.handle} /></View>
      {shown ? <Body session={shown} photoUrl={photoUrl} respondSupported={respondSupported} onClose={onClose} /> : null}
    </AnimatedSheetModal>
  );
}

function Body({ session, photoUrl, respondSupported, onClose }: { session: StudentSession; photoUrl?: string | null; respondSupported: boolean; onClose: () => void }) {
  const mutation = useSessionMutation();
  const checkout = useSessionCheckout();
  const contact = useOrganizerContact(session.organizer_id);
  const checkoutProgress = useCheckoutProcessing(session.order_id);
  const [confirming, setConfirming] = useState<Confirming>(null);
  const [notice, setNotice] = useState("");
  const awaiting = sessionAwaiting(session);
  const payment = sessionPayment(session);
  const needs = sessionNeedsStudent(session);
  const processing = checkoutProgress.isProcessing
    || isCheckoutProcessing(session, checkout.isPending && checkout.variables?.orderId === session.order_id, checkout.data);
  const cancellable = canCancelSession(session);
  const busy = mutation.isPending || checkout.isPending;
  const now = useNow(payment.kind === "hold");
  const holdLeft = payment.kind === "hold" ? holdSecondsLeft(payment.expiresAt, now) : 0;
  const phone = session.whatsapp_phone ?? contact.data?.whatsapp_phone ?? null;
  const whatsapp = whatsappLink(phone, `Hola ${session.organizer_name}, te escribo por la sesión "${session.title}" (${sessionWhen(session)}).`);
  const title = session.title?.trim() || "Sesión";
  const status = processing ? CHECKOUT_PROCESSING_LABEL : needs === "pay" ? "Pago pendiente" : sessionStatusLabel(session);
  const pay = (orderId: string) => void checkout.mutateAsync({ orderId, bookingId: session.id }).catch(() => {});
  const run = (input: Parameters<typeof mutation.mutateAsync>[0], success: string) => {
    setNotice("");
    void mutation.mutateAsync(input).then(() => {
      setConfirming(null);
      if (input.action === "cancel" || input.action === "decline") onClose();
      else setNotice(success);
    }).catch(() => setConfirming(null));
  };

  return (
    <ScrollView contentContainerStyle={styles.body} bounces={false}>
      <View style={styles.titleRow}>
        <Text accessibilityRole="header" style={styles.title} numberOfLines={2}>{title}</Text>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Cerrar" activeOpacity={ds.opacity.pressed} onPress={onClose} style={styles.close}>
          <Icon name="close" size={ds.iconSize.lg} color={ds.colors.icon.default} />
        </TouchableOpacity>
      </View>

      <View style={[cardStyles.base, cardStyles.padding, styles.outlined, styles.summary]}>
        <Avatar uri={photoUrl ?? null} size={PHOTO} shape="rounded" borderRadius={ds.radii.md} style={styles.photo} />
        <View style={styles.copy}>
          <Text style={styles.body16}>{session.organizer_name}</Text>
          <Text style={styles.meta}>{sessionWhen(session)}</Text>
          {session.location ? <Text style={styles.meta}>{session.location}</Text> : null}
          <Tag label={status} tone={statusTone(session, needs)} />
        </View>
      </View>

      {awaiting === "student" && cancellable ? (
        <View style={[bannerStyles.base, bannerStyles.warning, styles.block]}>
          <Text style={styles.body16}>{session.organizer_name} te agendó esta sesión. Confirmala para reservar el horario o rechazala si no podés.</Text>
          <Action label={mutation.isPending ? "Guardando…" : "Confirmar sesión"} variant="primary" disabled={busy || !respondSupported}
            onPress={() => run({ action: "accept", id: session.id }, "Listo, la sesión quedó confirmada.")} />
          <Action label="Rechazar" variant="secondary" disabled={busy} onPress={() => setConfirming("decline")} />
          {!respondSupported ? <Text style={styles.caption}>La confirmación desde la app todavía no está habilitada. Mientras tanto, avisale al facilitador.</Text> : null}
        </View>
      ) : null}
      {awaiting === "facilitator" ? (
        <View style={[bannerStyles.base, bannerStyles.info, styles.block]}>
          <Text style={styles.body16}>Tu solicitud está pendiente hasta que {session.organizer_name} la confirme. El horario queda reservado mientras tanto.</Text>
        </View>
      ) : null}

      <View style={[cardStyles.base, cardStyles.padding, styles.outlined, styles.block]}>
        <Text style={styles.label}>Pago</Text>
        {processing ? <Text accessibilityLiveRegion="polite" style={styles.body16}>{CHECKOUT_PROCESSING_DETAIL}</Text> : null}
        {!processing && checkoutProgress.showRetryWarning ? <Text accessibilityLiveRegion="polite" style={styles.body16}>{CHECKOUT_RETRY_WARNING}</Text> : null}
        {payment.kind === "coordinate" ? <Text style={styles.body16}>A coordinar con el facilitador.</Text> : null}
        {payment.kind === "free" ? <Text style={styles.body16}>Sin cargo.</Text> : null}
        {payment.kind === "awaiting_confirmation" ? <Text style={styles.body16}>Total: {formatMoney(payment.amount, payment.currency)}{payment.method ? ` · ${PAYMENT_METHOD_LABELS[payment.method]}` : ""}. Vas a poder pagar cuando la sesión esté confirmada.</Text> : null}
        {payment.kind === "released" ? <Text style={styles.body16}>Liberamos el horario porque el pago no se acreditó a tiempo.</Text> : null}
        {payment.kind === "paid" ? <><Text style={styles.body16}>Total: {formatMoney(payment.amount, payment.currency)} · Pago acreditado.</Text><Text style={styles.caption}>{NO_REFUND_NOTE}</Text></> : null}
        {payment.kind === "offline" ? <>
          <Text style={styles.body16}>Total: {formatMoney(payment.amount, payment.currency)} · {PAYMENT_METHOD_LABELS[payment.method]}</Text>
          <Text style={styles.caption}>Le pagás a {session.organizer_name} {payment.method === "cash" ? "en efectivo" : "por transferencia"}; en la app no se cobra nada.</Text>
          {payment.instructions ? <Text style={styles.caption}>{payment.instructions}</Text> : null}
        </> : null}
        {payment.kind === "offline_paid" ? <Text style={styles.body16}>Total: {formatMoney(payment.amount, payment.currency)} · {PAYMENT_METHOD_LABELS[payment.method]} · Pago registrado por el facilitador.</Text> : null}
        {payment.kind === "late" ? <Text style={styles.body16}>Pagaste {formatMoney(payment.amount, payment.currency)}, pero la reserva ya no estaba vigente. Escribile a {session.organizer_name} para resolverlo.</Text> : null}
        {payment.kind === "refunded" ? <Text style={styles.body16}>Total: {formatMoney(payment.amount, payment.currency)} · Pago reintegrado.</Text> : null}
        {payment.kind === "hold" ? <>
          <Text style={styles.body16}>Total: {formatMoney(payment.amount, payment.currency)}</Text>
          <Action label={processing ? "Procesando pago…" : "Pagar"} variant="primary" disabled={busy || processing || holdLeft <= 0} onPress={() => pay(payment.orderId)} />
          <Text style={styles.caption}>{holdLeft > 0
            ? `Guardamos tu horario hasta las ${sessionTime(payment.expiresAt)} (quedan ${formatCountdown(holdLeft)}). El pago se hace con Mercado Pago y va directo a la cuenta de ${session.organizer_name}. Si cancelás después de pagar, no hay reintegro automático.`
            : `Se terminó el tiempo para pagar y el horario se libera. Si pagaste justo ahora, lo arreglás con ${session.organizer_name}.`}</Text>
        </> : null}
        {payment.kind === "pay" ? <>
          <Text style={styles.body16}>Total: {formatMoney(payment.amount, payment.currency)}</Text>
          <Action label={processing ? "Procesando pago…" : "Pagar"} variant="primary" disabled={busy || processing} onPress={() => pay(payment.orderId)} />
          <Text style={styles.caption}>El pago se hace con Mercado Pago en una ventana segura y va directo a la cuenta de {session.organizer_name}. Cuando lo acrediten, lo vas a ver acá. Si cancelás después de pagar, no hay reintegro automático.</Text>
        </> : null}
        {checkout.isError ? <Text accessibilityRole="alert" style={[styles.body16, styles.error]}>{checkout.error instanceof Error ? checkout.error.message : "No pudimos abrir el pago."}</Text> : null}
      </View>

      {confirming ? (
        <View style={[cardStyles.base, cardStyles.padding, styles.block]}>
          <Text style={styles.subtitle}>{confirming === "decline" ? "Rechazar sesión" : "Cancelar sesión"}</Text>
          <Text style={styles.meta}>Vas a liberar el horario de {title} con {session.organizer_name}.{payment.kind === "paid" || payment.kind === "offline_paid" || payment.kind === "hold" ? ` ${NO_REFUND_NOTE}` : ""}</Text>
          <Action label={mutation.isPending ? "Guardando…" : confirming === "decline" ? "Rechazar sesión" : "Confirmar cancelación"} variant="destructive" disabled={mutation.isPending}
            onPress={() => confirming === "decline" ? run({ action: "decline", id: session.id }, "Rechazaste la sesión.") : run({ action: "cancel", id: session.id }, "Cancelaste la sesión.")} />
          <Action label="Volver" variant="ghost" disabled={mutation.isPending} onPress={() => setConfirming(null)} />
        </View>
      ) : <>
        {whatsapp ? <Action label="Escribir por WhatsApp" variant="secondary" onPress={() => void Linking.openURL(whatsapp).catch(() => {})} /> : null}
        {cancellable && awaiting !== "student" ? <Action label={payment.kind === "hold" ? "Cancelar reserva" : "Cancelar sesión"} variant="ghost" disabled={busy} onPress={() => setConfirming("cancel")} /> : null}
      </>}
      {notice ? <Text accessibilityLiveRegion="polite" style={styles.meta}>{notice}</Text> : null}
      {mutation.isError ? <Text accessibilityRole="alert" style={[styles.meta, styles.error]}>{sessionError(mutation.error)}</Text> : null}
    </ScrollView>
  );
}

/* Foto del facilitador 64 (Figma P4.15 · resumen/foto), medida del componente. */
const PHOTO = 64;
const styles = StyleSheet.create({
  /* Figma P4.15 · Sheet: bg/surface, radio xl arriba, padding X spacing/6, arriba spacing/3, abajo spacing/8. */
  sheet: { backgroundColor: ds.colors.bg.surface, borderTopLeftRadius: ds.radii.xl, borderTopRightRadius: ds.radii.xl, paddingHorizontal: ds.spacing[6], paddingTop: ds.spacing[3], maxHeight: "85%" },
  handleRow: { alignItems: "center", paddingBottom: ds.spacing[4] },
  /* Handle 40 × 4, border/default. */
  handle: { width: 40, height: 4, borderRadius: ds.radii.pill, backgroundColor: ds.colors.border.default },
  body: { gap: ds.spacing[4] },
  titleRow: { flexDirection: "row", alignItems: "center", gap: ds.spacing[2] },
  title: { flex: 1, ...ds.textStyles.title, color: ds.colors.text.primary },
  close: { width: ds.touchTarget, height: ds.touchTarget, borderRadius: ds.radii.md, backgroundColor: ds.colors.bg.subtle, alignItems: "center", justifyContent: "center" },
  summary: { flexDirection: "row", alignItems: "center", gap: ds.spacing[3] },
  photo: { width: PHOTO, height: PHOTO, borderRadius: ds.radii.md, overflow: "hidden" },
  /* Resumen y Pago con borde border/default (Figma), no border/subtle. */
  outlined: { borderColor: ds.colors.border.default },
  copy: { flex: 1, minWidth: 0, gap: ds.spacing[1], alignItems: "flex-start" },
  block: { gap: ds.spacing[2] },
  full: { alignSelf: "stretch" },
  label: { ...ds.textStyles.label, color: ds.colors.text.secondary },
  subtitle: { ...ds.textStyles.subtitle, color: ds.colors.text.primary },
  body16: { ...ds.textStyles.body, color: ds.colors.text.primary },
  meta: { ...ds.textStyles.bodySmall, color: ds.colors.text.secondary },
  caption: { ...ds.textStyles.caption, color: ds.colors.text.secondary },
  error: { color: ds.colors.action.destructive },
});
