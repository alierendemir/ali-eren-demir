/* Ali Eren Demir uygulaması
   Yazılar aedemir.wordpress.com sitesinden herkese açık WordPress API ile okunur.
   Hiçbir kişisel veri toplanmaz. Kayıtlılar ve ayarlar yalnızca cihazda tutulur. */
(function () {
  'use strict';
  var API = 'https://public-api.wordpress.com/wp/v2/sites/114058534';
  var SITE = 'https://aedemir.wordpress.com';
  var CAT = { siir: 7160, oyku: 111567, ders: 139532, ic: 793527419 };
  var FIELDS = 'id,date,link,title,excerpt,categories,jetpack_featured_media_url';
  var view = document.getElementById('view');
  var state = { posts: [], loaded: false, filter: 'tumu', q: '' };

  /* ---------- yardımcılar ---------- */
  function $(s, r) { return (r || document).querySelector(s); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var ta = document.createElement('textarea');
  function decode(s) { ta.innerHTML = s || ''; return ta.value; }
  function text(html) { return decode(String(html || '').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim(); }
  function title(p) { return decode(p.title && p.title.rendered ? p.title.rendered : p.title || '').replace(/ /g, ' '); }
  var AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  var GUNLER = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
  function tarih(iso) { var d = new Date(iso); return d.getDate() + ' ' + AYLAR[d.getMonth()] + ' ' + d.getFullYear(); }
  function store(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } }
  function has(p, c) { return (p.categories || []).indexOf(c) > -1; }
  function tur(p) { return has(p, CAT.siir) ? 'Şiir' : has(p, CAT.oyku) ? 'Öykü' : has(p, CAT.ders) ? 'Ders notu' : has(p, CAT.ic) ? 'İç yakarış' : 'Yazı'; }
  function seed(salt) { var d = new Date(), s = d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate() + salt, h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
  function pick(arr, salt) { return arr.length ? arr[seed(salt) % arr.length] : null; }
  function isIndex(p) { return /okumayı kolaylaştırmak için .* bölüme ayrıldı/.test(text(p.excerpt && p.excerpt.rendered)); }

  /* ---------- veri ---------- */
  function fetchPage(n) {
    return fetch(API + '/posts?per_page=100&page=' + n + '&_fields=' + FIELDS).then(function (r) {
      if (!r.ok) throw new Error('ağ');
      return r.json().then(function (j) { return { list: j, pages: +r.headers.get('X-WP-TotalPages') || 1 }; });
    });
  }
  function loadPosts() {
    var cached = store('posts');
    if (cached && cached.length) { state.posts = cached; state.loaded = true; }
    return fetchPage(1).then(function (first) {
      var all = first.list, jobs = [];
      for (var i = 2; i <= Math.min(first.pages, 10); i++) jobs.push(fetchPage(i));
      return Promise.all(jobs).then(function (rest) {
        rest.forEach(function (r) { all = all.concat(r.list); });
        all = all.map(function (p) {
          return { id: p.id, date: p.date, link: p.link, title: { rendered: p.title.rendered }, excerpt: { rendered: text(p.excerpt.rendered).slice(0, 260) }, categories: p.categories, img: p.jetpack_featured_media_url || '' };
        });
        state.posts = all; state.loaded = true; store('posts', all);
        checkNew(all);
      });
    }).catch(function () { state.loaded = true; });
  }

  /* ---------- bildirim ---------- */
  function lastSeen(v) {
    if (!('caches' in window)) return Promise.resolve(v === undefined ? store('lastId') : store('lastId', v));
    return caches.open('aed-meta').then(function (c) {
      if (v !== undefined) { store('lastId', v); return c.put('/__last-id', new Response(String(v))); }
      return c.match('/__last-id').then(function (r) { return r ? r.text().then(Number) : store('lastId'); });
    });
  }
  function checkNew(all) {
    if (!all.length) return;
    var newest = all.reduce(function (a, b) { return new Date(b.date) > new Date(a.date) ? b : a; });
    lastSeen().then(function (seen) {
      if (seen && seen !== newest.id && 'Notification' in window && Notification.permission === 'granted' && navigator.serviceWorker) {
        navigator.serviceWorker.ready.then(function (reg) {
          reg.showNotification('Yeni yazı: ' + title(newest), { body: newest.excerpt.rendered.slice(0, 120), icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', data: { id: newest.id }, tag: 'yeni-yazi' });
        });
      }
      lastSeen(newest.id);
    });
  }
  function enableNotifications(btn) {
    if (!('Notification' in window)) { alertBox('Bu tarayıcı bildirimleri desteklemiyor. iPhone’da önce uygulamayı ana ekrana ekleyin.'); return; }
    Notification.requestPermission().then(function (p) {
      if (p === 'granted') {
        btn.textContent = 'Bildirimler açık';
        navigator.serviceWorker && navigator.serviceWorker.ready.then(function (reg) {
          if ('periodicSync' in reg) reg.periodicSync.register('yeni-yazi', { minInterval: 6 * 60 * 60 * 1000 }).catch(function () {});
          reg.showNotification('Bildirimler açıldı', { body: 'Sitede yeni bir yazı yayınlandığında haber vereceğim.', icon: 'icons/icon-192.png' });
        });
      }
    });
  }
  function alertBox(msg) { var p = document.createElement('p'); p.className = 'note'; p.textContent = msg; view.appendChild(p); }

  /* ---------- görünümler ---------- */
  function cardFor(p, label, withImg) {
    return '<a class="card" href="#/yazi/' + p.id + '">' + (label ? '<p class="label">' + label + '</p>' : '') +
      (withImg && p.img ? '<img loading="lazy" alt="" src="' + esc(p.img) + '?w=900">' : '') +
      '<h2>' + esc(title(p)) + '</h2><p>' + esc(p.excerpt.rendered.slice(0, 170)) + (p.excerpt.rendered.length > 170 ? '…' : '') + '</p></a>';
  }
  function skeleton() { view.innerHTML = '<div class="skel" style="width:40%"></div><div class="skel"></div><div class="skel"></div><div class="skel" style="width:70%"></div>'; }

  function vBugun() {
    if (!state.posts.length) { skeleton(); return; }
    var d = new Date();
    var yazilar = state.posts.filter(function (p) { return !has(p, CAT.siir) && !has(p, CAT.ic) && !isIndex(p); });
    var siirler = state.posts.filter(function (p) { return has(p, CAT.siir); });
    var gy = pick(yazilar, 'y'), gs = pick(siirler, 's'), gt = pick(window.TURKULER || [], 't');
    var son = state.posts.slice().sort(function (a, b) { return new Date(b.date) - new Date(a.date); }).filter(function (p) { return !isIndex(p); }).slice(0, 5);
    var q = encodeURIComponent(gt ? gt.ad + ' ' + (gt.kim === 'Anonim' ? 'türkü' : gt.kim) : '');
    view.innerHTML =
      '<p class="date">' + GUNLER[d.getDay()] + ', ' + d.getDate() + ' ' + AYLAR[d.getMonth()] + '</p><h1>Bugün</h1>' +
      (gy ? cardFor(gy, 'Günün yazısı', true) : '') +
      (gs ? cardFor(gs, 'Günün şiiri', false) : '') +
      (gt ? '<div class="card"><p class="label">Günün türküsü</p><h2>' + esc(gt.ad) + '</h2><p>' + esc(gt.kim) + '</p><div class="row" style="margin-top:12px"><a class="btn primary" target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query=' + q + '">▶ Dinle</a></div></div>' : '') +
      '<h3 style="margin:26px 0 4px">Son yazılar</h3><div class="list">' + son.map(listItem).join('') + '</div>' +
      '<p style="margin-top:18px"><a class="btn" href="#/yazilar">Tüm yazılar →</a></p>';
  }
  function listItem(p) { return '<a href="#/yazi/' + p.id + '"><div class="t">' + esc(title(p)) + '</div><div class="m">' + tur(p) + ' · ' + tarih(p.date) + '</div></a>'; }

  var FILTERS = [['tumu', 'Tümü'], ['yazi', 'Yazılar'], ['siir', 'Şiirler'], ['oyku', 'Öyküler'], ['ders', 'Ders notları']];
  function vYazilar() {
    view.innerHTML = '<h1>Yazılar</h1><input class="search" type="search" placeholder="Başlıkta ya da özette ara" value="' + esc(state.q) + '" aria-label="Ara">' +
      '<div class="chips" role="group" aria-label="Tür">' + FILTERS.map(function (f) { return '<button class="chip" data-f="' + f[0] + '" aria-pressed="' + (state.filter === f[0]) + '">' + f[1] + '</button>'; }).join('') + '</div><div class="list" id="lst"></div>';
    var draw = function () {
      var q = state.q.toLocaleLowerCase('tr');
      var r = state.posts.filter(function (p) {
        var f = state.filter;
        var ok = f === 'tumu' || (f === 'siir' && has(p, CAT.siir)) || (f === 'oyku' && has(p, CAT.oyku)) || (f === 'ders' && has(p, CAT.ders)) ||
          (f === 'yazi' && !has(p, CAT.siir) && !has(p, CAT.oyku) && !has(p, CAT.ders) && !has(p, CAT.ic));
        return ok && (!q || (title(p) + ' ' + p.excerpt.rendered).toLocaleLowerCase('tr').indexOf(q) > -1);
      }).sort(function (a, b) { return new Date(b.date) - new Date(a.date); });
      $('#lst').innerHTML = r.length ? r.map(listItem).join('') : '<p class="empty">' + (state.posts.length ? 'Sonuç bulunamadı.' : 'Yükleniyor…') + '</p>';
    };
    $('.search').addEventListener('input', function (e) { state.q = e.target.value; draw(); });
    view.querySelectorAll('.chip').forEach(function (b) { b.onclick = function () { state.filter = b.dataset.f; view.querySelectorAll('.chip').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); draw(); }; });
    draw();
  }

  function favs(v) { return v === undefined ? (store('favs') || []) : store('favs', v); }
  function vYazi(id) {
    id = +id; skeleton();
    var meta = state.posts.filter(function (p) { return p.id === id; })[0];
    fetch(API + '/posts/' + id + '?_fields=id,date,link,title,content,categories').then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (p) {
      if (location.hash !== '#/yazi/' + id) return;
      var saved = favs().some(function (f) { return f.id === id; });
      view.innerHTML = '<p class="date">' + tur(p) + ' · ' + tarih(p.date) + '</p><h1>' + esc(title(p)) + '</h1>' +
        '<div class="tools"><button class="btn" id="fav">' + (saved ? '♥ Kayıtlı' : '♡ Kaydet') + '</button><button class="btn" id="shr">Paylaş</button>' +
        '<button class="btn" id="fsm" aria-label="Yazıyı küçült">A−</button><button class="btn" id="fsp" aria-label="Yazıyı büyüt">A+</button></div>' +
        '<article class="reader">' + clean(p.content.rendered) + '</article>' +
        '<p style="margin-top:28px"><a class="btn" target="_blank" rel="noopener" href="' + esc(p.link) + '">Sitede aç ↗</a></p>';
      $('#fav').onclick = function () {
        var f = favs(), i = f.findIndex(function (x) { return x.id === id; });
        if (i > -1) { f.splice(i, 1); this.textContent = '♡ Kaydet'; } else { f.unshift({ id: id, title: { rendered: p.title.rendered }, date: p.date, categories: p.categories }); this.textContent = '♥ Kayıtlı'; }
        favs(f);
      };
      $('#shr').onclick = function () {
        if (navigator.share) navigator.share({ title: title(p), url: p.link }).catch(function () {});
        else if (navigator.clipboard) navigator.clipboard.writeText(p.link).then(function () { $('#shr').textContent = 'Bağlantı kopyalandı'; });
      };
      $('#fsm').onclick = function () { fontSize(-1); }; $('#fsp').onclick = function () { fontSize(1); };
      window.scrollTo(0, 0);
    }).catch(function () {
      view.innerHTML = '<h1>' + esc(meta ? title(meta) : 'Yazı') + '</h1><p class="empty">Bu yazı şu anda açılamadı. İnternet bağlantınızı kontrol edin. Daha önce açtığınız yazılar çevrimdışı da okunabilir.</p>' +
        (meta ? '<p><a class="btn" href="' + esc(meta.link) + '" target="_blank" rel="noopener">Sitede aç ↗</a></p>' : '');
    });
  }
  function clean(html) {
    var d = document.createElement('div'); d.innerHTML = html;
    d.querySelectorAll('script,style,iframe[src*="ads"],.sharedaddy,.jp-relatedposts,.wpcnt').forEach(function (n) { n.remove(); });
    d.querySelectorAll('img').forEach(function (i) { i.loading = 'lazy'; i.removeAttribute('srcset'); i.removeAttribute('sizes'); });
    d.querySelectorAll('a[href]').forEach(function (a) {
      var href = a.getAttribute('href');
      var p = state.posts.filter(function (x) { return x.link === href || x.link === href + '/'; })[0];
      if (p) a.setAttribute('href', '#/yazi/' + p.id); else { a.target = '_blank'; a.rel = 'noopener'; }
    });
    return d.innerHTML;
  }
  function fontSize(step) {
    var s = Math.max(15, Math.min(24, (store('fs') || 18) + step)); store('fs', s);
    document.documentElement.style.setProperty('--fs', s + 'px');
  }

  function vKayitli() {
    var f = favs();
    view.innerHTML = '<h1>Kayıtlı</h1>' + (f.length ? '<div class="list">' + f.map(listItem).join('') + '</div>' : '<p class="empty">Okurken ♡ Kaydet’e dokunduğunuz yazılar burada durur.</p>');
  }

  var APPS = [
    { ad: 'Türkü Defteri', acik: 'Deyiş, nefes ve türkü sözleri, dinleme bağlantıları ve bağlama akort aleti.', url: 'https://alierendemir.github.io/turku/', ikon: 'https://alierendemir.github.io/turku/icons/icon-192.png' },
    { ad: 'Sosyoloji Cebimde', acik: 'Kavramlar, kuramcılar, makale önerileri, testler ve tez yazım rehberi.', url: 'https://alierendemir.github.io/sosyoloji/', ikon: 'https://alierendemir.github.io/sosyoloji/icons/icon-192.png' }
  ];
  function vHakkinda() {
    var perm = ('Notification' in window) ? Notification.permission : 'yok';
    var ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    view.innerHTML = '<h1>Hakkında</h1>' +
      '<p>Bu uygulama sosyolog Ali Eren Demir’in <a href="' + SITE + '" target="_blank" rel="noopener">aedemir.wordpress.com</a> sitesindeki yazıları, şiirleri, öyküleri ve ders notlarını tek bir yerde toplar. Her gün bir yazı, bir şiir ve bir türkü önerir.</p>' +
      '<h3>Bildirimler</h3><p class="muted">Sitede yeni bir yazı yayınlandığında haber verir.</p>' +
      '<p><button class="btn primary" id="notif">' + (perm === 'granted' ? 'Bildirimler açık' : 'Bildirimleri aç') + '</button></p>' +
      '<p class="note">' + (ios ? 'iPhone’da bildirim için uygulamayı Safari’de Paylaş → Ana Ekrana Ekle ile ekleyip ana ekrandaki simgeden açın. Yeni yazı uyarısı uygulamayı açtığınızda gelir.' : 'Android’de uygulama yüklüyse yeni yazılar arka planda günde birkaç kez kontrol edilir.') + '</p>' +
      '<h3>Görünüm</h3><div class="row"><button class="btn" data-th="auto">Otomatik</button><button class="btn" data-th="light">Açık</button><button class="btn" data-th="dark">Koyu</button></div>' +
      '<h3 style="margin-top:28px">Diğer uygulamalar</h3><div class="apps">' + APPS.map(function (a) {
        return '<a class="card" href="' + a.url + '" target="_blank" rel="noopener"><img alt="" src="' + a.ikon + '"><div><h2 style="font-size:18px;margin:0 0 4px">' + a.ad + '</h2><p>' + a.acik + '</p></div></a>';
      }).join('') + '</div>' +
      '<p class="muted" style="font-size:13px;margin-top:24px">Ücretsiz ve reklamsızdır. Hiçbir kişisel veri toplanmaz. Kayıtlı yazılar ve ayarlar yalnızca bu cihazda tutulur. Günün türküsü bağlantıları YouTube aramasına gider. Sürüm 1.0</p>';
    $('#notif').onclick = function () { enableNotifications(this); };
    view.querySelectorAll('[data-th]').forEach(function (b) { b.onclick = function () { setTheme(b.dataset.th); }; });
  }

  /* ---------- yönlendirme ---------- */
  function route() {
    var h = location.hash || '#/', m;
    var tab = h.indexOf('#/yazilar') === 0 || h.indexOf('#/yazi/') === 0 ? 'yazilar' : h.indexOf('#/kayitli') === 0 ? 'kayitli' : h.indexOf('#/hakkinda') === 0 ? 'hakkinda' : 'bugun';
    document.querySelectorAll('.tabs a').forEach(function (a) { a.classList.toggle('on', a.dataset.tab === tab); });
    if ((m = h.match(/^#\/yazi\/(\d+)/))) vYazi(m[1]);
    else if (h.indexOf('#/yazilar') === 0) vYazilar();
    else if (h.indexOf('#/kayitli') === 0) vKayitli();
    else if (h.indexOf('#/hakkinda') === 0) vHakkinda();
    else vBugun();
    if (!m) window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', route);

  /* ---------- tema ---------- */
  function setTheme(t) { store('theme', t); if (t === 'auto') document.documentElement.removeAttribute('data-theme'); else document.documentElement.setAttribute('data-theme', t); }
  setTheme(store('theme') || 'auto');
  $('#themeBtn').onclick = function () { var c = store('theme') || 'auto'; setTheme(c === 'dark' ? 'light' : 'dark'); };
  fontSize(0);

  /* ---------- yükleme düğmesi ---------- */
  var deferred;
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault(); deferred = e;
    if (!store('installHidden')) $('#install').hidden = false;
  });
  $('#installBtn').onclick = function () { if (deferred) { deferred.prompt(); deferred = null; } $('#install').hidden = true; };
  $('#installClose').onclick = function () { $('#install').hidden = true; store('installHidden', true); };

  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(function () {});

  route();
  loadPosts().then(function () { var h = location.hash; if (!/^#\/yazi\//.test(h)) route(); });
})();
