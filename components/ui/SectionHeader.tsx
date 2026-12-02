import React from "react";
import { StyleSheet, TouchableOpacity, View, type StyleProp, type ViewStyle } from "react-native";
import { Text } from "../Typography";
import Icon from "../Icon";
import { buttonDisabled, buttonLabel, buttonStyle } from "./buttonStyles";
import * as ds from "../../src/theme/tokens";

type SectionHeaderAction = {
  label: string;
  onPress: () => void;
  accessibilityLabel?: string;
  disabled?: boolean;
  /** Si existe, la acción es un botón de ícono (sin texto visible). Si no, variante `action` (texto bold sin subrayado). */
  icon?: React.ComponentProps<typeof Icon>["name"];
};

type SectionHeaderProps = {
  title: string;
  /** Si existe, todo el header es un link "ver todo" con chevron `icon/accent`. */
  onPress?: () => void;
  accessibilityLabel?: string;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  /** Acción a la derecha. Independiente de `onPress`; no se combina con él. */
  action?: SectionHeaderAction;
};

/**
 * SectionHeader (30/10, t914s3491): título `textStyles.heading` + link de sección opcional.
 * Link: chevron 20 (`iconSize.md`) en `icon/accent` (mustard), touch target 44 (hitSlop), role link.
 * Acción derecha (25/11; sin subrayado desde 1/12): texto `action` o botón de ícono (`iconSize.lg`, `icon/default`, área 44), role button.
 * Los chevrons dentro de cards siguen en `icon/muted`.
 */
export default function SectionHeader({ title, onPress, accessibilityLabel, disabled, style, action }: SectionHeaderProps) {
  if (onPress && !action)
    return (
      <TouchableOpacity
        style={[styles.row, style]}
        hitSlop={LINK_HIT_SLOP}
        onPress={onPress}
        disabled={disabled}
        accessibilityRole="link"
        accessibilityLabel={accessibilityLabel ?? `Ver ${title}`}
        accessibilityState={{ disabled: !!disabled }}
        activeOpacity={ds.opacity.pressed}
      >
        <Text style={styles.title}>{title}</Text>
        <Icon name="chevron-forward" size={ds.iconSize.md} color={ds.colors.icon.accent} />
      </TouchableOpacity>
    );
  return (
    <View style={[styles.row, style]}>
      <Text style={styles.title} accessibilityRole="header">{title}</Text>
      {action ? (
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={action.accessibilityLabel ?? action.label}
          accessibilityState={{ disabled: !!action.disabled }}
          disabled={action.disabled}
          onPress={action.onPress}
          activeOpacity={ds.opacity.pressed}
          style={[action.icon ? styles.iconAction : buttonStyle("action", "sm"), action.disabled && buttonDisabled]}
        >
          {action.icon
            ? <Icon name={action.icon} size={ds.iconSize.lg} color={ds.colors.icon.default} />
            : <Text style={buttonLabel("sm", "action")}>{action.label}</Text>}
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

// Touch target 44 vía hitSlop, sin inflar la fila: el espacio visible entre secciones queda en el token.
const LINK_SLOP_Y = Math.max(0, (ds.touchTarget - ds.textStyles.heading.lineHeight) / 2);
const LINK_HIT_SLOP = { top: LINK_SLOP_Y, bottom: LINK_SLOP_Y };

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: ds.spacing[2] },
  title: { flex: 1, ...ds.textStyles.heading, color: ds.colors.text.primary },
  iconAction: { minWidth: ds.touchTarget, minHeight: ds.touchTarget, alignItems: "center", justifyContent: "center" },
});
