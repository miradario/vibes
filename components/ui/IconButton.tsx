import React from "react";
import { StyleSheet, TouchableOpacity, type StyleProp, type ViewStyle } from "react-native";
import Icon from "../Icon";
import * as ds from "../../src/theme/tokens";

export type IconButtonVariant = "subtle";

type IconButtonProps = {
  /** Ionicons. */
  icon: React.ComponentProps<typeof Icon>["name"];
  accessibilityLabel: string;
  onPress: () => void;
  /**
   * `subtle` (Figma P4.15 · cerrar sheet, 1/12): 44 × 44 (`touchTarget`), fondo `bg/subtle`,
   * radio `radii.md`, ícono `iconSize.lg` en `icon/default`.
   */
  variant?: IconButtonVariant;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** Botón de solo ícono del DS. Para acciones con texto usar `buttonStyle`. */
export default function IconButton({ icon, accessibilityLabel, onPress, variant = "subtle", disabled, style }: IconButtonProps) {
  return (
    <TouchableOpacity accessibilityRole="button" accessibilityLabel={accessibilityLabel} accessibilityState={{ disabled: !!disabled }} disabled={disabled}
      activeOpacity={ds.opacity.pressed} onPress={onPress} style={[styles.base, styles[variant], disabled && styles.disabled, style]}>
      <Icon name={icon} size={ds.iconSize.lg} color={ds.colors.icon.default} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  base: { width: ds.touchTarget, height: ds.touchTarget, alignItems: "center", justifyContent: "center" },
  subtle: { borderRadius: ds.radii.md, backgroundColor: ds.colors.bg.subtle },
  disabled: { opacity: ds.opacity.disabled },
});
