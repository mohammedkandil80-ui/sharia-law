/* تقييمات متجر MK Apps — نفس حساب التطبيق (Firebase Auth + Firestore)
   البيانات: app_reviews/{appId}/items/{uid}  — مستند واحد لكل مستخدم لكل تطبيق */
const CFG = window.MK_FIREBASE_CONFIG || null;
const APP_ID = 'sharia-law';
// Firebase SDK مستضاف معانا (مفيش اعتماد على CDN خارجي)
const SDK = new URL('./fb', import.meta.url).href;

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function starsHtml(value, size) {
  const v = Math.round(value || 0);
  let out = '';
  for (let i = 1; i <= 5; i++) {
    out += '<span style="font-size:' + size + 'px;color:' + (i <= v ? '#c9a227' : '#d9d9d9') + '">★</span>';
  }
  return out;
}

function fmtDate(ts) {
  try {
    const d = ts && ts.toDate ? ts.toDate() : (ts ? new Date(ts) : null);
    if (!d) return '';
    return d.toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' });
  } catch (e) { return ''; }
}

function box(html) { return '<div style="border:1px solid rgba(0,0,0,.08);border-radius:16px;padding:16px;background:#fff">' + html + '</div>'; }

function note(text, color) {
  return '<p style="margin:8px 0 0;font-size:12.5px;color:' + (color || '#6b7280') + '">' + esc(text) + '</p>';
}

function authError(code) {
  const map = {
    'auth/unauthorized-domain': 'الدخول من الموقع لسه مش مفعّل. افتح التطبيق وسجّل دخولك، وبعدين ارجع هنا.',
    'auth/popup-blocked': 'المتصفح منع نافذة الدخول. اسمح بالنوافذ المنبثقة وجرّب تاني.',
    'auth/popup-closed-by-user': 'قفلت نافذة الدخول قبل ما تخلص.',
    'auth/wrong-password': 'كلمة المرور غلط.',
    'auth/invalid-credential': 'البريد أو كلمة المرور غلط.',
    'auth/user-not-found': 'مفيش حساب بالبريد ده. سجّل من التطبيق الأول.',
    'auth/too-many-requests': 'محاولات كتير. استنى شوية وجرّب تاني.',
    'permission-denied': 'مش مسموح بكتابة التقييم دلوقتي. جرّب بعد شوية.',
  };
  return map[code] || 'حصل خطأ: ' + code;
}

