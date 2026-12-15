import type { APIRoute } from 'astro';
// Built from `site` so it follows the real domain once astro.config.mjs is updated.
export const GET: APIRoute = ({ site }) => new Response(`User-agent: *\nAllow: /\n\nSitemap: ${new URL('/sitemap-index.xml', site).href}\n`);
