/* حساب المتجر — نفس حساب التطبيق (Firebase Auth + Firestore).
   بيقرأ بيانات المستخدم من نفس مجموعات التطبيق:
     users/{uid}            (الاسم، الفرقة، القسم، المذهب، المواد)
     users/{uid}/meta/points (النقاط)
     users/{uid}/results     (الامتحانات والألعاب)
     users/{uid}/progress    (المواد اللي بدأ فيها)
   مفيش أي تخزين جديد ومفيش نسخة تانية من البيانات. */

const CFG = window.MK_FIREBASE_CONFIG || null;
// Firebase SDK مستضاف معانا (مفيش اعتماد على CDN خارجي)
const SDK = new URL('./fb', import.meta.url).href;

const APP = {
  label: '1.2.2 · v7.7',
  date: '٨ ديسمبر ٢٠٢٦',
  size: '36.8 ميجا',
  sha256: '2146e535faa752546610886778a2657ccba621bd1c514511c6374ba29f141208',
  url: 'https://github.com/mohammedkandil80-ui/sharia-law/releases/download/v7.7-store/sharia-law-v7.7-store.apk',
};

const BADGES = [
  ['🌱', 'خطوة أولى', 50], ['📅', 'مواظب', 150], ['📚', 'مجتهد', 400],
  ['🎯', 'متقدّم', 800], ['🏅', 'خبير', 1500], ['👑', 'أسطورة', 3000],
];

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const DEPTS = { sharia: 'شريعة', law: 'قانون', institute: 'معهد معاوني القضاء' };
const MADHHABS = { shafii: 'شافعي', maliki: 'مالكي', hanafi: 'حنفي' };
const LEVELS = ['', 'الفرقة الأولى', 'الفرقة الثانية', 'الفرقة الثالثة', 'الفرقة الرابعة'];

function box(html) {
  return '<div style="border:1px solid rgba(0,0,0,.08);border-radius:16px;padding:16px;background:#fff">' + html + '</div>';
}
function note(text, color) {
  return '<p style="margin:8px 0 0;font-size:12.5px;color:' + (color || '#6b7280') + '">' + esc(text) + '</p>';
}
function chip(text) {
  return '<span style="display:inline-block;background:#f6f2e6;color:#6b5b1f;border-radius:999px;' +
    'padding:4px 10px;font-size:12px;margin:4px 4px 0 0">' + esc(text) + '</span>';
}
function authError(code) {
  const map = {
    'auth/unauthorized-domain': 'الدخول من الموقع لسه مش مفعّل.',
    'auth/popup-blocked': 'المتصفح منع نافذة الدخول. اسمح بالنوافذ وجرّب تاني.',
    'auth/popup-closed-by-user': 'قفلت نافذة الدخول قبل ما تخلص.',
    'auth/too-many-requests': 'محاولات كتير. استنى شوية وجرّب تاني.',
    'permission-denied': 'مش مسموح بقراءة البيانات دلوقتي.',
  };
  return map[code] || ('حصل خطأ: ' + code);
}

function downloadBlock() {
  return '<div style="margin-top:14px;padding-top:12px;border-top:1px solid #f1f1f1">' +
    '<div style="font-size:13px;color:#374151">أحدث إصدار: <b>' + esc(APP.label) + '</b> · ' +
      esc(APP.date) + ' · ' + esc(APP.size) + '</div>' +
    '<a class="btn btn-gold" style="margin-top:8px;display:inline-block" href="' + APP.url + '" rel="noopener">' +
      'حمّل APK — نسخة المتجر</a>' +
    '<div style="margin-top:6px;font-size:11px;color:#9ca3af;word-break:break-all">sha256: ' + APP.sha256 + '</div>' +
  '</div>';
}


function shell(bodyHtml) {
  return box('<h3 style="margin:0 0 6px;font-size:17px">حسابك على المتجر</h3>' + bodyHtml + downloadBlock());
}