async function boot() {
  const host = $('reviews');
  if (!host) return;

  if (!CFG || !CFG.apiKey || String(CFG.apiKey).indexOf('PUT_') === 0) {
    host.innerHTML = box(
      '<h3 style="margin:0 0 6px;font-size:17px">تقييمات المستخدمين</h3>' +
      note('التقييمات هتفتح قريباً — بنجهزها دلوقتي.'));
    return;
  }

  let mod;
  try {
    mod = {
      app: await import(SDK + '/firebase-app.js'),
      auth: await import(SDK + '/firebase-auth.js'),
      db: await import(SDK + '/firebase-firestore.js'),
    };
  } catch (e) {
    host.innerHTML = box(note('تعذّر تحميل التقييمات. جرّب تحديث الصفحة.'));
    return;
  }

  const app = (mod.app.getApps && mod.app.getApps().length) ? mod.app.getApps()[0] : mod.app.initializeApp(CFG);
  const auth = mod.auth.getAuth(app);
  const db = mod.db.getFirestore(app);
  const colRef = mod.db.collection(db, 'app_reviews', APP_ID, 'items');

  let me = null;
  let mine = null;
  let reviews = [];
  let picked = 0;
  let busy = false;

  host.innerHTML = box(
    '<h3 style="margin:0 0 4px;font-size:17px">تقييمات المستخدمين</h3>' +
    '<div id="rv-summary" style="font-size:13px;color:#6b7280">بيتحمّل…</div>' +
    '<div id="rv-auth" style="margin-top:12px"></div>' +
    '<div id="rv-list" style="margin-top:14px"></div>');

  function renderSummary() {
    const n = reviews.length;
    const avg = n ? reviews.reduce((a, r) => a + (r.rating || 0), 0) / n : 0;
    $('rv-summary').innerHTML = n
      ? '<span style="font-size:15px">' + starsHtml(avg, 17) + '</span> ' +
        '<b style="color:#111827">' + avg.toFixed(1) + '</b> من 5 · ' + n + ' تقييم'
      : 'لسه مفيش تقييمات — كن أول واحد يقيّم.';
  }


  // الاسم اللي بيظهر للناس: اسم العرض من حساب جوجل بس.
  // ممنوع أي إيميل أو أي نص فيه @ يتخزن أو يظهر.
  function publicName(user, fallback) {
    const n = ((user && user.displayName) || '').trim();
    if (n && n.indexOf('@') === -1) return n.slice(0, 60);
    return fallback || 'مستخدم';
  }

  function renderForm() {
    const el = $('rv-auth');
    if (!me) {
      const inWebView = /Android/.test(navigator.userAgent) && /;\s*wv\)/.test(navigator.userAgent);
      if (inWebView) {
        el.innerHTML =
          '<p style="margin:0;font-size:12.5px;color:#374151;line-height:1.9">' +
            'التقييم محتاج تسجيل دخول، وجوجل مش بتسمح بالدخول جوه التطبيق. افتح المتجر في المتصفح وقيّم من هناك.' +
          '</p>' +
          '<a href="mkapps://open-external?url=' +
            encodeURIComponent('https://mohammedkandil80-ui.github.io/sharia-law/store.html') +
            '" style="display:inline-block;margin-top:8px;padding:8px 14px;border-radius:10px;' +
            'font-size:13px;color:#111827;text-decoration:none;background:#f6f2e6">افتح المتجر في المتصفح</a>';
        return;
      }
      el.innerHTML =
        '<button class="btn btn-ghost" id="rv-google" type="button">سجّل دخولك عشان تقيّم</button>' +
        note('بنفس حساب التطبيق — مفيش تقييم من غير حساب.');
      const b = $('rv-google');
      if (b) b.onclick = async () => {
        try {
          const provider = new mod.auth.GoogleAuthProvider();
          await mod.auth.signInWithPopup(auth, provider);
        } catch (e) {
          el.innerHTML += note(authError((e && e.code) || ''), '#b91c1c');
        }
      };
      return;
    }

    const current = mine ? mine.rating : 0;
    let starBtns = '';
    for (let i = 1; i <= 5; i++) {
      starBtns += '<button type="button" data-star="' + i + '" style="background:none;border:0;cursor:pointer;padding:0 2px;font-size:26px;line-height:1;color:' +
        (i <= (picked || current) ? '#c9a227' : '#d9d9d9') + '">★</button>';
    }
    el.innerHTML =
      '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">' +
        '<span style="font-size:13px;color:#374151">تقييمك:</span>' + starBtns +
        '<span style="font-size:12px;color:#6b7280" id="rv-who">' + esc(publicName(me, 'حسابك')) + '</span>' +
        '<button class="btn btn-ghost" id="rv-out" type="button" style="padding:4px 10px;font-size:12px">خروج</button>' +
      '</div>' +
      '<textarea id="rv-text" maxlength="600" rows="3" placeholder="اكتب تعليقك — مطلوب" ' +
        'style="margin-top:10px;width:100%;border:1px solid #d1d5db;border-radius:12px;padding:10px;font-family:inherit;font-size:13.5px;resize:vertical">' +
        esc(mine && mine.text ? mine.text : '') + '</textarea>' +
      '<div style="margin-top:8px;display:flex;gap:8px;align-items:center;flex-wrap:wrap">' +
        '<button class="btn btn-gold" id="rv-send" type="button" style="padding:7px 16px;font-size:13px">' +
          (mine ? 'حدّث تقييمي' : 'أرسل التقييم') + '</button>' +
        (mine ? '<button class="btn btn-ghost" id="rv-del" type="button" style="padding:7px 14px;font-size:12px">احذف تقييمي</button>' : '') +
        '<span id="rv-msg" style="font-size:12px;color:#6b7280"></span>' +
      '</div>' +
      '<div style="margin-top:6px;font-size:12px;color:#6b7280">التقييم نجوم + تعليق مع بعض — لازم تختار النجوم وتكتب تعليق.</div>';

    el.querySelectorAll('[data-star]').forEach((b) => {
      b.onclick = () => { picked = Number(b.dataset.star); renderForm(); };
    });
    $('rv-out').onclick = () => mod.auth.signOut(auth);
    $('rv-send').onclick = async () => {
      if (busy) return;
      const rating = picked || current;
      if (!rating) { $('rv-msg').textContent = 'اختار عدد النجوم الأول.'; return; }
      const text = ($('rv-text').value || '').trim().slice(0, 600);
      if (text.length < 2) {
        $('rv-msg').textContent = 'اكتب تعليقك الأول — التقييم نجوم وتعليق مع بعض.';
        return;
      }
      busy = true;
      $('rv-msg').textContent = 'بيتبعت…';
      try {
        await mod.db.setDoc(mod.db.doc(colRef, me.uid), {
          rating: rating,
          text: text,
          name: publicName(me, 'مستخدم'),
          ts: mod.db.serverTimestamp(),
        });
        picked = 0;
        $('rv-msg').textContent = 'شكراً! اتسجل تقييمك.';
      } catch (e) {
        $('rv-msg').textContent = authError((e && e.code) || 'error');
      } finally { busy = false; }
    };
    const del = $('rv-del');
    if (del) del.onclick = async () => {
      try { await mod.db.deleteDoc(mod.db.doc(colRef, me.uid)); picked = 0; } catch (e) {
        $('rv-msg').textContent = authError((e && e.code) || 'error');
      }
    };
  }

  function renderList() {
    const el = $('rv-list');
    // كل تقييم حقيقي بيظهر هنا، ولو من غير تعليق يظهر بالنجوم بس — عشان العدد في الملخص
    // يطابق اللي الزائر شايفه، ومفيش تقييم بيتحسب ويختفي.
    const list = reviews.slice(0, 10);
    if (!list.length) { el.innerHTML = ''; return; }
    el.innerHTML = list.map((r) =>
      '<div style="padding:10px 0;border-top:1px solid #f1f1f1">' +
        '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">' +
          '<b style="font-size:13px">' + esc(r.name || 'مستخدم') + '</b>' +
          '<span>' + starsHtml(r.rating, 13) + '</span>' +
          '<span style="font-size:11px;color:#9ca3af">' + esc(fmtDate(r.ts)) + '</span>' +
        '</div>' +
        (r.text && r.text.trim()
          ? '<p style="margin:4px 0 0;font-size:13.5px;line-height:1.8;color:#374151">' + esc(r.text) + '</p>'
          : '') +
      '</div>').join('');
  }

  mod.auth.onAuthStateChanged(auth, (u) => { me = u; renderForm(); });

  try {
    mod.db.onSnapshot(mod.db.query(colRef, mod.db.orderBy('ts', 'desc'), mod.db.limit(50)), (snap) => {
      reviews = [];
      snap.forEach((d) => {
        const v = d.data();
        const nm = (v.name || '').trim();
        reviews.push({ uid: d.id, rating: v.rating || 0, text: v.text || '',
                       name: (nm && nm.indexOf('@') === -1) ? nm : 'مستخدم', ts: v.ts });
        if (me && d.id === me.uid) mine = v;
      });
      renderSummary(); renderList(); renderForm();
    }, (e) => {
      $('rv-summary').textContent = 'تعذّر تحميل التقييمات دلوقتي.';
    });
  } catch (e) {
    $('rv-summary').textContent = 'تعذّر تحميل التقييمات دلوقتي.';
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
