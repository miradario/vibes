import React from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { Text } from "../Typography";
import Icon from "../Icon";
import * as ds from "../../src/theme/tokens";

export type TagTone = "info" | "neutral" | "warning";

type TagProps = {
  label: string;
  /**
   * Tono (Figma Tag · Tone, P4 1/12): `info` (default) fondo `feedback/info-bg` y texto azul;
   * `neutral` fondo `bg/subtle` y texto `text/secondary` (estados apagados, p. ej. "Cancelada");
   * `warning` fondo `feedback/warning-bg` y texto `text/primary` (p. ej. "Pago pendiente").
   */
  tone?: TagTone;
  /** Ícono opcional (Ionicons) a la izquierda: `iconSize.sm`, azul, gap `spacing/1`. */
  icon?: React.ComponentProps<typeof Icon>["name"];
  style?: StyleProp<ViewStyle>;
};

/**
 * Tag informativo (DS §5.x, decisión Agus 29/10): etiqueta no interactiva para
 * categoría, modalidad o duración. Fondo `feedback/info-bg`, texto azul en
 * `text/label-medium`, padding `spacing/3`×`spacing/1` y radio pill.
 * Para filtros o elecciones que se tocan usar Chip; para cantidades, Badge.
 * Tonos `neutral` y `warning` (Figma P4, 1/12) para estados de reservas.
 */
export default function Tag({ label, icon, tone = "info", style }: TagProps) {
  const color = TONE_TEXT[tone];
  return (
    <View style={[styles.tag, { backgroundColor: TONE_BG[tone] }, style]} accessibilityRole="text">
      {icon ? <Icon name={icon} size={ds.iconSize.sm} color={color} /> : null}
      <Text style={[styles.label, { color }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const TONE_BG: Record<TagTone, string> = {
  info: ds.colors.feedback.infoBg,
  neutral: ds.colors.bg.subtle,
  warning: ds.colors.feedback.warningBg,
};
const TONE_TEXT: Record<TagTone, string> = {
  info: ds.colors.base.blue,
  neutral: ds.colors.text.secondary,
  warning: ds.colors.text.primary,
};

const styles = StyleSheet.create({
  tag: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: ds.spacing[1],
    paddingHorizontal: ds.spacing[3],
    paddingVertical: ds.spacing[1],
    borderRadius: ds.radii.pill,
    backgroundColor: ds.colors.feedback.infoBg,
  },
  label: {
    color: ds.colors.base.blue,
    ...ds.textStyles.labelMedium,
  },
});
