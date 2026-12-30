export const color = {
  primary: '#6D28D9',
  onPrimary: '#FFFFFF',
  primaryContainer: '#EDE9FE',
  onPrimaryContainer: '#4C1D95',
  secondary: '#523883',
  background: '#F8F7FA',
  surface: '#FFFFFF',
  surfaceLow: '#F3F0F7',
  surfaceContainer: '#EDE9F2',
  surfaceHighest: '#E4DFEB',
  onSurface: '#1D1A24',
  onSurfaceVariant: '#575262',
  outline: '#7B7486',
  outlineVariant: '#D4CEDB',
  error: '#BA1A1A',
  onError: '#FFFFFF',
  errorContainer: '#FFDAD6',
  onErrorContainer: '#93000A',
  success: '#15803D',
  warning: '#B45309',
  statusOffline: '#332F39',
  statusPending: '#B4440B',
  locationSaved: '#0F766E',
  locationSavedContainer: '#CCFBF1',
  onLocationSavedContainer: '#134E4A',
  infoContainer: '#E0F2FE',
  infoBorder: '#7DD3FC',
  onInfoContainer: '#0C4A6E',
} as const;

export const fontStack = {
  headline: '"Red Hat Text", system-ui, sans-serif',
  body: '"Instrument Sans", system-ui, sans-serif',
  mono: '"Spline Sans Mono", ui-monospace, monospace',
} as const;

export const layout = {
  columnMaxWidth: 448,
  headerHeight: 64,
  pageMargin: 20,
} as const;
