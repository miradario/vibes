import { StyleSheet } from "react-native";
import * as ds from "../../src/theme/tokens";

/**
 * Explorar (Actividades P4.4 / P4.13). El buscador es `<Input variant="search">` del DS (ocupa el
 * resto de la fila con `field`). Botón Filtros: 44, bg/subtle, radio lg, ícono 24.
 */
export const exploreStyles = StyleSheet.create({
  searchRow: { flexDirection: "row", alignItems: "center", gap: ds.spacing[2] },
  field: { flex: 1 },
  filter: { width: ds.touchTarget, height: ds.touchTarget, borderRadius: ds.radii.lg, backgroundColor: ds.colors.bg.subtle, alignItems: "center", justifyContent: "center" },
  /* Grupo Filtros: selector Clases / Sesiones + chips, gap spacing/3. */
  filters: { gap: ds.spacing[3] },
});
