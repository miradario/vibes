import React, { useRef, useState } from "react";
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

const TITLES: Record<ActivitiesView, string> = { mine: "Mis reservas", explore: "Explorar" };
/* Distancia entre el título y el menú (Figma P4.2: menú en top 116, header termina en 108). */
const MENU_GAP = ds.spacing[2];

/**
 * Cabecera de Actividades (Prototipo 4): el título grande es el selector ("Mis reservas ⌄" /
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
  const choose = (next: ActivitiesView) => {
    setMenu(null);
    if (next !== view) onChange(next);
  };
  return (
    <View style={styles.header}>
      <TouchableOpacity
        ref={anchor}
        accessibilityRole="button"
        accessibilityLabel={`${TITLES[view]}. Cambiar de vista`}
        accessibilityHint="Abre el menú con Mis reservas y Explorar"
        accessibilityState={{ expanded: !!menu }}
        activeOpacity={ds.opacity.pressed}
        onPress={open}
        style={styles.switcher}
      >
        <Text accessibilityRole="header" style={styles.title} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>{TITLES[view]}</Text>
        <Icon name="chevron-down" size={ds.iconSize.lg} color={ds.colors.icon.default} />
        {pending ? <View style={styles.dot} accessibilityLabel="Tenés algo para confirmar o pagar" /> : null}
      </TouchableOpacity>
      {right}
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
  title: { flexShrink: 1, ...ds.textStyles.display, color: ds.colors.text.primary },
  /* Punto de "requiere acción" (Figma P4 · dot pendiente: 10). */
  dot: { width: 10, height: 10, borderRadius: ds.radii.pill, backgroundColor: ds.colors.base.coral },
  /* Menú del título (Figma P4.2 · 280 de ancho). */
  menu: { position: "absolute", width: 280, padding: ds.spacing[2], borderRadius: ds.radii.lg, backgroundColor: ds.colors.bg.surface, ...ds.shadows.md },
  menuItems: { gap: ds.spacing[1] },
  item: { flexDirection: "row", alignItems: "center", gap: ds.spacing[3], padding: ds.spacing[3], borderRadius: ds.radii.md },
  itemSelected: { backgroundColor: ds.colors.bg.selected },
  itemCopy: { flex: 1, gap: ds.spacing[0] },
  itemTitle: { ...ds.textStyles.subtitle, color: ds.colors.text.primary },
  itemSubtitle: { ...ds.textStyles.caption, color: ds.colors.text.secondary },
});
