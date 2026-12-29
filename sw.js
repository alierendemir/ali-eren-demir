/* Önbellek ve yeni yazı bildirimi */
var SURUM = 'aed-v7';
var SHELL = ['./', 'index.html', 'styles.css', 'app.js', 'data/turkuler.js', 'data/yayinlar.js', 'data/konular.js', 'data/akademik.js', 'data/sozluk.js', 'akademik.js', 'aed-uygulamalar.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/favicon.png'];
var API = 'https://public-api.wordpress.com/wp/v2/sites/114058534';
// Önbellek sınırları: telefonun depolama alanı zamanla dolmasın
var SINIR = { 'aed-api': 300, 'aed-img': 80 };
function sakla(ad, req, res) {
  return caches.open(ad).then(function (c) {
    return c.put(req, res).then(function () {
      if (!SINIR[ad]) return;
      return c.keys().then(function (ks) {
        var fazla = ks.length - SINIR[ad];
        if (fazla > 0) return Promise.all(ks.slice(0, fazla).map(function (k) { return c.delete(k); }));
      });
    });
  }).catch(function () {});
}

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(SURUM).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k.indexOf('aed-v') === 0 && k !== SURUM; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin === location.origin) {
    // Uygulama dosyaları: önce ağ, olmazsa önbellek (güncellemeler hemen gelsin)
    e.respondWith(fetch(req).then(function (res) {
      if (res.ok) { var copy = res.clone(); caches.open(SURUM).then(function (c) { c.put(req, copy); }); }
      return res;
    }).catch(function () { return caches.match(req, { ignoreSearch: true }).then(function (r) { return r || caches.match('index.html'); }); }));
  } else if (url.hostname === 'public-api.wordpress.com') {
    // Yazılar: önce ağ, çevrimdışıyken son okunan sürüm
    e.respondWith(fetch(req).then(function (res) {
      if (res.ok) sakla('aed-api', req, res.clone());
      return res;
    }).catch(function () { return caches.match(req); }));
  } else if (req.destination === 'image') {
    e.respondWith(caches.match(req).then(function (r) {
      return r || fetch(req).then(function (res) { if (res.ok || res.type === 'opaque') sakla('aed-img', req, res.clone()); return res; });
    }));
  }
});

function yeniYaziKontrol() {
  return fetch(API + '/posts?per_page=1&_fields=id,title,excerpt').then(function (r) { return r.json(); }).then(function (list) {
    var p = list[0]; if (!p) return;
    return caches.open('aed-meta').then(function (c) {
      return c.match('/__last-id').then(function (r) { return r ? r.text() : null; }).then(function (seen) {
        if (seen && +seen !== p.id) {
          var t = p.title.rendered.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&#8217;/g, '’');
          var b = p.excerpt.rendered.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').trim().slice(0, 120);
          return self.registration.showNotification('Yeni yazı: ' + t, { body: b, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', data: { id: p.id }, tag: 'yeni-yazi' })
            .then(function () { return c.put('/__last-id', new Response(String(p.id))); });
        }
        if (!seen) return c.put('/__last-id', new Response(String(p.id)));
      });
    });
  }).catch(function () {});
}
self.addEventListener('periodicsync', function (e) { if (e.tag === 'yeni-yazi') e.waitUntil(yeniYaziKontrol()); });

self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var id = e.notification.data && e.notification.data.id;
  var target = './#/' + (id ? 'yazi/' + id : '');
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (cs) {
    for (var i = 0; i < cs.length; i++) { if ('focus' in cs[i]) { cs[i].navigate(target); return cs[i].focus(); } }
    return self.clients.openWindow(target);
  }));
});
