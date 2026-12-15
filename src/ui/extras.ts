import { initAudio } from './audio';
import { initCat } from './cat';
import { initCursor } from './cursor';

// Decorative extras, loaded after first paint (see runtime/boot.ts).
export function initExtras() { initAudio(); initCursor(); initCat(); }
