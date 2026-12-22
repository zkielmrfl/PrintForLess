import type { APIRoute } from 'astro';
import { loadLocalServiceHighlights } from '../lib/local-products';

export const GET: APIRoute = async () => Response.json(await loadLocalServiceHighlights(), {
  headers: { 'Access-Control-Allow-Origin': '*' },
});
