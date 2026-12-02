import React, { useEffect, useRef, useState } from "react";
import { Animated, Image, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { Text } from "../Typography";
import { VIBES_LOGO } from "../../src/constants/brandAssets";
import * as ds from "../../src/theme/tokens";

type ThumbProps = {
  uri?: string | null;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
};

/** Lado del logo respecto del thumbnail (Layla 2/12: 55–60 %); el resto queda de padding sobre `bg/subtle`. */
const LOGO_SIDE = "58%";

/**
 * Miniatura con el logo de Vibes (`VIBES_LOGO`, asset local) sobre `bg/subtle`, visible mientras
 * carga la foto y si falla. La foto queda visible apenas hay URI (salvo `onError`); un crossfade
 * de `motion.modal.sheetInOpacityDuration` (190) es una mejora si llega `onLoad`, no un requisito
 * para verla. No se oculta en `onLoadStart`: en iOS ese evento puede dispararse de nuevo después
 * de un `onLoad` de caché, o pelearse con `setValue` + `useNativeDriver`, y dejar la capa en 0.
 * Sin shimmer.
 */
export default function ThumbImage({ uri, style, accessibilityLabel }: ThumbProps) {
  const trimmed = typeof uri === "string" ? uri.trim() : "";
  const [failed, setFailed] = useState(false);
  const opacity = useRef(new Animated.Value(trimmed ? 1 : 0)).current;

  useEffect(() => {
    setFailed(false);
    opacity.setValue(trimmed ? 1 : 0);
  }, [trimmed, opacity]);

  const fadeIn = () => {
    Animated.timing(opacity, {
      toValue: 1,
      duration: ds.motion.modal.sheetInOpacityDuration,
      useNativeDriver: true,
    }).start();
  };

  return (
    <View style={[styles.box, style]}>
      <Image source={VIBES_LOGO} resizeMode="contain" style={styles.logo} accessible={false} />
      {trimmed && !failed ? (
        <Animated.View style={[styles.fill, { opacity }]} pointerEvents="none">
          <Image
            key={trimmed}
            source={{ uri: trimmed }}
            resizeMode="cover"
            accessibilityLabel={accessibilityLabel}
            onLoad={fadeIn}
            onLoadEnd={fadeIn}
            onError={() => setFailed(true)}
            style={styles.fill}
          />
        </Animated.View>
      ) : null}
    </View>
  );
}

/**
 * Fallback de sesión sin foto (Layla 2/12): misma geometría que la miniatura, fondo
 * `bg/avatarInitials`, inicial en `text/heading` (semibold) `text/primary`. Nunca el logo.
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
  logo: { width: LOGO_SIDE, height: LOGO_SIDE },
  fill: { ...StyleSheet.absoluteFillObject, width: "100%", height: "100%" },
  initial: { ...ds.textStyles.heading, color: ds.colors.text.primary },
});
