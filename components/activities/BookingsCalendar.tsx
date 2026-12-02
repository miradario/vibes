import React, { useState } from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { Text } from "../Typography";
import Icon from "../Icon";
import SegmentedControl from "../ui/SegmentedControl";
import { WEEKDAY_INITIALS, monthGrid, monthOf, monthShortTitle, monthTitle, weekDays, weekTitle, type CalendarMode, type DotKind } from "../../src/activities/myBookings";
import * as ds from "../../src/theme/tokens";

/** Colores de la leyenda (Figma P4 · Leyenda): clase mustard, sesión azul, requiere acción coral, cancelada gris. */
export const DOT_COLORS: Record<DotKind, string> = {
  class: ds.colors.base.mustard,
  session: ds.colors.base.blue,
  action: ds.colors.base.coral,
  cancelled: ds.colors.text.secondary,
};
const DOT_LABELS: Record<DotKind, string> = { class: "Clase", session: "Sesión", action: "Requiere acción", cancelled: "Cancelada" };

type Props = {
  mode: CalendarMode;
  onModeChange: (mode: CalendarMode) => void;
  /** Día de referencia (`YYYY-MM-DD`): define el mes o la semana visibles. */
  anchor: string;
  onAnchorChange: (key: string) => void;
  /** Día elegido (solo en Mes). */
  selected?: string;
  onSelect?: (key: string) => void;
  today: string;
  dots: (key: string) => DotKind[];
};

