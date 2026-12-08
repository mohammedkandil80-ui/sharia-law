/* عدد التنزيلات على كارت كل تطبيق في المتجر.
   كل كارت بيحدد مستودعه وبادئة ملفاته:
     data-repo="owner/repo"  data-prefix="sharia-law-"
   الرقم = مجموع download_count لملفات .apk اللي بتبدأ بالبادئة (بدون .aab).
   لو الـAPI فشل أو عدّى الحد، السطر بيفضل مخفي — مفيش أصفار غلط. */
(function () {
  var els = Array.prototype.slice.call(document.querySelectorAll('[data-repo][data-prefix]'));
  if (!els.length) return;

  var byRepo = {};
  els.forEach(function (el) {
    var repo = el.getAttribute('data-repo');
    if (!repo) return;
    (byRepo[repo] = byRepo[repo] || []).push(el);
  });

  function fmt(n) {
    try { return Number(n).toLocaleString('ar-EG'); } catch (e) { return String(n); }
  }

  Object.keys(byRepo).forEach(function (repo) {
    var url = 'https://api.github.com/repos/' + repo + '/releases?per_page=100';
    fetch(url, { cache: 'no-store', headers: { 'Accept': 'application/vnd.github+json' } })
      .then(function (res) {
        if (!res.ok) throw new Error('http:' + res.status);
        return res.json();
      })
      .then(function (list) {
        if (!Array.isArray(list)) return;
        byRepo[repo].forEach(function (el) {
          var prefix = el.getAttribute('data-prefix') || '';
          var total = 0;
          list.forEach(function (rel) {
            (rel.assets || []).forEach(function (a) {
              var name = a.name || '';
              if (name.indexOf(prefix) === 0 && /\.apk$/i.test(name)) {
                total += Number(a.download_count || 0);
              }
            });
          });
          if (total > 0) {
            el.textContent = '⬇ ' + fmt(total) + ' تنزيل';
            el.hidden = false;
          }
        });
      })
      .catch(function () { /* يفضل مخفي */ });
  });
})();
