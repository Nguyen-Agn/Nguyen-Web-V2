// Motion tokens from the report (CSS twins live in :root of global.css).
export const motion = {
  micro: { d: 0.2, e: 'power2.out' },
  reveal: { d: 0.9, e: 'expo.out' },
  morph: { d: 0.8, e: 'expo.inOut' },
  color: { d: 0.6, e: 'power2.inOut' },
  reducedFade: 0.12, // reduced motion: 2 x 0.12 s dip instead of flight
} as const;
