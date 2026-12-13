// بروكسي الإحصائيات: المفتاح بييجي مع كل طلب (?k= أو هيدر x-stats-key) وبيتمرر للوركر.
// مفيش كوكي ومفيش تخزين على العميل.
const AGG = 'https://sharia-law-stats.sharia-law.workers.dev/agg';
export async function onRequestGet({ request }) {
  const url = new URL(request.url);
  const fromQuery = url.searchParams.get('k') || '';
  const key = fromQuery || (request.headers.get('x-stats-key') || '');
  const jsonHeaders = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' };
  if (!key) return new Response(JSON.stringify({ error: 'no_key' }), { status: 401, headers: jsonHeaders });

  const days = url.searchParams.get('days') || '30';
  const res = await fetch(AGG + '?days=' + encodeURIComponent(days) + '&k=' + encodeURIComponent(key), {
    headers: { 'cache-control': 'no-store' }
  });
  const body = await res.text();
  return new Response(body, { status: res.status, headers: jsonHeaders });
}

export async function onRequestPost(context) {
  return onRequestGet(context);
}
