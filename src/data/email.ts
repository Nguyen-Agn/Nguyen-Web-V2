// Server-only (build time): imported by .astro files, never by client scripts.
// Obfuscation only (not security): base64, split into pieces, joined on click (src/ui/contact.ts).
const b64 = Buffer.from(import.meta.env.PUBLIC_CONTACT_EMAIL ?? '').toString('base64');
export const emailParts = [b64.slice(0, 8), b64.slice(8, 16), b64.slice(16)].join('|');
