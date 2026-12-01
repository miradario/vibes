import React, { forwardRef } from "react";
import { StyleSheet, TouchableOpacity, View, type StyleProp, type TextInputProps, type ViewStyle } from "react-native";
import { TextInput } from "../Typography";
import Icon from "../Icon";
import * as ds from "../../src/theme/tokens";

export type InputVariant = "default" | "search";

type InputProps = Omit<TextInputProps, "style"> & {
  /** `search`: lupa a la izquierda y botón de limpiar cuando hay texto (Figma Input type=search, 4:111). */
  variant?: InputVariant;
  /** Con `search`, muestra el botón × (44) si hay texto. */
  onClear?: () => void;
  clearLabel?: string;
  /** Estilo del contenedor (p. ej. `flex: 1` dentro de una fila). */
  style?: StyleProp<ViewStyle>;
};

/**
 * Input del DS (Figma Input, 1/12): alto 48 (`componentSize.button.md`), padding X `spacing/4`,
 * radio `radii.md`, borde `border/default`, fondo `bg/surface`, texto `body` en `text/primary` y
 * placeholder `text/secondary`. Variante `search`: ícono `search` 20 a la izquierda, gap `spacing/2`.
 */
const Input = forwardRef<TextInput, InputProps>(function Input({ variant = "default", onClear, clearLabel = "Limpiar búsqueda", style, value, ...props }, ref) {
  const search = variant === "search";
  return (
    <View style={[styles.field, style]}>
      {search ? <Icon name="search" size={ds.iconSize.md} color={ds.colors.text.secondary} /> : null}
      <TextInput ref={ref} value={value} placeholderTextColor={ds.colors.text.secondary} returnKeyType={search ? "search" : props.returnKeyType}
        {...props} style={styles.input} />
      {search && onClear && value ? (
        <TouchableOpacity accessibilityRole="button" accessibilityLabel={clearLabel} activeOpacity={ds.opacity.pressed} onPress={onClear} style={styles.clear}>
          <Icon name="close" size={ds.iconSize.md} color={ds.colors.text.secondary} />
        </TouchableOpacity>
      ) : null}
    </View>
  );
});
export default Input;

const styles = StyleSheet.create({
  field: { flexDirection: "row", alignItems: "center", gap: ds.spacing[2], minHeight: ds.componentSize.button.md, paddingHorizontal: ds.spacing[4], borderRadius: ds.radii.md, borderWidth: 1, borderColor: ds.colors.border.default, backgroundColor: ds.colors.bg.surface },
  input: { flex: 1, minHeight: ds.componentSize.button.md, ...ds.textStyles.body, color: ds.colors.text.primary },
  clear: { width: ds.touchTarget, height: ds.touchTarget, marginRight: -ds.spacing[3], alignItems: "center", justifyContent: "center" },
});
