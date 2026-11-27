// Shared chart styling so the dashboard charts follow the light and dark tokens.
export const TOOLTIP_STYLE = {
  borderRadius: 14,
  border: "none",
  background: "var(--neo-surface-inset)",
  color: "var(--neo-ink)",
  boxShadow: "0 12px 30px rgba(20, 26, 40, 0.18)",
  fontSize: 12,
  padding: "8px 10px",
};

// currentColor resolves from the wrapper, so axis text follows the theme.
export const AXIS_TICK = { fontSize: 11, fill: "currentColor" };
export const GRID_STROKE = "rgba(148, 163, 184, 0.28)";
export const CURSOR_FILL = "rgba(109, 132, 238, 0.08)";

export const CHART_COLORS = {
  ok: "#35a884",
  danger: "#d76a7f",
  accent: "#6d84ee",
  violet: "#8b6fd6",
  warn: "#d9a44f",
};