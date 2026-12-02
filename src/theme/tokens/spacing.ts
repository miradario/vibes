/**
 * Escala de 4 pt (DESIGN_SYSTEM.md §3.3). Pasos chicos `0.5` (2) y `0.75` (3) solo para insets
 * de controles compactos (SegmentedControl compacto, puntos del calendario; Layla 1/12) y `1.5`
 * (6) para la fila del mes del calendario (Figma P4.9 · calNav, gap 6).
 */
export const spacing = {
  0: 0,
  "0.5": 2,
  "0.75": 3,
  1: 4,
  "1.5": 6,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  8: 32,
  12: 48,
} as const;

export type SpaceToken = keyof typeof spacing;
