import React, { useEffect, useState } from "react";
import { Image, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { Text } from "../Typography";
import { VIBES_LOGO } from "../../src/constants/brandAssets";
import * as ds from "../../src/theme/tokens";

type ThumbProps = {
  uri?: string | null;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
};

/**
 * Miniatura con el logo de Vibes (`VIBES_LOGO`, asset local) visible detrás de la foto
 * mientras esta carga y si falla (`onError`). La foto se pinta encima, en cover.
 */
export default function ThumbImage({ uri, style, accessibilityLabel }: ThumbProps) {
  const trimmed = typeof uri === "string" ? uri.trim() : "";
  const [failed, setFailed] = useState(!trimmed);

  useEffect(() => {
    setFailed(!trimmed);
  }, [trimmed]);

  return (
    <View style={[styles.box, style]}>
      <Image source={VIBES_LOGO} resizeMode="contain" style={styles.fill} accessible={false} />
      {trimmed && !failed ? (
        <Image
          source={{ uri: trimmed }}
          resizeMode="cover"
          accessibilityLabel={accessibilityLabel}
          onError={() => setFailed(true)}
          style={styles.fill}
        />
      ) : null}
    </View>
  );
}

/**
 * Fallback de sesión sin foto (Layla 2/12): misma geometría que la miniatura, fondo
 * `bg/avatarInitials`, inicial en `text/heading` (semibold) `text/primary`.
 */
export function InitialThumb({ name, size, style }: { name: string; size: number; style?: StyleProp<ViewStyle> }) {
  const initial = Array.from(name.trim())[0]?.toLocaleUpperCase() ?? "";
  return (
    <View
      accessibilityRole="image"
      accessibilityLabel={name}
      style={[styles.box, { width: size, height: size, backgroundColor: ds.colors.bg.avatarInitials }, style]}
    >
      {initial ? <Text style={styles.initial}>{initial}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { overflow: "hidden", alignItems: "center", justifyContent: "center", backgroundColor: ds.colors.bg.subtle, borderRadius: ds.radii.md },
  fill: { ...StyleSheet.absoluteFillObject, width: "100%", height: "100%" },
  initial: { ...ds.textStyles.heading, color: ds.colors.text.primary },
});
