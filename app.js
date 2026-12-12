/* Ali Eren Demir uygulaması
   Yazılar aedemir.wordpress.com sitesinden herkese açık WordPress API ile okunur.
   Hiçbir kişisel veri toplanmaz. Kayıtlılar ve ayarlar yalnızca cihazda tutulur. */
(function () {
  'use strict';
  var API = 'https://public-api.wordpress.com/wp/v2/sites/114058534';
  var SITE = 'https://aedemir.wordpress.com';
  var CAT = { siir: 7160, oyku: 111567, ders: 139532, ic: 793527419 };
  var FIELDS = 'id,date,link,title,excerpt,categories,jetpack_featured_media_url';
  var APP_URL = /github\.io$/.test(location.hostname) ? location.origin + location.pathname.replace(/index\.html$/, '') : 'https://alierendemir.github.io/ali-eren-demir/';
  var TURKU_URL = 'https://alierendemir.github.io/turku/';
  var SOSYOLOJI_URL = 'https://alierendemir.github.io/sosyoloji/';
  var view = document.getElementById('view');
  var state = { posts: [], loaded: false, filter: 'tumu', q: '', konu: '' };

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

  /* ---------- konular ---------- */
  function low(s) { return String(s || '').toLocaleLowerCase('tr'); }
  function hay(p) { return low(title(p) + ' ' + (p.excerpt ? p.excerpt.rendered : '')); }
  function konuOf(p) { var h = hay(p); return (window.KONULAR || []).filter(function (k) { return k.k.some(function (w) { return h.indexOf(w) > -1; }); }); }
  function related(keys, n) {
    return state.posts.filter(function (p) { return !has(p, CAT.siir) && !isIndex(p); }).map(function (p) {
      var t = low(title(p)), e = low(p.excerpt.rendered), sc = 0;
      keys.forEach(function (k) { if (t.indexOf(k) > -1) sc += 3; if (e.indexOf(k) > -1) sc += 1; });
      return { p: p, sc: sc };
    }).filter(function (x) { return x.sc > 0; }).sort(function (a, b) { return b.sc - a.sc; }).slice(0, n || 3).map(function (x) { return x.p; });
  }

  /* ---------- okuma ilerlemesi ---------- */
  function progs(v) { return v === undefined ? (store('prog') || {}) : store('prog', v); }
  function saveProg(id, t, r) {
    var all = progs(); if (r > 0.97) delete all[id]; else if (r > 0.04) all[id] = { r: Math.round(r * 1000) / 1000, t: t, at: Date.now() };
    var keys = Object.keys(all).sort(function (a, b) { return all[b].at - all[a].at; }); keys.slice(30).forEach(function (k) { delete all[k]; });
    progs(all);
  }
  function scrollRatio() { var a = document.querySelector('.reader'); if (!a) return 0; var top = a.offsetTop, h = a.offsetHeight - innerHeight * 0.6; return h > 0 ? Math.max(0, Math.min(1, (scrollY - top + innerHeight * 0.3) / h)) : 1; }

  /* ---------- sesli okuma ---------- */
  var tts = { on: false, paused: false };
  function ttsStop() { if ('speechSynthesis' in window) speechSynthesis.cancel(); tts.on = false; tts.paused = false; var b = $('#tts'); if (b) b.textContent = '🔊 Dinle'; }
  function ttsToggle(btn) {
    if (!('speechSynthesis' in window)) { toast('Bu cihaz sesli okumayı desteklemiyor'); return; }
    if (tts.on && !tts.paused) { speechSynthesis.pause(); tts.paused = true; btn.textContent = '▶ Sürdür'; return; }
    if (tts.on && tts.paused) { speechSynthesis.resume(); tts.paused = false; btn.textContent = '⏸ Duraklat'; return; }
    var parts = [];
    document.querySelectorAll('.reader p, .reader h2, .reader h3, .reader li, .reader blockquote, .reader pre, .reader .wp-block-verse').forEach(function (n) {
      var t = n.innerText.replace(/\s+/g, ' ').trim(); if (!t) return;
      (t.match(/[^.!?…]+[.!?…]*\s*/g) || [t]).reduce(function (acc, x) { if (acc.length && (acc[acc.length - 1] + x).length < 220) acc[acc.length - 1] += x; else acc.push(x); return acc; }, []).forEach(function (c) { parts.push(c); });
    });
    if (!parts.length) parts = [$('.reader').innerText];
    var voices = speechSynthesis.getVoices(), v = voices.filter(function (x) { return /^tr/i.test(x.lang); })[0];
    speechSynthesis.cancel(); tts.on = true; tts.paused = false; btn.textContent = '⏸ Duraklat';
    parts.forEach(function (t, i) {
      var u = new SpeechSynthesisUtterance(t); u.lang = 'tr-TR'; if (v) u.voice = v; u.rate = store('ttsRate') || 1;
      if (i === parts.length - 1) u.onend = function () { ttsStop(); };
      speechSynthesis.speak(u);
    });
  }

  /* ---------- dize kartı ---------- */
  function poemLines(html) {
    var d = document.createElement('div'); d.innerHTML = String(html).replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|div|h\d|li)>/gi, '\n');
    return decode(d.textContent).split('\n').map(function (l) { return l.replace(/\s+/g, ' ').trim(); }).filter(function (l) { return l.length > 2 && l.length < 110 && !/^(paylaş|share|beğen|like)/i.test(l); });
  }
  function pickDize(lines, salt) {
    if (!lines.length) return '';
    var i = seed(salt) % lines.length; if (i === lines.length - 1 && i > 0) i--; var a = lines[i], b = lines[i + 1];
    return b && (a + b).length < 120 ? a + '\n' + b : a;
  }
  function wrap(ctx, text, maxW) {
    var out = [];
    text.split('\n').forEach(function (para) {
      var line = '';
      para.split(' ').forEach(function (w) { var t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; });
      out.push(line);
    });
    return out;
  }
  function cardImage(dize, baslik) {
    var W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H;
    var x = c.getContext('2d'), dark = document.documentElement.getAttribute('data-theme') === 'dark' || (!document.documentElement.getAttribute('data-theme') && matchMedia('(prefers-color-scheme: dark)').matches);
    var bg = dark ? '#1B1A17' : '#F4EFE4', ink = dark ? '#ECE6D8' : '#1F1E1A', acc = dark ? '#E07A55' : '#C15F3C', mut = dark ? '#A39E91' : '#6B6960';
    x.fillStyle = bg; x.fillRect(0, 0, W, H);
    x.strokeStyle = acc; x.lineWidth = 3; x.strokeRect(54, 54, W - 108, H - 108);
    x.fillStyle = acc; x.font = '600 30px Georgia, serif'; x.textAlign = 'center'; x.fillText('GÜNÜN DİZESİ', W / 2, 170);
    var size = dize.length > 80 ? 56 : 66; x.font = 'italic ' + size + 'px Georgia, serif';
    var lines = wrap(x, dize, W - 260), lh = size * 1.45, y = H / 2 - (lines.length - 1) * lh / 2;
    x.fillStyle = ink; x.font = 'bold 160px Georgia, serif'; x.globalAlpha = .12; x.fillText('“', W / 2, y - lh * .9); x.globalAlpha = 1;
    x.font = 'italic ' + size + 'px Georgia, serif';
    lines.forEach(function (l, i) { x.fillText(l, W / 2, y + i * lh); });
    x.fillStyle = mut; x.font = '34px Georgia, serif'; x.fillText('— ' + baslik, W / 2, y + lines.length * lh + 50);
    x.fillStyle = ink; x.font = '600 40px Georgia, serif'; x.fillText('Ali Eren Demir', W / 2, H - 170);
    x.fillStyle = mut; x.font = '28px -apple-system, Segoe UI, Roboto, sans-serif'; x.fillText(APP_URL.replace(/^https?:\/\//, '').replace(/\/$/, ''), W / 2, H - 120);
    return c;
  }
  function showDizeCard(dize, baslik, postId) {
    if (!dize) { toast('Bu şiirden dize alınamadı'); return; }
    var c = cardImage(dize, baslik), m = document.createElement('div');
    m.className = 'modal'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-label', 'Dize kartı');
    m.innerHTML = '<div class="sheet"><img alt="Dize kartı" src="' + c.toDataURL('image/png') + '"><div class="row" style="justify-content:center;margin-top:14px"><button class="btn primary" data-a="share">Paylaş</button><button class="btn" data-a="save">Kaydet</button><button class="btn" data-a="close">Kapat</button></div></div>';
    document.body.appendChild(m);
    m.onclick = function (e) {
      var a = e.target.dataset && e.target.dataset.a; if (e.target === m) a = 'close';
      if (a === 'close') m.remove();
      if (a === 'save') { var l = document.createElement('a'); l.download = 'gunun-dizesi.png'; l.href = c.toDataURL('image/png'); l.click(); }
      if (a === 'share') c.toBlob(function (b) {
        var f = new File([b], 'gunun-dizesi.png', { type: 'image/png' }), url = APP_URL + (postId ? '#/yazi/' + postId : '');
        if (navigator.canShare && navigator.canShare({ files: [f] })) navigator.share({ files: [f], text: dize.replace(/\n/g, ' / ') + ' — Ali Eren Demir\n' + url }).catch(function () {});
        else share({ title: baslik, text: dize.replace(/\n/g, ' / ') + ' — Ali Eren Demir', url: url });
      });
    };
  }
  function dizeFor(id, salt) {
    return fetch(API + '/posts/' + id + '?_fields=id,title,content').then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .then(function (p) { return { dize: pickDize(poemLines(p.content.rendered), salt), baslik: title(p), id: p.id }; });
  }

  /* ---------- Sosyoloji Cebimde bağlantıları ---------- */
  // Yazıda geçen kavram ve kuramcı adlarının ilkini Sosyoloji Cebimde'deki sayfasına bağlar.
  // Türkçe ekler için adın ardından kesme işaretli ya da en çok dört harflik bir ek kabul edilir.
  var HARF = /[a-zçğıöşüâîûéèëäàáíóúñ]/;
  function kavramBagla(kok) {
    var S = window.SOZLUK || []; if (!S.length || !kok) return [];
    var terim = [];
    S.forEach(function (e) { e.k.forEach(function (k) { terim.push({ k: k, e: e }); }); });
    terim.sort(function (a, b) { return b.k.length - a.k.length; });
    var bulunan = [], kullanildi = {}, kuyruk = [];
    var w = document.createTreeWalker(kok, NodeFilter.SHOW_TEXT, { acceptNode: function (n) {
      return n.parentNode.closest('a,h1,h2,h3,h4,h5,h6,pre,code,figcaption,.wp-block-verse,button') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
    } });
    while (w.nextNode()) kuyruk.push(w.currentNode);
    function ilkEslesme(kucuk) {
      var en = null;
      terim.forEach(function (t) {
        if (kullanildi[t.e.tur + t.e.id]) return;
        for (var at = 0, j; (j = kucuk.indexOf(t.k, at)) > -1; at = j + 1) {
          if (j > 0 && HARF.test(kucuk.charAt(j - 1))) continue;
          var son = j + t.k.length, ek = kucuk.slice(son).match(/^(['’][a-zçğıöşü]+|[a-zçğıöşü]{0,4})/)[0];
          if (HARF.test(kucuk.charAt(son + ek.length))) continue;
          if (!en || j < en.j) en = { j: j, t: t };
          break;
        }
      });
      return en;
    }
    while (kuyruk.length && bulunan.length < 15) {
      var n = kuyruk.shift(), metin = n.nodeValue, kucuk = metin.toLocaleLowerCase('tr');
      if (kucuk.length !== metin.length) continue;
      var m = ilkEslesme(kucuk); if (!m) continue;
      var orta = n.splitText(m.j), kalan = orta.splitText(m.t.k.length), a = document.createElement('a');
      a.className = 'kavram'; a.target = '_blank'; a.rel = 'noopener';
      a.href = SOSYOLOJI_URL + '#/' + m.t.e.tur + '/' + encodeURIComponent(m.t.e.id);
      a.title = 'Sosyoloji Cebimde: ' + m.t.e.ad;
      a.textContent = orta.nodeValue; orta.parentNode.replaceChild(a, orta);
      kullanildi[m.t.e.tur + m.t.e.id] = 1; bulunan.push(m.t.e);
      kuyruk.unshift(kalan);
    }
    return bulunan;
  }

  /* ---------- akademik yayınlar ---------- */
  var OA_SURE = 24 * 60 * 60 * 1000;
  function eserler() {
    var O = window.AKADEMIK_ORTAK, A = window.AKADEMIK, Y = window.YAYINLAR || { makaleler: [] };
    var liste = A && A.eserler ? A.eserler : Y.makaleler.map(function (m) {
      return { doi: m.doi || '', baslik: m.ad, yil: m.yil, tur: 'makale', dergi: m.dergi, cilt: m.cilt, sayfa: m.sayfa, yazarlar: m.yazar.split(', '), atif: 0, url: m.url };
    });
    var canli = store('oa');
    if (O && canli && canli.list) liste = O.birlestir(liste, canli.list);
    // Elle girilen anahtar sözcükler blogdaki ilgili yazıları bulmak için eşleşen yayına eklenir.
    return liste.map(function (e) {
      var m = Y.makaleler.filter(function (x) { return (x.doi && x.doi === e.doi) || (O && O.anahtar(x.ad) === O.anahtar(e.baslik)); })[0];
      return m && m.anahtar ? Object.assign({}, e, { anahtar: m.anahtar }) : e;
    });
  }
  // Atıf sayıları ve yeni yayınlar OpenAlex'ten günde en çok bir kez alınır. İstekte kullanıcıya ait bir bilgi yoktur.
  function openalexYenile() {
    var O = window.AKADEMIK_ORTAK, c = store('oa');
    if (!O || !navigator.onLine || (c && Date.now() - c.at < OA_SURE)) return;
    fetch(O.OA_URL).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) {
      store('oa', { at: Date.now(), list: j.results.map(O.openalexten).filter(Boolean) });
      if (location.hash.indexOf('#/yayinlar') === 0) vYayinlar();
    }).catch(function () {});
  }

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
  function toast(msg) {
    var t = $('#toast'); if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(function () { t.classList.remove('on'); }, 2200);
  }
  function share(data) {
    if (navigator.share) return navigator.share(data).catch(function () {});
    var s = (data.text ? data.text + '\n' : '') + data.url;
    if (navigator.clipboard) navigator.clipboard.writeText(s).then(function () { toast('Bağlantı kopyalandı'); }, function () { prompt('Bağlantıyı kopyalayın', data.url); });
    else prompt('Bağlantıyı kopyalayın', data.url);
  }
  function shareApp() {
    share({ title: 'Ali Eren Demir', text: 'Ali Eren Demir’in yazıları, şiirleri ve akademik yayınları. Her gün bir yazı, bir şiir ve bir türkü.', url: APP_URL });
  }
  function alertBox(msg) { var p = document.createElement('p'); p.className = 'note'; p.textContent = msg; view.appendChild(p); }

  /* ---------- görünümler ---------- */
  function cardFor(p, label, withImg) {
    return '<a class="card" href="#/yazi/' + p.id + '">' + (label ? '<p class="label">' + label + '</p>' : '') +
      (withImg && p.img ? '<img loading="lazy" alt="" src="' + esc(p.img + (p.img.indexOf('?') > -1 ? '&' : '?') + 'w=900') + '">' : '') +
      '<h2>' + esc(title(p)) + '</h2><p>' + esc(p.excerpt.rendered.slice(0, 170)) + (p.excerpt.rendered.length > 170 ? '…' : '') + '</p></a>';
  }
  function skeleton() { view.innerHTML = '<div class="skel" style="width:40%"></div><div class="skel"></div><div class="skel"></div><div class="skel" style="width:70%"></div>'; }

  function loadError() {
    view.innerHTML = '<h1>Bugün</h1><p class="empty">Yazılar şu anda yüklenemedi. İnternet bağlantınızı kontrol edip yeniden deneyin.</p><p style="text-align:center"><button class="btn primary" id="retry">Yeniden dene</button></p>';
    $('#retry').onclick = retry;
  }
  function retry() { state.loaded = false; skeleton(); loadPosts().then(route); }
  function vBugun() {
    if (!state.posts.length) { if (state.loaded) loadError(); else skeleton(); return; }
    var d = new Date();
    var yazilar = state.posts.filter(function (p) { return !has(p, CAT.siir) && !has(p, CAT.ic) && !isIndex(p); });
    var siirler = state.posts.filter(function (p) { return has(p, CAT.siir); });
    var gy = pick(yazilar, 'y'), gs = pick(siirler, 's'), gt = pick(window.TURKULER || [], 't');
    var son = state.posts.slice().sort(function (a, b) { return new Date(b.date) - new Date(a.date); }).filter(function (p) { return !isIndex(p); }).slice(0, 5);
    var q = encodeURIComponent(gt ? gt.ad + ' ' + (gt.kim === 'Anonim' ? 'türkü' : gt.kim) : '');
    var dinle = gt && gt.yt ? 'https://www.youtube.com/watch?v=' + encodeURIComponent(gt.yt) : 'https://www.youtube.com/results?search_query=' + q;
    var pr = progs(), devam = Object.keys(pr).sort(function (a, b) { return pr[b].at - pr[a].at; })[0];
    var bt = state.posts.filter(function (p) { var x = new Date(p.date); return x.getFullYear() < d.getFullYear() && x.getMonth() === d.getMonth() && x.getDate() === d.getDate() && !isIndex(p); });
    var btLabel = 'Bu tarihte';
    if (!bt.length) {
      btLabel = 'Geçmiş yıllarda bu hafta';
      bt = state.posts.filter(function (p) {
        var x = new Date(p.date); if (x.getFullYear() >= d.getFullYear() || isIndex(p)) return false;
        var y = new Date(d.getFullYear(), x.getMonth(), x.getDate()); return Math.abs(y - new Date(d.getFullYear(), d.getMonth(), d.getDate())) <= 3 * 864e5;
      });
    }
    bt = bt.sort(function (a, b) { return new Date(b.date) - new Date(a.date); }).slice(0, 4);
    view.innerHTML =
      '<p class="date">' + GUNLER[d.getDay()] + ', ' + d.getDate() + ' ' + AYLAR[d.getMonth()] + '</p><h1>Bugün</h1>' +
      (gy ? cardFor(gy, 'Günün yazısı', true) : '') +
      (devam ? '<a class="card continue" href="#/yazi/' + devam + '"><p class="label">Kaldığınız yerden devam edin</p><h2>' + esc(decode(pr[devam].t)) + '</h2><div class="bar"><i style="width:' + Math.round(pr[devam].r * 100) + '%"></i></div><p>%' + Math.round(pr[devam].r * 100) + ' okundu</p></a>' : '') +
      (gs ? cardFor(gs, 'Günün şiiri', false).replace('</a>', '</a><div class="row card-after"><button class="btn" id="dize">❝ Günün dizesi kartı</button></div>') : '') +
      (gt ? '<div class="card"><p class="label">Günün türküsü</p><h2>' + esc(gt.ad) + '</h2><p>' + esc(gt.kim) + (gt.yore ? ' · ' + esc(gt.yore) : '') + '</p><div class="row" style="margin-top:12px"><a class="btn primary" target="_blank" rel="noopener" href="' + esc(dinle) + '">▶ Dinle</a>' +
        (gt.id ? '<a class="btn" target="_blank" rel="noopener" href="' + TURKU_URL + '#/t/' + encodeURIComponent(gt.id) + '">Türkü Defteri’nde aç ↗</a>' : '') + '</div></div>' : '') +
      (bt.length ? '<h3 style="margin:26px 0 4px">' + btLabel + '</h3><div class="list">' + bt.map(function (p) { return '<a href="#/yazi/' + p.id + '"><div class="t">' + esc(title(p)) + '</div><div class="m">' + new Date(p.date).getFullYear() + ' · ' + tur(p) + '</div></a>'; }).join('') + '</div>' : '') +
      '<h3 style="margin:26px 0 4px">Son yazılar</h3><div class="list">' + son.map(listItem).join('') + '</div>' +
      '<p style="margin-top:18px"><a class="btn" href="#/yazilar">Tüm yazılar →</a></p>';
    var db = $('#dize');
    if (db) db.onclick = function () { db.disabled = true; dizeFor(gs.id, 'd').then(function (r) { showDizeCard(r.dize, r.baslik, r.id); }).catch(function () { toast('Şiir şu anda açılamadı'); }).then(function () { db.disabled = false; }); };
  }
  function listItem(p) {
    var pr = progs()[p.id];
    return '<a href="#/yazi/' + p.id + '"><div class="t">' + esc(title(p)) + '</div><div class="m">' + tur(p) + ' · ' + tarih(p.date) + (pr ? ' · <span class="acc">%' + Math.round(pr.r * 100) + ' okundu</span>' : '') + '</div></a>';
  }

  var FILTERS = [['tumu', 'Tümü'], ['yazi', 'Yazılar'], ['siir', 'Şiirler'], ['oyku', 'Öyküler'], ['ders', 'Ders notları']];
  function vYazilar() {
    view.innerHTML = '<h1>Yazılar</h1><input class="search" type="search" placeholder="Başlıkta ya da özette ara" value="' + esc(state.q) + '" aria-label="Ara">' +
      '<div class="chips" role="group" aria-label="Tür">' + FILTERS.map(function (f) { return '<button class="chip" data-f="' + f[0] + '" aria-pressed="' + (state.filter === f[0]) + '">' + f[1] + '</button>'; }).join('') + '</div>' +
      '<p class="label" style="margin:6px 0 8px">Konular</p><div class="chips topics" role="group" aria-label="Konu">' + (window.KONULAR || []).map(function (k) {
        var n = state.posts.filter(function (p) { return konuOf(p).indexOf(k) > -1; }).length;
        return '<button class="chip" data-k="' + k.id + '" aria-pressed="' + (state.konu === k.id) + '">' + k.ad + (n ? ' <small>' + n + '</small>' : '') + '</button>';
      }).join('') + '</div><div class="list" id="lst"></div>';
    var draw = function () {
      var q = state.q.toLocaleLowerCase('tr');
      var r = state.posts.filter(function (p) {
        var f = state.filter;
        var ok = f === 'tumu' || (f === 'siir' && has(p, CAT.siir)) || (f === 'oyku' && has(p, CAT.oyku)) || (f === 'ders' && has(p, CAT.ders)) ||
          (f === 'yazi' && !has(p, CAT.siir) && !has(p, CAT.oyku) && !has(p, CAT.ders) && !has(p, CAT.ic));
        var kk = state.konu && (window.KONULAR || []).filter(function (k) { return k.id === state.konu; })[0];
        if (kk && konuOf(p).indexOf(kk) < 0) return false;
        return ok && (!q || (title(p) + ' ' + p.excerpt.rendered).toLocaleLowerCase('tr').indexOf(q) > -1);
      }).sort(function (a, b) { return new Date(b.date) - new Date(a.date); });
      $('#lst').innerHTML = r.length ? r.map(listItem).join('') : '<p class="empty">' + (state.posts.length ? 'Sonuç bulunamadı.' : state.loaded ? 'Yazılar şu anda yüklenemedi. <button class="btn" id="retry">Yeniden dene</button>' : 'Yükleniyor…') + '</p>';
      if ($('#retry')) $('#retry').onclick = retry;
    };
    $('.search').addEventListener('input', function (e) { state.q = e.target.value; draw(); });
    view.querySelectorAll('.chip[data-f]').forEach(function (b) { b.onclick = function () { state.filter = b.dataset.f; view.querySelectorAll('.chip[data-f]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); draw(); }; });
    view.querySelectorAll('.chip[data-k]').forEach(function (b) { b.onclick = function () { state.konu = state.konu === b.dataset.k ? '' : b.dataset.k; view.querySelectorAll('.chip[data-k]').forEach(function (x) { x.setAttribute('aria-pressed', x.dataset.k === state.konu); }); draw(); }; });
    draw();
  }

  function favs(v) { return v === undefined ? (store('favs') || []) : store('favs', v); }
  function vYazi(id) {
    id = +id; skeleton();
    var meta = state.posts.filter(function (p) { return p.id === id; })[0];
    fetch(API + '/posts/' + id + '?_fields=id,date,link,title,content,categories').then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (p) {
      if (location.hash !== '#/yazi/' + id) return;
      setTitle(title(p));
      var saved = favs().some(function (f) { return f.id === id; });
      view.innerHTML = '<p class="date">' + tur(p) + ' · ' + tarih(p.date) + '</p><h1>' + esc(title(p)) + '</h1>' +
        '<div class="tools"><button class="btn" id="fav">' + (saved ? '♥ Kayıtlı' : '♡ Kaydet') + '</button><button class="btn" id="shr">Paylaş</button>' +
        '<button class="btn" id="tts">🔊 Dinle</button>' + (has(p, CAT.siir) ? '<button class="btn" id="dz">❝ Dize kartı</button>' : '') +
        '<button class="btn" id="fsm" aria-label="Yazıyı küçült">A−</button><button class="btn" id="fsp" aria-label="Yazıyı büyüt">A+</button></div>' +
        '<article class="reader">' + clean(p.content.rendered) + '</article>' +
        (function () {
          var ks = konuOf({ title: p.title, excerpt: { rendered: text(p.content.rendered).slice(0, 600) } });
          var rel = related(ks.length ? ks[0].k : [], 4).filter(function (x) { return x.id !== id; }).slice(0, 3);
          return (ks.length ? '<div class="chips" style="margin-top:26px">' + ks.map(function (k) { return '<a class="chip" href="#/yazilar" data-k="' + k.id + '">' + k.ad + '</a>'; }).join('') + '</div>' : '') +
            (rel.length ? '<h3 style="margin:18px 0 4px">İlgili yazılar</h3><div class="list">' + rel.map(listItem).join('') + '</div>' : '');
        })() +
        '<div class="card share-card"><p class="label">Uygulamayı paylaş</p><p>Bu yazıyı beğendiyseniz uygulamayı sevdiklerinize gönderebilirsiniz. Her gün yeni bir yazı, şiir ve türkü onları bekliyor olacak.</p>' +
        '<div class="row" style="margin-top:12px"><button class="btn primary" id="shrApp">Uygulamayı paylaş</button><a class="btn" target="_blank" rel="noopener" href="' + esc(p.link) + '">Sitede aç ↗</a></div></div>';
      if (!has(p, CAT.siir)) {
        var kv = kavramBagla($('.reader'));
        if (kv.length) {
          var box = document.createElement('div'); box.className = 'kavramlar';
          box.innerHTML = '<p class="label">Bu yazıdaki kavramlar</p><div class="chips">' + kv.map(function (e) {
            return '<a class="chip" target="_blank" rel="noopener" href="' + SOSYOLOJI_URL + '#/' + e.tur + '/' + encodeURIComponent(e.id) + '">' + esc(e.ad) + ' ↗</a>';
          }).join('') + '</div><p class="muted" style="font-size:13px;margin:4px 0 0">Bağlantılar Sosyoloji Cebimde uygulamasında açılır.</p>';
          $('.reader').insertAdjacentElement('afterend', box);
        }
      }
      $('#fav').onclick = function () {
        var f = favs(), i = f.findIndex(function (x) { return x.id === id; });
        if (i > -1) { f.splice(i, 1); this.textContent = '♡ Kaydet'; } else { f.unshift({ id: id, title: { rendered: p.title.rendered }, date: p.date, categories: p.categories }); this.textContent = '♥ Kayıtlı'; }
        favs(f);
      };
      $('#shr').onclick = function () { share({ title: title(p), text: title(p) + ' · Ali Eren Demir', url: APP_URL + '#/yazi/' + id }); };
      $('#shrApp').onclick = shareApp;
      $('#fsm').onclick = function () { fontSize(-1); }; $('#fsp').onclick = function () { fontSize(1); };
      $('#tts').onclick = function () { ttsToggle(this); };
      if ($('#dz')) $('#dz').onclick = function () {
        var sel = String(window.getSelection ? getSelection() : '').trim();
        showDizeCard(sel && sel.length < 160 ? sel : pickDize(poemLines(p.content.rendered), 'p' + id), title(p), id);
      };
      view.querySelectorAll('.chip[data-k]').forEach(function (a) { a.onclick = function () { state.konu = a.dataset.k; state.filter = 'tumu'; }; });
      var prev = progs()[id];
      window.scrollTo(0, 0);
      if (prev && prev.r > 0.04) {
        var bar = document.createElement('div'); bar.className = 'resume';
        bar.innerHTML = '<span>Kaldığınız yer: %' + Math.round(prev.r * 100) + '</span><button class="btn primary">Devam et</button><button class="icon-btn" aria-label="Kapat">×</button>';
        view.insertBefore(bar, $('.reader'));
        bar.querySelector('.primary').onclick = function () { var a = $('.reader'), h = a.offsetHeight - innerHeight * 0.6; window.scrollTo({ top: a.offsetTop + prev.r * h - innerHeight * 0.3, behavior: 'smooth' }); bar.remove(); };
        bar.querySelector('.icon-btn').onclick = function () { bar.remove(); };
      }
      var t = title(p), pb = $('#progress');
      onScroll = function () { var r = scrollRatio(); pb.style.width = (r * 100) + '%'; clearTimeout(onScroll.h); onScroll.h = setTimeout(function () { if (location.hash === '#/yazi/' + id) saveProg(id, t, r); }, 400); };
    }).catch(function () {
      view.innerHTML = '<h1>' + esc(meta ? title(meta) : 'Yazı') + '</h1><p class="empty">Bu yazı şu anda açılamadı. İnternet bağlantınızı kontrol edin. Daha önce açtığınız yazılar çevrimdışı da okunabilir.</p>' +
        (meta ? '<p><a class="btn" href="' + esc(meta.link) + '" target="_blank" rel="noopener">Sitede aç ↗</a></p>' : '');
    });
  }
  function clean(html) {
    var d = document.createElement('div'); d.innerHTML = html;
    d.querySelectorAll('script,style,iframe[src*="ads"],.sharedaddy,.jp-relatedposts,.wpcnt').forEach(function (n) { n.remove(); });
    // Yazı içeriğinden gelebilecek satır içi betikleri temizle (onclick, onerror, javascript: bağlantıları)
    d.querySelectorAll('*').forEach(function (n) {
      Array.prototype.slice.call(n.attributes).forEach(function (at) {
        if (/^on/i.test(at.name) || (/^(href|src|xlink:href|action|formaction)$/i.test(at.name) && /^\s*javascript:/i.test(at.value))) n.removeAttribute(at.name);
      });
    });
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

  var TURLER = { makale: 'Makaleler', inceleme: 'Kitap incelemeleri', bolum: 'Kitap bölümleri', onbaski: 'Ön baskılar (SSRN)' };
  function apa(e) {
    return e.yazarlar.join(', ') + ' (' + (e.yil || 't.y.') + '). ' + e.baslik + '. ' + (e.dergi || '') + (e.cilt ? ', ' + e.cilt : '') + (e.sayfa ? ', ' + e.sayfa : '') + '. ' + (e.doi ? 'https://doi.org/' + e.doi : e.url);
  }
  function vYayinlar() {
    var Y = window.YAYINLAR || { profiller: [], kitaplar: [], makaleler: [], tezler: [], diger: [] };
    var E = eserler(), A = window.AKADEMIK, canli = store('oa');
    var mk = E.filter(function (e) { return e.tur === 'makale'; }), atif = E.reduce(function (t, e) { return t + (e.atif || 0); }, 0);
    var tarihi = canli && canli.at ? new Date(canli.at) : A && A.guncelleme ? new Date(A.guncelleme) : null;
    function satir(e) {
      var i = E.indexOf(e), rel = e.anahtar && state.posts.length ? related(e.anahtar, 3) : [];
      var meta = esc(e.dergi || '') + (e.cilt ? ', ' + esc(e.cilt) : '') + (e.sayfa ? ', ss. ' + esc(e.sayfa) : '') +
        (e.yazarlar.length > 1 ? '<br>' + esc(e.yazarlar.join(', ')) : '');
      return '<div class="pub-wrap"><div class="pub"><a href="' + esc(e.url) + '" target="_blank" rel="noopener"><div class="t">' + esc(e.baslik) + '</div><div class="m">' + meta + '</div></a>' +
        '<div class="pub-side">' + (e.atif ? '<span class="atif" title="Atıf sayısı">' + e.atif + ' atıf</span>' : '') + '<button class="cite" data-i="' + i + '" aria-label="Kaynakçayı kopyala">Kaynakça</button></div></div>' +
        (rel.length ? '<div class="rel"><span>Blogda ilgili yazılar:</span>' + rel.map(function (p) { return '<a href="#/yazi/' + p.id + '">' + esc(title(p)) + '</a>'; }).join('') + '</div>' : '') + '</div>';
    }
    function bolum(tur) {
      var l = E.filter(function (e) { return e.tur === tur; }); if (!l.length) return '';
      if (tur !== 'makale') return '<h3>' + TURLER[tur] + '</h3><div class="list">' + l.map(satir).join('') + '</div>';
      var yillar = []; l.forEach(function (e) { if (yillar.indexOf(e.yil) < 0) yillar.push(e.yil); });
      return '<h3>Makaleler</h3>' + yillar.map(function (y) { return '<p class="year">' + y + '</p><div class="list">' + l.filter(function (e) { return e.yil === y; }).map(satir).join('') + '</div>'; }).join('');
    }
    function basit(m, meta) { return '<div class="pub-wrap"><div class="pub"><a href="' + esc(m.url) + '" target="_blank" rel="noopener"><div class="t">' + esc(m.ad) + '</div><div class="m">' + meta + '</div></a></div></div>'; }
    var bolumler = Y.diger.filter(function (d) { return !A || d.tur === 'Kitap bölümü'; });
    view.innerHTML = '<h1>Yayınlar</h1><p class="muted">Kitaplar, hakemli dergi makaleleri, kitap incelemeleri ve tezler. Her başlık yayının kendi sayfasına gider.</p>' +
      '<div class="chips profiles">' + Y.profiller.map(function (p) { return '<a class="chip" target="_blank" rel="noopener" href="' + esc(p.url) + '">' + esc(p.ad) + ' ↗</a>'; }).join('') + '</div>' +
      '<div class="stats four"><div><b>' + Y.kitaplar.length + '</b><span>Kitap</span></div><div><b>' + mk.length + '</b><span>Makale</span></div><div><b>' + atif + '</b><span>Atıf</span></div><div><b>' + Y.tezler.length + '</b><span>Tez</span></div></div>' +
      '<h3>Kitaplar</h3><div class="books">' + Y.kitaplar.map(function (k) {
        return '<a class="card book" target="_blank" rel="noopener" href="' + esc(k.url) + '"><div class="spine">' + esc(k.ad.charAt(0)) + '</div><div><h2>' + esc(k.ad) + '</h2><p>' + esc(k.yazar) + ' · ' + esc(k.yayinevi) + (k.yil ? ', ' + k.yil : '') + '</p>' + (k.acik ? '<p class="desc">' + esc(k.acik) + '</p>' : '') + '</div></a>';
      }).join('') + '</div>' +
      bolum('makale') + bolum('inceleme') + bolum('bolum') +
      (bolumler.length ? '<h3>' + (A ? 'Diğer kitap bölümleri' : 'Kitap bölümü ve incelemeler') + '</h3><div class="list">' + bolumler.map(function (d) { return basit(d, esc(d.tur) + ' · ' + esc(d.yer) + (d.yil ? ', ' + d.yil : '')); }).join('') + '</div>' : '') +
      '<h3>Tezler</h3><div class="list">' + Y.tezler.map(function (t) { return basit(t, esc(t.tur) + (t.yer ? ' · ' + esc(t.yer) : '') + ' · ' + t.yil + (t.danisman ? ' · Danışman: ' + esc(t.danisman) : '')); }).join('') + '</div>' +
      (E.some(function (e) { return e.tur === 'onbaski'; }) ? '<details class="more"><summary>' + TURLER.onbaski + '</summary>' + bolum('onbaski').replace(/^<h3>.*?<\/h3>/, '') + '</details>' : '') +
      '<p class="note" style="margin-top:22px">Makale listesi ve atıf sayıları OpenAlex ile DergiPark’tan kendiliğinden gelir' + (tarihi ? ' (son güncelleme ' + tarihi.getDate() + ' ' + AYLAR[tarihi.getMonth()] + ' ' + tarihi.getFullYear() + ')' : '') +
      '. Google Akademik farklı kaynakları da saydığı için orada daha yüksek sayılar görünebilir.</p>' +
      '<p><button class="btn" id="shrPub">Yayınlar sayfasını paylaş</button></p>';
    view.querySelectorAll('.cite').forEach(function (b) {
      b.onclick = function () {
        var s = apa(E[+b.dataset.i]);
        if (navigator.clipboard) navigator.clipboard.writeText(s).then(function () { toast('Kaynakça kopyalandı'); }, function () { prompt('Kaynakça', s); });
        else prompt('Kaynakça', s);
      };
    });
    $('#shrPub').onclick = function () { share({ title: 'Ali Eren Demir · Yayınlar', text: 'Ali Eren Demir’in kitapları ve akademik yayınları', url: APP_URL + '#/yayinlar' }); };
    openalexYenile();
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
      '<p><button class="btn primary" id="shareApp">Uygulamayı paylaş</button></p>' +
      '<h3>Bildirimler</h3><p class="muted">Sitede yeni bir yazı yayınlandığında haber verir.</p>' +
      '<p><button class="btn primary" id="notif">' + (perm === 'granted' ? 'Bildirimler açık' : 'Bildirimleri aç') + '</button></p>' +
      '<p class="note">' + (ios ? 'iPhone’da bildirim için uygulamayı Safari’de Paylaş → Ana Ekrana Ekle ile ekleyip ana ekrandaki simgeden açın. Yeni yazı uyarısı uygulamayı açtığınızda gelir.' : 'Android’de uygulama yüklüyse yeni yazılar arka planda günde birkaç kez kontrol edilir.') + '</p>' +
      '<h3>Görünüm</h3><div class="row"><button class="btn" data-th="auto">Otomatik</button><button class="btn" data-th="light">Açık</button><button class="btn" data-th="dark">Koyu</button></div>' +
      '<h3 style="margin-top:28px">Diğer uygulamalar</h3><div class="apps">' + APPS.map(function (a) {
        return '<a class="card" href="' + a.url + '" target="_blank" rel="noopener"><img alt="" src="' + a.ikon + '"><div><h2 style="font-size:18px;margin:0 0 4px">' + a.ad + '</h2><p>' + a.acik + '</p></div></a>';
      }).join('') + '</div>' +
      '<p class="muted" style="font-size:13px;margin-top:24px">Ücretsiz ve reklamsızdır. Hiçbir kişisel veri toplanmaz. Kayıtlı yazılar ve ayarlar yalnızca bu cihazda tutulur. Günün türküsü Türkü Defteri’nden gelir ve dinleme bağlantıları YouTube’a gider. Yayınlar sayfası atıf sayılarını OpenAlex’ten alır, bu istekte sizinle ilgili bir bilgi gönderilmez. Sürüm 1.3</p>';
    $('#notif').onclick = function () { enableNotifications(this); };
    $('#shareApp').onclick = shareApp;
    view.querySelectorAll('[data-th]').forEach(function (b) { b.onclick = function () { setTheme(b.dataset.th); }; });
  }

  /* ---------- yönlendirme ---------- */
  var onScroll = null;
  window.addEventListener('scroll', function () { if (onScroll) onScroll(); }, { passive: true });
  function route() {
    var h = location.hash || '#/', m;
    onScroll = null; ttsStop(); var pb = $('#progress'); if (pb) pb.style.width = '0';
    var md = $('.modal'); if (md) md.remove();
    var tab = h.indexOf('#/yazilar') === 0 || h.indexOf('#/yazi/') === 0 ? 'yazilar' : h.indexOf('#/kayitli') === 0 ? 'kayitli' : h.indexOf('#/yayinlar') === 0 ? 'yayinlar' : h.indexOf('#/hakkinda') === 0 ? 'hakkinda' : 'bugun';
    document.querySelectorAll('.tabs a').forEach(function (a) { var on = a.dataset.tab === tab; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    setTitle({ yazilar: h.indexOf('#/yazi/') === 0 ? '' : 'Yazılar', kayitli: 'Kayıtlı', yayinlar: 'Yayınlar', hakkinda: 'Hakkında', bugun: '' }[tab]);
    if ((m = h.match(/^#\/yazi\/(\d+)/))) vYazi(m[1]);
    else if (h.indexOf('#/yazilar') === 0) vYazilar();
    else if (h.indexOf('#/kayitli') === 0) vKayitli();
    else if (h.indexOf('#/yayinlar') === 0) vYayinlar();
    else if (h.indexOf('#/hakkinda') === 0) vHakkinda();
    else vBugun();
    if (!m) window.scrollTo(0, 0);
  }
  function setTitle(t) { document.title = t ? t + ' · Ali Eren Demir' : 'Ali Eren Demir'; }
  // Sayfa değişince ekran okuyucunun yeni içeriğin başına gelmesi için odak ana bölüme taşınır
  window.addEventListener('hashchange', function () { route(); try { view.focus({ preventScroll: true }); } catch (e) { view.focus(); } });

  /* ---------- tema ---------- */
  function setTheme(t) {
    store('theme', t);
    if (t === 'auto') document.documentElement.removeAttribute('data-theme'); else document.documentElement.setAttribute('data-theme', t);
    // Tarayıcı çubuğunun rengi seçilen görünüme uysun
    document.querySelectorAll('meta[name="theme-color"]').forEach(function (m) {
      if (!m.dataset.media) m.dataset.media = m.getAttribute('media') || '';
      if (t === 'auto') m.setAttribute('media', m.dataset.media); else m.setAttribute('media', m.dataset.media.indexOf(t) > -1 ? 'all' : 'not all');
    });
  }
  setTheme(store('theme') || 'auto');
  $('#themeBtn').onclick = function () { var c = store('theme') || 'auto'; setTheme(c === 'dark' ? 'light' : 'dark'); };
  fontSize(0);
  $('#shareBtn').onclick = shareApp;

  /* ---------- yükleme düğmesi ---------- */
  // Uygulama yüklendiyse ya da ana ekrandan açıldıysa şerit bir daha gösterilmez.
  var deferred;
  function standalone() { return (window.matchMedia && (matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: minimal-ui)').matches || matchMedia('(display-mode: fullscreen)').matches)) || navigator.standalone === true; }
  function installed() { return store('installed') || store('installHidden') || standalone() || (store('installShown') || 0) >= 3; }
  function hideInstall(forever) { $('#install').hidden = true; if (forever) store('installed', true); }
  if (standalone()) store('installed', true);
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault(); deferred = e;
    var later = store('installLater');
    if (!installed() && !(later && Date.now() - later < 14 * 864e5)) { $('#install').hidden = false; store('installShown', (store('installShown') || 0) + 1); }
  });
  window.addEventListener('appinstalled', function () { deferred = null; hideInstall(true); });
  if (navigator.getInstalledRelatedApps) navigator.getInstalledRelatedApps().then(function (r) { if (r && r.length) hideInstall(true); }).catch(function () {});
  $('#installBtn').onclick = function () {
    hideInstall(true);
    if (!deferred) return;
    deferred.prompt();
    deferred = null;
  };
  $('#installClose').onclick = function () { hideInstall(true); };

  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(function () {});

  route();
  loadPosts().then(function () { var h = location.hash; if (!/^#\/yazi\//.test(h)) route(); });
})();
