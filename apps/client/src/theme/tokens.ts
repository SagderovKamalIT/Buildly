export const colors = {
  background: "#fdfbf9",
  introTop: "#fc7011",
  introBottom: "#fd7213",
  introButton: "#f7650c",
  outline: "#dfddda",
  surface: "#fefefe",
  warmSurface: "#fdf3e8",
  track: "#ebebeb",
  success: "#0db411",
  successSurface: "#f0fbf1",
  yellow: "#fed029",
  brand: "#fe7422",
  primary: "#ff7c21",
  text: "#222222",
  textMuted: "#757472",
  border: "#f9f2ec",
  accent: "#b26bff",
  codeSurface: "#282238",
  codeEdge: "#53456c",
  codeText: "#faf3ff",
  codeMuted: "#cec0df",
} as const;

export const spacing = {
  headerGap: 16,
  screenInset: 33,
} as const;

export const radii = {
  button: 12,
  featureIcon: 9,
} as const;

export const sizes = {
  mobileFrameWidth: 402,
  buttonHeight: 46,
  featureIcon: 40,
} as const;

export const typography = {
  brand: { fontSize: 53, lineHeight: 67, fontWeight: "700", letterSpacing: -1.06 },
  featureTitle: { fontSize: 13, fontWeight: "700", letterSpacing: -0.26 },
  featureDescription: { fontSize: 10, fontWeight: "400", letterSpacing: 0.2 },
} as const;
