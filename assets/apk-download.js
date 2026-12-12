(() => {
  const worker = 'https://sharia-law-dl.sharia-law.workers.dev';
  const pages = 'https://mkapps-store.pages.dev';
  const downloadPath = '/downloads/';
  const fallback = { versionName: '1.3.10', apkUrl: 'https://sharia-law-dl.sharia-law.workers.dev/sharia-law-1.3.10-2025-universal.apk', apkUrl64: 'https://sharia-law-dl.sharia-law.workers.dev/sharia-law-1.3.10-2025-universal.apk', apkUrl32: 'https://sharia-law-dl.sharia-law.workers.dev/sharia-law-1.3.10-2025-universal.apk' };
  const apk = (value) => {
    try {
      const url = new URL(value);
      const path = url.origin === worker ? url.pathname.slice(1)
        : url.origin === pages && url.pathname.startsWith(downloadPath) ? url.pathname.slice(downloadPath.length) : '';
      return /^[A-Za-z0-9_-][A-Za-z0-9._-]*\.apk$/.test(path) ? path : '';
    } catch { return ''; }
  };
  const getManifest = async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    try {
      const response = await fetch('downloads/app/version.json', {
        cache: 'no-store', signal: controller.signal
      });
      if (!response.ok) return fallback;
      const data = await response.json();
      return typeof data?.versionName === 'string' && apk(data.apkUrl64) && apk(data.apkUrl32) ? data : fallback;
    } catch { return fallback; } finally { clearTimeout(timer); }
  };
  const setLink = (selector, href) => {
    document.querySelectorAll(selector).forEach(link => {
      link.href = href;
      link.removeAttribute('aria-disabled');
    });
  };
  getManifest().then(data => {
    const uni = apk(data.apkUrl);
    if (uni) {
      setLink('[data-apk="universal"]', `${worker}/${uni}`);
    }
    for (const bits of ['64', '32']) {
      const name = apk(data[`apkUrl${bits}`]);
      setLink(`[data-apk="${bits}"]`, `${worker}/${name}`);
    }
    document.querySelectorAll('[data-apk-version]').forEach(el => { el.textContent = data.versionName; });
  });
})();
