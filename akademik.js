/* Akademik yayın verisini düzenleyen ortak işlevler.
   Hem uygulama (tarayıcı) hem araclar/guncelle.mjs (Node) bu dosyayı kullanır.
   OpenAlex ve DergiPark kayıtlarını tek bir biçime getirir, aynı yayını iki kez saymaz. */
(function (kok) {
  'use strict';
  var ORCID = '0000-0003-3812-3519';
  var OA_ALANLAR = 'id,doi,title,publication_year,cited_by_count,type,primary_location,biblio,authorships';
  var OA_URL = 'https://api.openalex.org/works?filter=author.orcid:' + ORCID + '&per-page=100&sort=publication_year:desc&select=' + OA_ALANLAR;
  var KUCUK = ['ve', 'ile', 'bir', 'için', 'üzerine', 'de', 'da', 'ki', 'mi', 'gibi', 'olarak', 'veya', 'ya'];

  function kucukHarf(s) { return String(s || '').toLocaleLowerCase('tr'); }
  function anahtar(s) { return kucukHarf(s).replace(/[^a-zçğıöşüâîû0-9]+/g, ''); }
  function doiTemiz(d) { d = String(d || '').replace(/^https?:\/\/(dx\.)?doi\.org\//i, '').trim().toLowerCase(); return /^10\./.test(d) ? d : ''; }
  function adDuzelt(a) { return String(a || '').split(' ').map(function (w) { return w.length > 1 && w === w.toLocaleUpperCase('tr') && /[A-ZÇĞİÖŞÜ]/.test(w) ? w.charAt(0) + w.slice(1).toLocaleLowerCase('tr') : w; }).join(' '); }
  // Kaynaklarda türü yanlış görünen yayınlar (başlığın ilk harfleri ile tanınır).
  var DUZELTME = [['biyopolitikaiktidarvedireniş', { tur: 'inceleme' }]];
  function duzelt(e) { DUZELTME.forEach(function (d) { if (anahtar(e.baslik).indexOf(d[0]) === 0) Object.assign(e, d[1]); }); return e; }

  // TAMAMI BÜYÜK HARFLE yazılmış başlıkları okunur hâle getirir.
  function baslikDuzelt(t) {
    t = String(t || '').replace(/\s+/g, ' ').trim();
    if (!t || t !== t.toLocaleUpperCase('tr')) return t;
    return t.toLocaleLowerCase('tr').split(' ').map(function (w, i) {
      if (i > 0 && KUCUK.indexOf(w.replace(/[^a-zçğıöşü]/g, '')) > -1) return w;
      var j = w.search(/[a-zçğıöşüâîû]/);
      return j < 0 ? w : w.slice(0, j) + w.charAt(j).toLocaleUpperCase('tr') + w.slice(j + 1);
    }).join(' ').replace(/([:.?!] )([a-zçğıöşü])/g, function (m, a, b) { return a + b.toLocaleUpperCase('tr'); });
  }
  function dergiDuzelt(d) {
    d = String(d || '').trim(); var p = d.split('/');
    if (p.length === 2 && anahtar(p[0]) === anahtar(p[1])) d = p[0];
    return d.charAt(0).toLocaleUpperCase('tr') + d.slice(1);
  }
  function turBul(tip, baslik) {
    if (tip === 'book-review' || /kitap incelemesi/.test(kucukHarf(baslik))) return 'inceleme';
    if (tip === 'article') return 'makale';
    if (tip === 'book-chapter') return 'bolum';
    if (tip === 'preprint') return 'onbaski';
    if (tip === 'dissertation') return 'tez';
    return '';
  }

  // Bir OpenAlex kaydını uygulamanın biçimine çevirir. DOI'si olmayan kayıtlar alınmaz:
  // OpenAlex bu yazara başka kişilerin birkaç kurumsal depo kaydını da bağlamış durumda.
  function openalexten(w) {
    var doi = doiTemiz(w.doi); if (!doi) return null;
    var baslik = baslikDuzelt(w.title), tur = turBul(w.type, baslik); if (!tur) return null;
    if (kucukHarf(baslik).indexOf('kitap incelemesi:') === 0) baslik = baslik.slice(17).trim();
    var src = (w.primary_location && w.primary_location.source) || {}, b = w.biblio || {};
    var sayfa = b.first_page ? b.first_page + (b.last_page && b.last_page !== b.first_page ? '-' + b.last_page : '') : '';
    return {
      doi: doi, baslik: baslik, yil: w.publication_year, tur: tur,
      dergi: src.display_name ? dergiDuzelt(src.display_name) : '',
      cilt: (function (v, i) { v = String(v || '').replace(/\D+/g, ' ').trim().split(' ')[0]; i = String(i || '').replace(/.*issue\s*/i, '').replace(/\D+/g, ' ').trim().split(' ')[0]; return v ? v + (i ? '(' + i + ')' : '') : (i ? 'Sayı ' + i : ''); })(b.volume, b.issue),
      sayfa: sayfa,
      yazarlar: (w.authorships || []).map(function (a) { return adDuzelt(a.author && a.author.display_name); }).filter(Boolean),
      atif: w.cited_by_count || 0,
      url: 'https://doi.org/' + doi,
      oa: String(w.id || '').replace('https://openalex.org/', '')
    };
  }

  // Başlıklar küçük farklarla yazılmış olabilir (ör. "Frantzen, Mikkel Krause" / "Mikkel Krause Frantze").
  function benzer(a, b) {
    var k = function (t) { return kucukHarf(t).split(/[^a-zçğıöşüâîû0-9]+/).filter(function (w) { return w.length > 3; }); };
    var x = k(a), y = k(b); if (x.length < 3 || y.length < 3) return false;
    var ortak = x.filter(function (w) { return y.indexOf(w) > -1; }).length;
    return ortak / Math.max(x.length, y.length) >= 0.7;
  }
  // İki listeyi birleştirir. Aynı yayın DOI'den ya da başlıktan tanınır. Atıf sayısının büyüğü kalır.
  function birlestir(liste, yeniler) {
    var out = liste.map(function (e) { return Object.assign({}, e); });
    (yeniler || []).forEach(function (y) {
      if (!y) return;
      y = Object.assign({}, y, { yazarlar: (y.yazarlar || []).map(adDuzelt) });
      var e = out.filter(function (x) { return (y.doi && x.doi === y.doi) || anahtar(x.baslik) === anahtar(y.baslik); })[0] ||
        out.filter(function (x) { return x.yil === y.yil && benzer(x.baslik, y.baslik); })[0];
      if (!e) { out.push(y); return; }
      e.atif = Math.max(e.atif || 0, y.atif || 0);
      if (y.tur === 'inceleme') e.tur = 'inceleme';
      ['dergi', 'cilt', 'sayfa', 'yil', 'oa', 'doi'].forEach(function (k) { if (!e[k] && y[k]) e[k] = y[k]; });
      if (!e.yazarlar || !e.yazarlar.length) e.yazarlar = y.yazarlar;
    });
    out.forEach(duzelt);
    return out.sort(function (a, b) { return (b.yil || 0) - (a.yil || 0); });
  }

  var api = { ORCID: ORCID, OA_URL: OA_URL, anahtar: anahtar, doiTemiz: doiTemiz, baslikDuzelt: baslikDuzelt, openalexten: openalexten, birlestir: birlestir };
  if (typeof module === 'object' && module.exports) module.exports = api; else kok.AKADEMIK_ORTAK = api;
})(typeof window !== 'undefined' ? window : this);
