import { StyleSheet } from "react-native";
import * as ds from "../../src/theme/tokens";

/**
 * Explorar (Actividades P4.4 / P4.13). Campo de búsqueda = Input type=search del DS (Figma 4:111):
 * alto 48, padding X spacing/4, radio md, borde border/default, bg/surface, texto body y
 * placeholder text/secondary, ícono 20. Botón Filtros: 44, bg/subtle, radio lg, ícono 24.
 * Todavía no hay `<Input>` en código; estos presets evitan divergir hasta que exista.
 */
export const exploreStyles = StyleSheet.create({
  searchRow: { flexDirection: "row", alignItems: "center", gap: ds.spacing[2] },
  field: { flex: 1, flexDirection: "row", alignItems: "center", gap: ds.spacing[2], minHeight: ds.componentSize.button.md, paddingHorizontal: ds.spacing[4], borderRadius: ds.radii.md, borderWidth: 1, borderColor: ds.colors.border.default, backgroundColor: ds.colors.bg.surface },
  input: { flex: 1, minHeight: ds.componentSize.button.md, ...ds.textStyles.body, color: ds.colors.text.primary },
  clear: { width: ds.touchTarget, height: ds.touchTarget, marginRight: -ds.spacing[3], alignItems: "center", justifyContent: "center" },
  filter: { width: ds.touchTarget, height: ds.touchTarget, borderRadius: ds.radii.lg, backgroundColor: ds.colors.bg.subtle, alignItems: "center", justifyContent: "center" },
  /* Grupo Filtros: selector Clases / Sesiones + chips, gap spacing/3. */
  filters: { gap: ds.spacing[3] },
});
