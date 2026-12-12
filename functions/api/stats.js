// بروكسي الإحصائيات: المفتاح بيتقرأ من الكوكي (أو ?k= مرة واحدة) على السيرفر،
// فالصفحة نفسها مش بتحتاج تحتفظ بالمفتاح عشان تجيب الأرقام.
const AGG = 'https://sharia-law-stats.sharia-law.workers.dev/agg';
const COOKIE = 'mk_stats_key';
const YEAR = 31536000;

function getCookie(request, name) {
  const raw = request.headers.get('Cookie') || '';
  const m = raw.match(new RegExp('(?:^|;\\s*)' + name + '=([^;]+)'));
  if (!m) return '';
  try { return decodeURIComponent(m[1]); } catch (e) { return m[1]; }
}

export async function onRequestGet({ request }) {
  const url = new URL(request.url);
  const fromQuery = url.searchParams.get('k') || '';
  const key = fromQuery || getCookie(request, COOKIE);
  const jsonHeaders = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' };
  if (!key) return new Response(JSON.stringify({ error: 'no_key' }), { status: 401, headers: jsonHeaders });

  const days = url.searchParams.get('days') || '30';
  const res = await fetch(AGG + '?days=' + encodeURIComponent(days) + '&k=' + encodeURIComponent(key), {
    headers: { 'cache-control': 'no-store' }
  });
  const body = await res.text();
  const headers = { ...jsonHeaders };
  if (fromQuery && res.ok) {
    headers['set-cookie'] = COOKIE + '=' + encodeURIComponent(fromQuery) + '; Max-Age=' + YEAR + '; Path=/; SameSite=Lax; Secure';
  }
  return new Response(body, { status: res.status, headers });
}

export async function onRequestPost(context) {
  return onRequestGet(context);
}
