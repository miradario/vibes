import BackButton from "../BackButton";
import { LearningDockHost } from "./LearningActionDock";
import React, { useState } from "react";
import {
  Image,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { getBottomTabContentPadding } from "../../src/lib/tabBarLayout";
import { useNavigation } from "@react-navigation/native";
import { ChevronRight, MapPin } from "lucide-react-native";
import Icon from "../Icon";
import { Text, TextInput } from "../Typography";
import ScreenContainer from "../ScreenContainer";
import { buttonStyle, buttonLabel, buttonDisabled } from "../ui/buttonStyles";
import AnimatedSheetModal from "../AnimatedSheetModal";
import { useLearningEnabled } from "../../src/featureFlags/useLearningEnabled";
import {
  learningError,
  modalityLabels,
  priceLabel,
  sessionsFor,
  formatSession,
  statusLabels,
} from "../../src/learning/utils";
import {
  useLearningData,
  useLearningMutation,
} from "../../src/learning/queries";
import type {
  LearningData,
  LearningActivity,
  LearningProfile,
} from "../../src/learning/types";
import * as ImagePicker from "expo-image-picker";
import { uploadImageToSupabase } from "../../src/lib/supabaseStorage";
import { useAuthSession } from "../../src/auth/auth.queries";
import { cardStyles } from "../ui/surfaceStyles";
import { CardRowSkeleton, SkeletonGroup } from "../ui/Skeleton";
import { chipHitSlop, chipStyles } from "../ui/chipStyles";
import * as ds from "../../src/theme/tokens";
export const ui = StyleSheet.create({
  page: { flex: 1, backgroundColor: ds.colors.bg.screen },
  content: {
    padding: ds.spacing[6],
    paddingBottom: ds.spacing[12],
    width: "100%",
    maxWidth: 740,
    alignSelf: "center",
    gap: ds.spacing[4],
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: ds.spacing[3],
    flexWrap: "wrap",
  },
  grow: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: ds.spacing[3],
  },
  headerTitle: { flex: 1, minWidth: 0 },
  heading: {
    ...ds.textStyles.title,
    color: ds.colors.text.primary,
  },
  title: { ...ds.textStyles.title, color: ds.colors.text.primary },
  body: { ...ds.textStyles.body, color: ds.colors.text.primary },
  muted: { ...ds.textStyles.body, color: ds.colors.text.secondary },
  card: { ...cardStyles.base, padding: ds.spacing[4], gap: ds.spacing[3] },
  input: {
    borderWidth: 1,
    borderColor: ds.colors.border.default,
    borderRadius: ds.radii.lg,
    minHeight: 48,
    padding: ds.spacing[4],
    color: ds.colors.text.primary,
    ...ds.textStyles.body,
    backgroundColor: ds.colors.bg.surface,
  },
  link: { color: ds.colors.base.blue, ...ds.textStyles.body },
  photo: { width: 92, height: 100, borderRadius: ds.radii.lg },
  cover: { height: 190, width: "100%", borderRadius: ds.radii.lg },
  /* Sin foto: fallback neutro como la miniatura de Mis reservas (P4.1): bg/subtle + ícono icon/muted. */
  fallback: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: ds.colors.bg.subtle,
  },
  notice: {
    padding: ds.spacing[4],
    borderRadius: ds.radii.lg,
    backgroundColor: ds.colors.feedback.infoBg,
    gap: ds.spacing[2],
  },
  error: { backgroundColor: ds.colors.feedback.errorBg },
  primaryText: { color: ds.colors.text.primary },
  secondaryButton: {
    backgroundColor: ds.colors.bg.surface,
    borderColor: ds.colors.base.blue,
    borderWidth: 1,
    ...ds.shadows.none,
  },
  disabled: { opacity: 0.5 },
  sheet: { backgroundColor: ds.colors.bg.surface, borderTopLeftRadius: ds.radii.xl, borderTopRightRadius: ds.radii.xl, padding: ds.spacing[6], gap: ds.spacing[4], maxHeight: "85%" },
  tiny: { ...ds.textStyles.body, color: ds.colors.text.secondary },
});
export function Button({
  label,
  onPress,
  disabled = false,
  secondary = false,
  link = false,
  action = false,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  secondary?: boolean;
  /** Link dentro de texto corrido: subrayado, sin fondo ni borde (`buttonVariant.link`). */
  link?: boolean;
  /** Acción de texto suelta: negrita sin subrayado (`buttonVariant.action`, Layla 1/12). */
  action?: boolean;
}) {
  const variant = action ? "action" : link ? "link" : secondary ? "secondary" : "accent";
  const size = action || link ? "sm" : "lg";
  return (
    <TouchableOpacity accessibilityRole="button" accessibilityState={{ disabled }} onPress={onPress} disabled={disabled} activeOpacity={ds.opacity.pressed}
      style={[buttonStyle(variant, size), disabled && buttonDisabled]}>
      <Text style={buttonLabel(size, variant)}>{label}</Text>
    </TouchableOpacity>
  );
}
/** Carga inicial de Clases: tres filas con la geometría de `ActivityCard compact` (foto 92×100 + 4 líneas). */
export function ActivityListSkeleton({ count = 3, label = "Cargando clases y espacios" }: { count?: number; label?: string }) {
  return (
    <SkeletonGroup label={label}>
      {Array.from({ length: count }, (_, index) => (
        <CardRowSkeleton key={index} cardStyle={exploreCard.row} thumb={exploreCard.image} chevron
          lines={[{ text: "subtitle", width: "75%" }, { text: "labelMedium", width: "55%" }, { text: "bodySmall", width: "60%" }, { text: "bodySmall", width: "45%" }]} />
      ))}
    </SkeletonGroup>
  );
}
export function Link({
  label,
  onPress,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[{ minHeight: 44, flexDirection: "row", alignItems: "center", gap: ds.spacing[2], paddingVertical: ds.spacing[2] }, disabled && ui.disabled]}
    >
      <Text style={[ui.link, { flex: 1 }]}>{label.replace(/\s*→\s*/g, " · ")}</Text>
      <ChevronRight size={ds.iconSize.md} color={ds.colors.icon.default} />
    </TouchableOpacity>
  );
}
export function ImageField({
  label,
  value,
  onChange,
  onBusy,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  onBusy: (value: boolean) => void;
}) {
  const { data: session } = useAuthSession();
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const choose = async () => {
    if (!session?.user.id) return;
    setError("");
    setBusy(true);
    onBusy(true);
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        quality: 0.8,
      });
      if (!result.canceled && result.assets[0])
        onChange(
          await uploadImageToSupabase({
            uri: result.assets[0].uri,
            bucket: "event-assets",
            pathPrefix: `${session.user.id}/learning/${Date.now()}`,
          })
        );
    } catch (e) {
      setError(learningError(e));
    } finally {
      setBusy(false);
      onBusy(false);
    }
  };
  return (
    <View style={{ gap: ds.spacing[3] }}>
      <Field
        label={label}
        value={value}
        onChange={onChange}
        hint="Imagen pública. Podés subir una foto o pegar una URL HTTPS."
      />
      <Button
        label={busy ? "Subiendo imagen…" : "Elegir foto"}
        secondary
        disabled={busy}
        onPress={() => void choose()}
      />
      {!!error && (
        <Text accessibilityRole="alert" style={ui.body}>
          {error}
        </Text>
      )}
    </View>
  );
}
export function Chips({
  value,
  onChange,
  options,
}: {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ gap: ds.spacing[2] }}
    >
      {options.map((o) => (
        <TouchableOpacity
          key={o.value}
          accessibilityRole="button"
          accessibilityState={{ selected: o.value === value }}
          onPress={() => onChange(o.value)}
          hitSlop={chipHitSlop}
          style={[chipStyles.base, o.value === value && chipStyles.selected]}
        >
          <Text style={[chipStyles.label, o.value === value && chipStyles.labelSelected]}>
            {o.label}
          </Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
}
export function Field({
  label,
  value,
  onChange,
  multiline = false,
  keyboardType = "default",
  hint,
  editable = true,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  multiline?: boolean;
  keyboardType?: "default" | "numeric" | "decimal-pad";
  hint?: string;
  editable?: boolean;
}) {
  return (
    <View style={{ gap: ds.spacing[2] }}>
      <Text style={ui.body}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={onChange}
        multiline={multiline}
        editable={editable}
        keyboardType={keyboardType}
        autoCapitalize="none"
        style={[
          ui.input,
          multiline && { minHeight: 110, textAlignVertical: "top" },
          !editable && ui.disabled,
        ]}
      />
      {hint && <Text style={ui.tiny}>{hint}</Text>}
    </View>
  );
}
export function Photo({
  url,
  cover = false,
}: {
  url?: string | null;
  cover?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  return url && !failed ? (
    <Image
      source={{ uri: url }}
      onError={() => setFailed(true)}
      style={cover ? ui.cover : ui.photo}
      resizeMode="cover"
    />
  ) : (
    <View style={[cover ? ui.cover : ui.photo, ui.fallback]}>
      <Icon name="image-outline" size={ds.iconSize.lg} color={ds.colors.icon.muted} />
    </View>
  );
}
export function Page({
  title,
  embedded = false,
  headerAction,
  children,
}: {
  title: string;
  embedded?: boolean;
  headerAction?: React.ReactNode;
  children: React.ReactNode;
}) {
  const nav = useNavigation();
  const insets = useSafeAreaInsets();
  return (
    <LearningDockHost><ScreenContainer
      scroll
      style={ui.page}
      edges={embedded ? [] : ["top", "left", "right"]}
      contentContainerStyle={[ui.content, embedded && {paddingBottom: getBottomTabContentPadding(insets.bottom, 48)}]}
      scrollViewProps={{ keyboardShouldPersistTaps: "handled" }}
    >
      {!embedded && <View style={ui.header}>
        <BackButton onPress={() => nav.goBack()} />
        <Text accessibilityRole="header" style={[ui.heading, ui.headerTitle]} numberOfLines={2}>{title}</Text>
        {headerAction}
      </View>}
      {children}
    </ScreenContainer></LearningDockHost>
  );
}
export function LearningGate({
  query,
  children,
}: {
  query: ReturnType<typeof useLearningData>;
  children: (data: LearningData) => React.ReactNode;
}) {
  const learningEnabled = useLearningEnabled();
  if (!learningEnabled)
    return (
      <Text style={ui.body}>
        Clases y espacios no está disponible por el momento.
      </Text>
    );
  if (!query.userId)
    return (
      <Text style={ui.body}>
        Iniciá sesión con tu cuenta de Vibes para continuar.
      </Text>
    );
  if (query.isPending) return <ActivityListSkeleton />;
  if (query.isError || !query.data)
    return (
      <View style={[ui.notice, ui.error]}>
        <Text accessibilityRole="alert" style={ui.body}>
          {learningError(query.error)}
        </Text>
        <Button
          label="Reintentar"
          onPress={() => void query.refetch()}
          secondary
        />
      </View>
    );
  if (!query.data.access.enabled)
    return (
      <Text style={ui.body}>
        Esta sección todavía no está habilitada en este entorno.
      </Text>
    );
  return (
    <>
      {query.isRefetchError && (
        <Text style={ui.muted}>
          No se pudo actualizar. Mostramos la última información disponible.
        </Text>
      )}
      {children(query.data)}
    </>
  );
}
export function ProfileCard({
  profile,
  onPress,
}: {
  profile: LearningProfile;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={`Ver perfil de ${profile.name}`}
      style={[ui.card, ui.row]}
      onPress={onPress}
    >
      <Photo key={profile.image_url} url={profile.image_url} />
      <View style={ui.grow}>
        <Text style={ui.title}>{profile.name}</Text>
        <Text style={ui.muted}>{profile.specialties.join(" · ")}</Text>
        <Text style={ui.muted}>{modalityLabels[profile.modality]}</Text>
        {!!profile.location && (
          <Text style={ui.muted}>
            <MapPin size={15} color={ds.colors.text.secondary} /> {profile.location}
          </Text>
        )}
        <View style={ui.row}><Text style={ui.link}>Ver perfil</Text><ChevronRight size={ds.iconSize.md} color={ds.colors.icon.default} /></View>
      </View>
    </TouchableOpacity>
  );
}
export function ActivityCard({
  compact = false,
  activity,
  data,
  onPress,
  status,
}: {
  activity: LearningActivity;
  data: LearningData;
  onPress: () => void;
  compact?: boolean;
  status?: string;
}) {
  const first =
    sessionsFor(data, activity.id).find(
      (s) => Date.parse(s.ends_at) > Date.now()
    ) ?? sessionsFor(data, activity.id)[0];
  const teachers = data.profiles.filter((p) =>
    activity.teacher_ids.includes(p.id)
  );
  if (compact) return (
    <TouchableOpacity accessibilityRole="button" accessibilityLabel={`Ver ${activity.title}`} onPress={onPress} activeOpacity={0.84} style={exploreCard.row}>
      <View style={exploreCard.image}><Photo key={activity.image_url} url={activity.image_url} /></View>
      <View style={exploreCard.copy}>
        <Text style={exploreCard.title} numberOfLines={1}>{activity.title}</Text>
        {first && <Text style={exploreCard.date} numberOfLines={1}>{formatSession(first, activity.timezone)}</Text>}
        <Text style={exploreCard.meta} numberOfLines={1}>{teachers.map(p => p.name).join(" · ") || modalityLabels[activity.modality]}</Text>
        <Text style={exploreCard.meta} numberOfLines={1}>{[activity.location, priceLabel(activity)].filter(Boolean).join(" · ")}</Text>
      </View>
      <ChevronRight size={20} color={ds.colors.text.secondary} />
    </TouchableOpacity>
  );
  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={`Ver ${activity.title}`}
      style={ui.card}
      onPress={onPress}
    >
      <Photo key={activity.image_url} url={activity.image_url} cover />
      <Text style={ui.title}>{activity.title}</Text>
      <Text style={ui.muted}>
        {activity.kind === "course" ? "Curso" : "Clase"} ·{" "}
        {teachers.map((p) => p.name).join(", ")}
      </Text>
      {first && (
        <Text style={ui.body}>
          {formatSession(first, activity.timezone)} · {activity.timezone}
        </Text>
      )}
      <Text style={ui.muted}>
        {modalityLabels[activity.modality]}
        {activity.location ? ` · ${activity.location}` : ""}
      </Text>
      <View style={ui.row}>
        <Text style={[ui.body, ui.grow]}>
          {priceLabel(activity)}
          {activity.kind === "course" ? " · curso completo" : ""}
        </Text>
        <Text style={ui.link}>Ver actividad →</Text>
      </View>
      <Text style={ui.muted}>
        {status ??
          `${Math.max(
            0,
            activity.capacity - activity.reserved_count
          )} cupos disponibles`}
      </Text>
    </TouchableOpacity>
  );
}
export function useLearningAction() {
  const insets = useSafeAreaInsets();
  const mutation = useLearningMutation();
  const [feedback, setFeedback] = useState<{
    error: boolean;
    text: string;
  } | null>(null);
  const [confirmation, setConfirmation] = useState<{
    text: string;
    name: string;
    args: Record<string, unknown>;
    success: string;
    done?: () => void;
  } | null>(null);
  const run = async (
    name: string,
    args: Record<string, unknown>,
    success: string,
    done?: (value: unknown) => void
  ) => {
    setFeedback(null);
    try {
      const result = await mutation.mutateAsync({ name, args });
      setFeedback({ error: false, text: success });
      setConfirmation(null);
      done?.(result);
      return true;
    } catch (error) {
      setFeedback({ error: true, text: learningError(error) });
      return false;
    }
  };
  return {
    pending: mutation.isPending,
    run,
    confirm: setConfirmation,
    feedback,
    elements: (
      <>
        {feedback && (
          <View
            accessibilityRole="alert"
            style={[ui.notice, feedback.error && ui.error]}
          >
            <Text style={ui.body}>{feedback.text}</Text>
          </View>
        )}
        <AnimatedSheetModal
          visible={!!confirmation}
          onClose={() => {
            if (!mutation.isPending) setConfirmation(null);
          }}
          closeOnBackdropPress={!mutation.isPending}
          sheetStyle={[ui.sheet, { paddingBottom: Math.max(insets.bottom, ds.spacing[6]) }]}
        >
          <Text style={ui.title}>Confirmar acción</Text>
          <Text style={ui.body}>{confirmation?.text}</Text>
          {feedback?.error && <Text style={ui.body}>{feedback.text}</Text>}
          <Button
            label={mutation.isPending ? "Guardando…" : "Confirmar"}
            disabled={mutation.isPending}
            onPress={() => {
              if (confirmation)
                void run(
                  confirmation.name,
                  confirmation.args,
                  confirmation.success,
                  confirmation.done
                );
            }}
          />
          <Button
            label="Volver"
            secondary
            disabled={mutation.isPending}
            onPress={() => setConfirmation(null)}
          />
        </AnimatedSheetModal>
      </>
    ),
  };
}
export function Empty({
  text = "No hay resultados para estos filtros.",
}: {
  text?: string;
}) {
  return (
    <View style={ui.notice}>
      <Text style={ui.body}>{text}</Text>
    </View>
  );
}
export const modalityOptions = Object.entries(modalityLabels).map(
  ([value, label]) => ({ value, label })
);
export { statusLabels };

const exploreCard = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: ds.spacing[3], padding: ds.spacing[3], borderRadius: ds.radii.xl, borderWidth: 1, borderColor: ds.colors.bg.subtle, backgroundColor: ds.colors.bg.surface },
  image: { width: 92, height: 100, borderRadius: ds.radii.lg, overflow: "hidden" },
  copy: { flex: 1, gap: ds.spacing[1] },
  title: { ...ds.textStyles.subtitle, color: ds.colors.text.primary },
  date: { ...ds.textStyles.labelMedium, color: ds.colors.base.blue },
  meta: { ...ds.textStyles.bodySmall, color: ds.colors.text.secondary },
});
