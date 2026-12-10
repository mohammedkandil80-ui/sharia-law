(() => {
  const worker = 'https://sharia-law-dl.sharia-law.workers.dev';
  const pages = 'https://mohammedkandil80-ui.github.io';
  const downloadPath = '/sharia-law/downloads/';
  const fallback = { versionName: '1.2.8', apkUrl64: `${worker}/sharia-law-1.2.8-arm64.apk`, size64: 25957883 };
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
      const response = await fetch('https://sharia-law-ai.sharia-law.workers.dev/app/version.json', {
        cache: 'no-store', signal: controller.signal
      });
      if (!response.ok) return fallback;
      const data = await response.json();
      return typeof data?.versionName === 'string' && apk(data.apkUrl64 || data.apkUrl) ? data : fallback;
    } catch { return fallback; } finally { clearTimeout(timer); }
  };
  const getBitness = async () => {
    // Prefer browser hints. Only use explicit ARM markers when hints are absent.
    try {
      const hints = navigator.userAgentData;
      if (hints?.getHighEntropyValues) {
        let timer;
        try {
          const data = await Promise.race([
            hints.getHighEntropyValues(['architecture', 'bitness']),
            new Promise(resolve => { timer = setTimeout(resolve, 1200); })
          ]);
          if (data?.architecture === 'arm' && /^(32|64)$/.test(data.bitness)) return data.bitness;
          if (data?.architecture) return '';
        } finally { clearTimeout(timer); }
      }
    } catch { /* Try explicit UA markers below. */ }
    const ua = navigator.userAgent;
    if (!/\bAndroid\b/i.test(ua)) return '';
    if (/\b(?:aarch64|arm64)\b/i.test(ua)) return '64';
    if (/\b(?:armv7l?|armeabi-v7a)\b/i.test(ua)) return '32';
    return '';
  };
  const setLink = (selector, href) => {
    document.querySelectorAll(selector).forEach(link => {
      link.href = href;
      link.removeAttribute('aria-disabled');
    });
  };
  Promise.all([getManifest(), getBitness()]).then(([data, bitness]) => {
    const name64 = apk(data.apkUrl64 || data.apkUrl);
    const name32 = apk(data.apkUrl32);
    const use32 = bitness === '32' && !!name32;
    const name = use32 ? name32 : name64;
    const size = use32 ? data.size32 : data.size64 || data.size;
    setLink('[data-apk="main"]', `${worker}/${name}`);
    setLink('[data-apk="mirror"]', `${pages}${downloadPath}${name}`);
    if (name32) {
      setLink('[data-apk="other"]', `${worker}/${use32 ? name64 : name32}`);
      document.querySelectorAll('[data-apk-choice]').forEach(row => { row.hidden = false; });
      document.querySelectorAll('[data-apk="other"]').forEach(link => {
        link.textContent = use32 ? 'تحميل نسخة 64-بت' : 'تحميل نسخة 32-بت';
      });
    }
    document.querySelectorAll('[data-apk-version]').forEach(el => { el.textContent = data.versionName; });
    document.querySelectorAll('[data-apk-size]').forEach(el => {
      el.textContent = Number.isFinite(size) && size > 0 ? `${(size / 1048576).toFixed(1)} ميجا` : '';
    });
  });
})();
