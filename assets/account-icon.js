/* أيقونة الحساب في هيدر المتجر — نفس حساب التطبيق (Firebase Auth).
   مسجّل: بيبان اسمه وإيميله + «منصة المطور» + «تثبيت التطبيق (APK)».
   مش مسجّل: الأيقونة بتوديه لتسجيل الدخول بجوجل. */

const CFG = window.MK_FIREBASE_CONFIG || null;
const SDK = new URL('./fb', import.meta.url).href;

// تطبيق المتجر نفسه (MK Apps)، مش شريعة وقانون
// جوجل بترفض تسجيل الدخول جوه WebView (disallowed_useragent)،
// فجوه تطبيق المتجر بنفتح صفحة المتجر في المتصفح بدل ما نحاول ندخل جوه التطبيق.
const IS_WEBVIEW = /Android/.test(navigator.userAgent) && /;\s*wv\)/.test(navigator.userAgent);
const STORE_URL = 'https://mkapps-store.pages.dev/store';
const OPEN_IN_BROWSER = 'mkapps://open-external?url=' + encodeURIComponent(STORE_URL);

const APK_URL = 'https://github.com/mohammedkandil80-ui/sharia-law/releases/download/v1.1-store/mk-apps-store-v1.1.apk';
const DEV_HREF = '#submit';

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const ICON = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
  '<circle cx="12" cy="8.5" r="3.6" stroke="currentColor" stroke-width="1.8"/>' +
  '<path d="M4.8 19.2c1.3-3.4 4-5.1 7.2-5.1s5.9 1.7 7.2 5.1" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';

