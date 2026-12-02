import React, { useRef, useState } from "react";
import type { LayoutChangeEvent } from "react-native";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Text } from "../Typography";
import Icon from "../Icon";
import AnimatedSheetModal from "../AnimatedSheetModal";
import type { ActivitiesView } from "../../src/activities/myBookings";
import * as ds from "../../src/theme/tokens";

type MenuItem = { view: ActivitiesView; title: string; subtitle: string; icon: React.ComponentProps<typeof Icon>["name"] };

type Props = {
  view: ActivitiesView;
  /** Punto coral junto al título: hay algo para confirmar o pagar. */
  pending?: boolean;
  mineSubtitle: string;
  exploreSubtitle: string;
  onChange: (view: ActivitiesView) => void;
  /** Acción a la derecha del título (toggle lista/calendario o crear clase). */
  right?: React.ReactNode;
};

const TITLES: Record<ActivitiesView, string> = { mine: "Mis actividades", explore: "Explorar" };
/* Distancia entre el título y el menú (Figma P4.2: menú en top 116, header termina en 108). */
const MENU_GAP = ds.spacing[2];
/* Punto de "requiere acción" (Figma P4 · dot pendiente: 10). */
const DOT = 10;

/**
 * Cabecera de Actividades (Prototipo 4): el título grande es el selector ("Mis actividades ⌄" /
 * "Explorar ⌄") y abre un menú chico con las dos vistas, sobre un scrim. Sin pestañas internas.
 */
export default function ActivitiesHeader({ view, pending = false, mineSubtitle, exploreSubtitle, onChange, right }: Props) {
  const anchor = useRef<View>(null);
  const insets = useSafeAreaInsets();
  const [menu, setMenu] = useState<{ top: number; left: number } | null>(null);
  const items: MenuItem[] = [
    { view: "mine", title: TITLES.mine, subtitle: mineSubtitle, icon: "calendar-outline" },
    { view: "explore", title: TITLES.explore, subtitle: exploreSubtitle, icon: "compass-outline" },
  ];
  const open = () => {
    const fallback = { top: insets.top + ds.componentSize.button.lg + ds.spacing[8], left: ds.spacing[5] };
    if (!anchor.current) { setMenu(fallback); return; }
    anchor.current.measureInWindow((x, y, _width, height) => {
      setMenu(Number.isFinite(y) && height > 0 ? { top: y + height + MENU_GAP, left: x } : fallback);
    });
  };
  // Título en una línea: si no entra junto al chevron (y el punto) y la acción de la derecha, se achica
  // de `text/display` (34) hasta `componentSize.displayTitleMin` (28); recién ahí elipsis (Layla 1/12).
  // Se mide el ancho natural con una copia invisible y el espacio libre con el ancho de la cabecera.
  const [headerWidth, setHeaderWidth] = useState(0);
  const [rightWidth, setRightWidth] = useState(0);
  const [natural, setNatural] = useState({ text: "", width: 0 });
  const title = TITLES[view];
  const extras = ds.iconSize.lg + ds.spacing[1] + (pending ? DOT + ds.spacing[1] : 0) + (right ? rightWidth + ds.spacing[2] : 0);
  const space = headerWidth - extras;
  const base = ds.textStyles.display.fontSize;
  const fit = natural.text === title && natural.width > 0 && space > 0 ? space / natural.width : 1;
  const fontSize = Math.max(ds.componentSize.displayTitleMin, Math.min(base, Math.floor(base * Math.min(1, fit))));
  const scaled = fontSize === base ? null : { fontSize, lineHeight: Math.round(ds.textStyles.display.lineHeight * fontSize / base) };
  const choose = (next: ActivitiesView) => {
    setMenu(null);
    if (next !== view) onChange(next);
  };
  return (
    <View style={styles.header} onLayout={(event: LayoutChangeEvent) => setHeaderWidth(event.nativeEvent.layout.width)}>
      <View style={styles.measure} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Text key={title} style={styles.title} numberOfLines={1} onLayout={(event: LayoutChangeEvent) => setNatural({ text: title, width: event.nativeEvent.layout.width })}>{title}</Text>
      </View>
      <TouchableOpacity
        ref={anchor}
        accessibilityRole="button"
        accessibilityLabel={`${TITLES[view]}. Cambiar de vista`}
        accessibilityHint="Abre el menú con Mis actividades y Explorar"
        accessibilityState={{ expanded: !!menu }}
        activeOpacity={ds.opacity.pressed}
        onPress={open}
        style={styles.switcher}
      >
        <View style={[styles.titleBox, { height: fontSize }]}>
          <Text accessibilityRole="header" style={[styles.title, scaled, { lineHeight: fontSize }]} numberOfLines={1}>{title}</Text>
        </View>
        <View style={[styles.mark, { height: fontSize }]}>
          <Icon name="chevron-down" size={ds.iconSize.lg} color={ds.colors.icon.default} />
        </View>
        {pending ? <View style={[styles.mark, { height: fontSize }]}><View style={styles.dot} accessibilityLabel="Tenés algo para confirmar o pagar" /></View> : null}
      </TouchableOpacity>
      {right ? <View onLayout={(event: LayoutChangeEvent) => setRightWidth(event.nativeEvent.layout.width)}>{right}</View> : null}
      {/* ds-lint-allow safe-area: el menú se posiciona con measureInWindow, que ya incluye el inset superior */}
      <AnimatedSheetModal
        visible={!!menu}
        onClose={() => setMenu(null)}
        fullScreen
        offsetY={-ds.spacing[2]}
        sheetStyle={[styles.menu, menu ? { top: menu.top, left: menu.left } : null]}
      >
        <View accessibilityRole="menu" style={styles.menuItems}>
          {items.map(item => {
            const selected = item.view === view;
            return (
              <TouchableOpacity
                key={item.view}
                accessibilityRole="menuitem"
                accessibilityLabel={`${item.title}. ${item.subtitle}`}
                accessibilityState={{ selected }}
                activeOpacity={ds.opacity.pressed}
                onPress={() => choose(item.view)}
                style={[styles.item, selected && styles.itemSelected]}
              >
                <Icon name={item.icon} size={ds.iconSize.lg} color={ds.colors.icon.default} />
                <View style={styles.itemCopy}>
                  <Text style={styles.itemTitle} numberOfLines={1}>{item.title}</Text>
                  <Text style={styles.itemSubtitle} numberOfLines={1}>{item.subtitle}</Text>
                </View>
                {selected ? <Icon name="checkmark" size={ds.iconSize.md} color={ds.colors.icon.default} /> : null}
              </TouchableOpacity>
            );
          })}
        </View>
      </AnimatedSheetModal>
    </View>
  );
}

