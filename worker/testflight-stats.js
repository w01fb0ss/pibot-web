// Aggregate TestFlight numbers for the iOS public beta, read from the App Store Connect API.
// Only counts leave this module: tester names and emails are never requested beyond a page of one.
const ASC = 'https://api.appstoreconnect.apple.com';
const APP_ID = '6842833837';
const CACHE_KEY = 'https://pibot.space/__cache/ios-beta-stats';
const CACHE_SECONDS = 3600;
const MAX_BUILDS = 20;

const b64url = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64urlText = text => b64url(new TextEncoder().encode(text));

async function token(env) {
  const pem = env.ASC_PRIVATE_KEY.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
  const der = Uint8Array.from(atob(pem), c => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const now = Math.floor(Date.now() / 1000);
  const unsigned = `${b64urlText(JSON.stringify({ alg: 'ES256', kid: env.ASC_KEY_ID, typ: 'JWT' }))}.${b64urlText(JSON.stringify({ iss: env.ASC_ISSUER_ID, iat: now, exp: now + 600, aud: 'appstoreconnect-v1' }))}`;
  // WebCrypto returns the raw r||s form that JWS ES256 expects.
  const signature = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, new TextEncoder().encode(unsigned));
  return `${unsigned}.${b64url(signature)}`;
}

async function readCounts(env) {
  const bearer = await token(env);
  const get = async path => {
    const response = await fetch(ASC + path, { headers: { Authorization: `Bearer ${bearer}` }, signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error(`asc_${response.status}`);
    return response.json();
  };
  const count = n => (Number.isSafeInteger(n) && n >= 0 ? n : 0);
  const groups = await get(`/v1/apps/${APP_ID}/betaGroups?fields[betaGroups]=isInternalGroup&limit=50`);
  let testers = 0;
  for (const group of groups.data ?? []) {
    if (group.attributes?.isInternalGroup) continue;
    const page = await get(`/v1/betaGroups/${encodeURIComponent(group.id)}/betaTesters?fields[betaTesters]=state&limit=1`);
    testers += count(page.meta?.paging?.total);
  }
  const builds = await get(`/v1/builds?filter[app]=${APP_ID}&sort=-uploadedDate&limit=${MAX_BUILDS}&fields[builds]=version`);
  let installs = 0;
  for (const build of builds.data ?? []) {
    const usage = await get(`/v1/builds/${encodeURIComponent(build.id)}/metrics/betaBuildUsages`);
    for (const row of usage.data ?? []) for (const point of row.dataPoints ?? []) installs += count(point.values?.installCount);
  }
  return { kind: 'ios-beta', source: 'testflight', testers, installs, asOf: new Date().toISOString() };
}

export async function iosBetaStats(request, env, ctx) {
  const headers = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };
  if (request.method !== 'GET') return new Response('Method not allowed', { status: 405, headers: { Allow: 'GET' } });
  if (!env.ASC_KEY_ID || !env.ASC_ISSUER_ID || !env.ASC_PRIVATE_KEY)
    return Response.json({ error: 'ios_beta_stats_not_configured' }, { status: 503, headers });
  const cache = caches.default;
  const hit = await cache.match(CACHE_KEY);
  if (hit) return Response.json(await hit.json(), { headers });
  try {
    const body = await readCounts(env);
    ctx.waitUntil(cache.put(CACHE_KEY, Response.json(body, { headers: { 'Cache-Control': `public, max-age=${CACHE_SECONDS}` } })));
    return Response.json(body, { headers });
  } catch {
    // Apple being slow or a revoked key only hides the iOS tile; downloads and click stats are unaffected.
    return Response.json({ error: 'ios_beta_stats_unavailable' }, { status: 503, headers });
  }
}
