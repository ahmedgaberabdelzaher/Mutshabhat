export const colors = {
  background: '#FBF8F1',
  surface: '#FFFFFF',
  /** Segmented controls / tab tracks (Figma bg/surface-2). */
  surface2: '#F3EEE2',
  /** Bottom-sheet backdrop (Figma bg/scrim). */
  scrim: 'rgba(31, 27, 22, 0.6)',
  border: '#E6DFCF',
  text: '#1F1B16',
  textMuted: '#6B6255',
  primary: '#1E6B52',
  primaryText: '#FFFFFF',
  highlight: '#FFE08A',
  highlightText: '#7A2E00',
  letterHighlight: '#F4A259',
  draft: '#8A6D3B',
  draftBg: '#FFF3D6',
  underReview: '#1F5F99',
  underReviewBg: '#E1EEFB',
  approved: '#1E6B52',
  approvedBg: '#DFF3EA',
  rejected: '#A12A2A',
  rejectedBg: '#FBE3E3',
} as const;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 } as const;

export const MAX_CONTENT_WIDTH = 760;