const styles = StyleSheet.create({
  /* Cabecera de 52 (Figma P4 · header). */
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: ds.spacing[2], minHeight: 52 },
  switcher: { flexShrink: 1, flexDirection: "row", alignItems: "center", gap: ds.spacing[1], minHeight: ds.touchTarget },
  title: { flexShrink: 1, ...ds.textStyles.display, color: ds.colors.text.primary, includeFontPadding: false, textAlignVertical: "center" },
  /* El chevron y el punto comparten la altura del cuerpo de la letra (fontSize, no el interlineado), para centrarse con el título también cuando se achica a 28. */
  titleBox: { flexShrink: 1, justifyContent: "center" },
  mark: { justifyContent: "center", alignItems: "center" },
  /* Copia invisible sin ancho fijo, solo para medir el ancho natural del título. */
  measure: { position: "absolute", top: 0, left: 0, width: 1000, flexDirection: "row", alignItems: "flex-start", opacity: ds.opacity.none },
  /* Punto de "requiere acción" (Figma P4 · dot pendiente: 10). */
  dot: { width: DOT, height: DOT, borderRadius: ds.radii.pill, backgroundColor: ds.colors.base.coral },
  /* Menú del título (Figma P4.2 · 280 de ancho). */
  menu: { position: "absolute", width: 280, padding: ds.spacing[2], borderRadius: ds.radii.lg, backgroundColor: ds.colors.bg.surface, ...ds.shadows.md },
  menuItems: { gap: ds.spacing[1] },
  item: { flexDirection: "row", alignItems: "center", gap: ds.spacing[3], padding: ds.spacing[3], borderRadius: ds.radii.md },
  itemSelected: { backgroundColor: ds.colors.bg.selected },
  itemCopy: { flex: 1, gap: ds.spacing[0] },
  itemTitle: { ...ds.textStyles.subtitle, color: ds.colors.text.primary },
  itemSubtitle: { ...ds.textStyles.caption, color: ds.colors.text.secondary },
});