async function boot() {
  const host = $('account');
  if (!host) return;

  if (!CFG || !CFG.apiKey || String(CFG.apiKey).indexOf('PUT_') === 0) {
    host.innerHTML = box('<h3 style="margin:0 0 6px;font-size:17px">حسابك على المتجر</h3>' +
      note('الحساب هيفتح قريباً — بنجهزها دلوقتي.') + downloadBlock());
    return;
  }

  host.innerHTML = shell(note('بيتحمّل…'));

  let appMod, authMod, fsMod;
  try {
    const mods = await Promise.all([
      import(SDK + '/firebase-app.js'),
      import(SDK + '/firebase-auth.js'),
      import(SDK + '/firebase-firestore.js'),
    ]);
    appMod = mods[0]; authMod = mods[1]; fsMod = mods[2];
  } catch (e) {
    host.innerHTML = box('<h3 style="margin:0 0 6px;font-size:17px">حسابك على المتجر</h3>' +
      note('تعذّر تحميل الحساب. جرّب تحديث الصفحة.') + downloadBlock());
    return;
  }

  const app = (appMod.getApps && appMod.getApps().length) ? appMod.getApps()[0] : appMod.initializeApp(CFG);
  const auth = authMod.getAuth(app);
  const db = fsMod.getFirestore(app);

  function guestView() {
    host.innerHTML = shell(
      '<p style="margin:0;font-size:13.5px;color:#374151;line-height:1.8">' +
        'سجّل دخولك بنفس حساب التطبيق، وهتلاقي بياناتك هنا: اسمك وفرقتك وموادك ونقاطك.</p>' +
      '<div style="margin-top:10px"><button class="btn btn-ghost" id="ac-in" type="button">سجّل دخولك بجوجل</button></div>' +
      note('بتقرأ ملفك انت بس — مش بيانات حد تاني.'));
    const b = $('ac-in');
    if (b) b.onclick = async () => {
      try {
        const provider = new authMod.GoogleAuthProvider();
        await authMod.signInWithPopup(auth, provider);
      } catch (e) {
        host.innerHTML += note(authError((e && e.code) || ''), '#b91c1c');
      }
    };
  }

  function signedView(user, profile, points, stats) {
    const name = (profile && profile.name) || user.displayName || 'طالب';
    const level = profile && profile.level ? (LEVELS[profile.level] || ('الفرقة ' + profile.level)) : '';
    const dept = profile ? (DEPTS[profile.department] || '') : '';
    const madhhab = profile ? (MADHHABS[profile.madhhab] || '') : '';
    const interests = (profile && Array.isArray(profile.interests)) ? profile.interests : [];

    let badges = '';
    if (points > 0) {
      const earned = BADGES.filter((b) => points >= b[2]);
      const next = BADGES.find((b) => points < b[2]);
      badges = '<div style="margin-top:10px;font-size:13px;color:#374151">' +
        (earned.length ? earned.map((b) => b[0] + ' ' + esc(b[1])).join(' · ') : 'لسه بدري على أول وسام') +
        (next ? ' <span style="color:#9ca3af">— الباقي ' + (next[2] - points) + ' نقطة لوسام ' + esc(next[1]) + '</span>' : '') +
        '</div>';
    }

    host.innerHTML = box(
      '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">' +
        '<h3 style="margin:0;font-size:17px">أهلاً، ' + esc(name) + '</h3>' +
        '<button class="btn btn-ghost" id="ac-out" type="button" style="padding:4px 10px;font-size:12px">خروج</button>' +
      '</div>' +
      (profile
        ? '<div style="margin-top:8px">' +
            (level ? chip('🎓 ' + level) : '') +
            (dept ? chip('⚖️ ' + dept) : '') +
            (madhhab ? chip('📖 ' + madhhab) : '') +
            chip('⭐ ' + points + ' نقطة') +
          '</div>' +
          badges +
          '<div style="margin-top:10px;font-size:13px;color:#374151">موادي: ' +
            (interests.length ? interests.map((s) => chip(s)).join('') : '<span style="color:#9ca3af">لسه مختارش مواده في التطبيق</span>') +
          '</div>' +
          '<div style="margin-top:10px;font-size:13px;color:#374151">تقدمي: ' +
            stats.progress + ' مادة بدأت فيها · ' + stats.exams + ' امتحان · ' + stats.games + ' لعبة' +
          '</div>'
        : note('حسابك مسجّل، لكن ملفك في التطبيق لسه مش متكوّن. افتح التطبيق وكمّل ملفك وهتلاقي بياناتك هنا.')) +
      note('البيانات دي بتتقرأ من حسابك في التطبيق — نفس البيانات، مش نسخة تانية.') +
      downloadBlock());

    const out = $('ac-out');
    if (out) out.onclick = () => authMod.signOut(auth);
  }

  authMod.onAuthStateChanged(auth, async (user) => {
    if (!user) { guestView(); return; }
    host.innerHTML = shell(note('بيتحمّل بياناتك…'));

    let profile = null, points = 0;
    const stats = { progress: 0, exams: 0, games: 0 };

    try {
      const snap = await fsMod.getDoc(fsMod.doc(db, 'users', user.uid));
      if (snap.exists()) profile = snap.data();
    } catch (e) { /* مفيش ملف أو مفيش صلاحية */ }

    try {
      const p = await fsMod.getDoc(fsMod.doc(db, 'users', user.uid, 'meta', 'points'));
      if (p.exists()) points = Number((p.data() || {}).total || 0) || 0;
    } catch (e) { /* تجاهل */ }

    try {
      const q = await fsMod.getDocs(fsMod.query(fsMod.collection(db, 'users', user.uid, 'results'), fsMod.limit(200)));
      q.forEach((d) => {
        const m = d.data() || {};
        if (m.kind === 'game') stats.games++; else stats.exams++;
      });
    } catch (e) { /* تجاهل */ }

    try {
      const pr = await fsMod.getDocs(fsMod.collection(db, 'users', user.uid, 'progress'));
      stats.progress = pr.size;
    } catch (e) { /* تجاهل */ }

    signedView(user, profile, points, stats);
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