async function boot() {
  const host = document.getElementById('acct');
  if (!host || !CFG || !CFG.apiKey || String(CFG.apiKey).indexOf('PUT_') === 0) return;

  let appMod, authMod;
  try {
    const mods = await Promise.all([import(SDK + '/firebase-app.js'), import(SDK + '/firebase-auth.js')]);
    appMod = mods[0]; authMod = mods[1];
  } catch (e) { return; }

  const app = (appMod.getApps && appMod.getApps().length) ? appMod.getApps()[0] : appMod.initializeApp(CFG);
  const auth = authMod.getAuth(app);

  host.style.position = 'relative';
  host.innerHTML =
    '<button id="acct-btn" type="button" aria-label="حسابي" aria-haspopup="true" ' +
      'style="display:inline-flex;align-items:center;justify-content:center;width:38px;height:38px;' +
      'border-radius:999px;border:1px solid rgba(0,0,0,.12);background:#fff;color:#1f2937;cursor:pointer">' +
      ICON + '</button>' +
    '<div id="acct-pop" hidden style="position:fixed;top:0;left:0;z-index:2147483000;width:250px;max-width:calc(100vw - 24px);' +
      'background:#fff;border:1px solid rgba(0,0,0,.1);border-radius:16px;box-shadow:0 14px 40px rgba(0,0,0,.14);' +
      'padding:14px;text-align:start;max-height:min(70vh,420px);overflow:auto;box-sizing:border-box"></div>';

  const btn = document.getElementById('acct-btn');
  const pop = document.getElementById('acct-pop');

  function closePop() { pop.hidden = true; }

  // اللوحة بتتحط جوه حدود الشاشة: عرضها محسوب من عرض الشاشة، ومحاذية لليمين، وتحت الزرار مش فوق الهيدر
  function place() {
    const r = btn.getBoundingClientRect();
    const hd = document.querySelector('header');
    const hb = hd ? hd.getBoundingClientRect().bottom : 0;
    const w = Math.min(260, window.innerWidth - 24);
    pop.style.width = w + 'px';
    pop.style.top = Math.max(8, Math.min(Math.max(r.bottom + 8, hb + 8), window.innerHeight - 96)) + 'px';
    let left = Math.min(r.right, window.innerWidth - 12) - w;
    if (left < 12) left = window.innerWidth - 12 - w;
    pop.style.left = Math.max(12, left) + 'px';
  }

  function render(user) {
    if (!user && IS_WEBVIEW) {
      pop.innerHTML =
        '<p style="margin:0 0 10px;font-size:12.5px;color:#374151;line-height:1.9">' +
          'تسجيل الدخول بجوجل مش بيشتغل جوه التطبيق — جوجل بتمنعه. افتح المتجر في المتصفح وسجّل من هناك.' +
        '</p>' +
        '<a href="' + OPEN_IN_BROWSER + '" style="display:block;padding:9px 10px;border-radius:10px;' +
          'font-size:13px;color:#111827;text-decoration:none;background:#f6f2e6;text-align:center">افتح المتجر في المتصفح</a>';
      return;
    }

    if (!user) {
      pop.innerHTML =
        '<p style="margin:0 0 10px;font-size:13px;color:#374151;line-height:1.8">سجّل دخولك بحساب التطبيق عشان تلاقي بياناتك هنا.</p>' +
        '<button id="acct-in" type="button" class="btn btn-ghost" style="width:100%;padding:8px 12px;font-size:13px">سجّل دخولك بجوجل</button>' +
        '<p id="acct-msg" style="margin:8px 0 0;font-size:12px;color:#b91c1c"></p>';
      document.getElementById('acct-in').onclick = async () => {
        try {
          const provider = new authMod.GoogleAuthProvider();
          await authMod.signInWithPopup(auth, provider);
        } catch (e) {
          const m = document.getElementById('acct-msg');
          if (m) m.textContent = 'تعذّر الدخول: ' + ((e && e.code) || '');
        }
      };
      return;
    }

    const name = (user.displayName || (user.email || '').split('@')[0] || 'حسابي').trim();
    pop.innerHTML =
      '<div style="font-size:14px;font-weight:700;color:#111827;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;unicode-bidi:plaintext" title="' + esc(name) + '">' + esc(name) + '</div>' +
      '<div style="font-size:12.5px;color:#6b7280;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;unicode-bidi:plaintext" title="' + esc(user.email || '') + '">' + esc(user.email || '') + '</div>' +
      '<div style="height:1px;background:#f1f1f1;margin:10px 0"></div>' +
      '<a href="' + DEV_HREF + '" id="acct-dev" style="display:block;padding:9px 10px;border-radius:10px;' +
        'font-size:13px;color:#111827;text-decoration:none;background:#f8f7f2">منصة المطور</a>' +
      '<a href="' + APK_URL + '" id="acct-apk" rel="noopener" style="display:block;margin-top:6px;padding:9px 10px;' +
        'border-radius:10px;font-size:13px;color:#111827;text-decoration:none;background:#f6f2e6">تثبيت التطبيق (APK)</a>' +
      '<button id="acct-out" type="button" style="margin-top:10px;background:none;border:0;padding:0;' +
        'font-size:11.5px;color:#9ca3af;cursor:pointer">خروج</button>';

    document.getElementById('acct-dev').onclick = () => closePop();
    document.getElementById('acct-out').onclick = async () => { await authMod.signOut(auth); closePop(); };
  }

  btn.onclick = async (ev) => {
    ev.stopPropagation();
    if (IS_WEBVIEW) {
      if (pop.hidden) { render(auth.currentUser); place(); pop.hidden = false; } else { closePop(); }
      return;
    }
    if (!auth.currentUser) {
      try {
        const provider = new authMod.GoogleAuthProvider();
        await authMod.signInWithPopup(auth, provider);
      } catch (e) { /* المستخدم قفل النافذة أو المتصفح منعها */ }
      return;
    }
    if (pop.hidden) { render(auth.currentUser); place(); pop.hidden = false; } else { closePop(); }
  };

  document.addEventListener('click', (e) => { if (!host.contains(e.target)) closePop(); });
  window.addEventListener('resize', () => { if (!pop.hidden) place(); });

  authMod.onAuthStateChanged(auth, (user) => { render(user); if (pop.hidden === false) pop.hidden = false; });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