/** Calendario de Mis actividades (P4.9–P4.12): Mes (grilla L–D) o Semana (tira de 7 días), con puntos y leyenda. */
export default function BookingsCalendar({ mode, onModeChange, anchor, onAnchorChange, selected, onSelect, today, dots }: Props) {
  const month = monthOf(anchor);
  // Título en una sola línea, sin cortar y sin mover las flechas (Layla 1/12): se mide el ancho
  // natural del título completo; si no entra, "Sep 2026"; como último recurso se achica (mín. 80%).
  // El ancho medido queda atado al texto actual para no usar la medida de un mes más corto.
  const [space, setSpace] = useState(0);
  const [measured, setMeasured] = useState({ text: "", width: 0 });
  const full = mode === "month" ? monthTitle(month) : weekTitle(anchor);
  const fullWidth = measured.text === full ? measured.width : 0;
  const title = mode === "month" && (fullWidth === 0 || (space > 0 && fullWidth > space)) ? monthShortTitle(month) : full;
  const weeks = mode === "month" ? monthGrid(month) : [weekDays(anchor)];
  const step = (delta: number) => {
    if (mode === "week") {
      const [year, m, d] = anchor.split("-").map(Number);
      const date = new Date(Date.UTC(year, m - 1, d + delta * 7, 12));
      onAnchorChange(date.toISOString().slice(0, 10));
    } else {
      const [year, m] = month.split("-").map(Number);
      onAnchorChange(new Date(Date.UTC(year, m - 1 + delta, 1, 12)).toISOString().slice(0, 10));
    }
  };
  return (
    <View style={styles.root}>
      <View style={styles.nav}>
        <View style={styles.navTitleBox} onLayout={event => setSpace(event.nativeEvent.layout.width)}>
          <View style={styles.measure} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <Text key={full} style={styles.navTitle} numberOfLines={1} onLayout={event => setMeasured({ text: full, width: event.nativeEvent.layout.width })}>{full}</Text>
          </View>
          <Text accessibilityRole="header" accessibilityLabel={mode === "month" ? monthTitle(month) : undefined} style={styles.navTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
            {title}
          </Text>
        </View>
        <SegmentedControl
          variant="compact"
          options={[{ key: "month", label: "Mes" }, { key: "week", label: "Semana" }] as const}
          selected={mode}
          onChange={onModeChange}
        />
        <TouchableOpacity accessibilityRole="button" accessibilityLabel={mode === "month" ? "Mes anterior" : "Semana anterior"} hitSlop={HIT} activeOpacity={ds.opacity.pressed} onPress={() => step(-1)} style={styles.arrow}>
          <Icon name="chevron-back" size={ds.iconSize.md} color={ds.colors.icon.default} />
        </TouchableOpacity>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel={mode === "month" ? "Mes siguiente" : "Semana siguiente"} hitSlop={HIT} activeOpacity={ds.opacity.pressed} onPress={() => step(1)} style={styles.arrow}>
          <Icon name="chevron-forward" size={ds.iconSize.md} color={ds.colors.icon.default} />
        </TouchableOpacity>
      </View>
      <View style={styles.grid}>
        <View style={styles.week}>
          {WEEKDAY_INITIALS.map((initial, index) => <Text key={index} style={styles.weekday}>{initial}</Text>)}
        </View>
        {weeks.map(days => (
          <View key={days[0]} style={styles.week}>
            {days.map(key => {
              // Fuera del mes va gris, salvo hoy: siempre contraste completo y anillo (Figma P4.9).
              const outside = mode === "month" && monthOf(key) !== month;
              const isSelected = mode === "month" && key === selected;
              const kinds = dots(key);
              const label = `${Number(key.slice(8, 10))}${kinds.length ? `, ${kinds.map(kind => DOT_LABELS[kind]).join(", ")}` : ""}${key === today ? ", hoy" : ""}`;
              const content = (
                <>
                  <Text style={[styles.day, outside && key !== today && styles.outside]}>{Number(key.slice(8, 10))}</Text>
                  <View style={styles.dots}>
                    {kinds.map(kind => <View key={kind} style={[styles.dot, { backgroundColor: DOT_COLORS[kind] }]} />)}
                  </View>
                </>
              );
              const cellStyle = [styles.cell, key === today && styles.today, isSelected && styles.selected];
              return onSelect && mode === "month" ? (
                <TouchableOpacity key={key} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: isSelected }} activeOpacity={ds.opacity.pressed} onPress={() => onSelect(key)} style={cellStyle}>
                  {content}
                </TouchableOpacity>
              ) : (
                <View key={key} accessible accessibilityLabel={label} style={cellStyle}>{content}</View>
              );
            })}
          </View>
        ))}
      </View>
      <View style={styles.legend}>
        {(Object.keys(DOT_LABELS) as DotKind[]).map(kind => (
          <View key={kind} style={styles.legendItem}>
            <View style={[styles.dot, styles.legendDot, { backgroundColor: DOT_COLORS[kind] }]} />
            <Text style={styles.legendText}>{DOT_LABELS[kind]}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const HIT = { top: 6, bottom: 6, left: 6, right: 6 };
const styles = StyleSheet.create({
  root: { gap: ds.spacing[4] },
  /* Fila del mes/semana (Figma P4.9 · calNav): alto 40, gap 6 (así "Diciembre 2026" entra a 390). */
  nav: { flexDirection: "row", alignItems: "center", gap: ds.spacing["1.5"], height: 40 },
  navTitleBox: { flex: 1, minWidth: 0, overflow: "hidden" },
  navTitle: { ...ds.textStyles.heading, color: ds.colors.text.primary },
  /* Copia invisible sin ancho fijo, solo para medir el título completo. */
  measure: { position: "absolute", top: 0, left: 0, width: 1000, flexDirection: "row", alignItems: "flex-start", opacity: ds.opacity.none },
  /* Flechas 32 × 32 (Figma P4.9 · Anterior/Siguiente). */
  arrow: { width: 32, height: 32, borderRadius: ds.radii.md, backgroundColor: ds.colors.bg.subtle, alignItems: "center", justifyContent: "center" },
  grid: { gap: ds.spacing[1] },
  week: { flexDirection: "row", gap: ds.spacing[1] },
  weekday: { flex: 1, textAlign: "center", ...ds.textStyles.caption, color: ds.colors.text.secondary },
  /* Celda de día (Figma P4.9): alto 46. */
  cell: { flex: 1, height: 46, borderRadius: ds.radii.md, alignItems: "center", justifyContent: "center", gap: ds.spacing[1], borderWidth: 1, borderColor: "transparent" },
  today: { borderColor: ds.colors.border.default },
  selected: { backgroundColor: ds.colors.bg.selected, borderColor: ds.colors.border.selected },
  day: { ...ds.textStyles.label, color: ds.colors.text.primary },
  outside: { opacity: ds.opacity.disabled },
  /* Puntos de 6 (Figma P4 · leyenda/dots). */
  dots: { flexDirection: "row", gap: ds.spacing["0.5"], height: 6 },
  dot: { width: 6, height: 6, borderRadius: ds.radii.pill },
  legend: { flexDirection: "row", flexWrap: "wrap", columnGap: ds.spacing[3], rowGap: ds.spacing[1] },
  legendItem: { flexDirection: "row", alignItems: "center", gap: ds.spacing[1] },
  legendDot: { width: 8, height: 8 },
  legendText: { ...ds.textStyles.caption, color: ds.colors.text.secondary },
});
