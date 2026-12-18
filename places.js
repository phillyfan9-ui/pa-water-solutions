// Google Places API (New) proxy: address autocomplete + place details.
// The key stays server-side (env GOOGLE_PLACES_API_KEY). With no key, everything returns empty so the site still works.
const CONFIG = require('./config');
const BASE = 'https://places.googleapis.com/v1';
const key = () => process.env.GOOGLE_PLACES_API_KEY || '';
const cleanSession = s => (/^[A-Za-z0-9_-]{8,64}$/.test(s || '') ? s : undefined);
const stripUSA = s => String(s || '').replace(/,\s*USA$/, '');

async function call(path, opts, timeoutMs = 6000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const r = await fetch(BASE + path, { ...opts, signal: ctrl.signal, headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': key(), ...(opts.headers || {}) } });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(`Places API ${r.status}: ${d?.error?.status || ''} ${d?.error?.message || ''}`.trim());
    return d;
  } finally { clearTimeout(t); }
}

async function autocomplete(q, session) {
  q = String(q || '').trim().slice(0, 200);
  if (!key() || q.length < 3) return { suggestions: [] };
  const body = {
    input: q,
    includedRegionCodes: ['us'],
    includedPrimaryTypes: ['street_address', 'premise', 'subpremise'],
    // Bias toward the service area: 50 km around the Phoenixville base (Places max radius is 50 km).
    locationBias: { circle: { center: { latitude: CONFIG.BASE.lat, longitude: CONFIG.BASE.lon }, radius: 50000 } },
    sessionToken: cleanSession(session),
  };
  const d = await call('/places:autocomplete', { method: 'POST', body: JSON.stringify(body) });
  const suggestions = (d.suggestions || []).map(s => s.placePrediction).filter(Boolean).slice(0, 5).map(p => ({
    placeId: p.placeId,
    text: stripUSA(p.text?.text),
    main: p.structuredFormat?.mainText?.text || '',
    secondary: stripUSA(p.structuredFormat?.secondaryText?.text),
  }));
  return { suggestions };
}

// Details call (formattedAddress only, ends the billing session) so the picked address includes the ZIP.
async function details(placeId, session) {
  if (!key() || !/^[A-Za-z0-9_-]{10,300}$/.test(placeId || '')) return { address: null };
  const s = cleanSession(session);
  const d = await call(`/places/${encodeURIComponent(placeId)}${s ? '?sessionToken=' + s : ''}`, { method: 'GET', headers: { 'X-Goog-FieldMask': 'formattedAddress' } });
  return { address: stripUSA(d.formattedAddress) || null };
}

module.exports = { autocomplete, details };
