// Uygulamanın dış kaynaklardan gelen verisini yeniler. Yayından önce GitHub Actions içinde çalışır.
//   node araclar/guncelle.mjs --turku ../turku --sosyoloji ../sosyoloji
// Bir kaynağa ulaşılamazsa o kaynağın eski dosyası olduğu gibi kalır ve yayın sürer.
// Üretilen dosyalar: data/akademik.js (OpenAlex + DergiPark), data/turkuler.js (Türkü Defteri),
// data/sozluk.js (Sosyoloji Cebimde kavram ve kuramcıları).
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const KOK = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const ortak = require(path.join(KOK, 'akademik.js'));
const arg = (ad) => { const i = process.argv.indexOf('--' + ad); return i > -1 ? process.argv[i + 1] : null; };
const yaz = (dosya, bas, ad, veri) => {
  fs.writeFileSync(path.join(KOK, 'data', dosya), bas + '\nwindow.' + ad + ' = ' + JSON.stringify(veri, null, 0).replace(/\},\{/g, '},\n{') + ';\n');
  console.log('yazıldı: data/' + dosya);
};
const jsOku = (dosya, ad) => {
  const ctx = { window: {} };
  vm.runInNewContext(fs.readFileSync(dosya, 'utf8') + '\n;if (typeof ' + ad + " !== 'undefined') window." + ad + ' = ' + ad + ';', ctx);
  return ctx.window[ad];
};
const bugun = new Date().toISOString().slice(0, 10);

/* ---------- akademik yayınlar ---------- */
async function dergipark() {
  const r = await fetch('https://dergipark.org.tr/tr/pub/@alierendemir', { headers: { 'User-Agent': 'ali-eren-demir-uygulama-guncelleyici' } });
  if (!r.ok) throw new Error('DergiPark ' + r.status);
  const html = await r.text(), out = [], gorulen = new Set();
  const temiz = (s) => s.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#039;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
  for (const parca of html.split('kt-widget-17__item').slice(1)) {
    const u = parca.match(/href="(\/tr\/pub\/[^"]+\/article\/\d+)"/), t = parca.match(/kt-widget-17__title">([\s\S]*?)<\/div>/);
    if (!u || !t || gorulen.has(u[1])) continue;
    gorulen.add(u[1]);
    const yil = parca.match(/Yayın Bilgisi:\s*(\d{4})/), dergi = parca.match(/Yayın Bilgisi:[\s\S]*?<a[^>]*>([\s\S]*?)<\/a>/);
    const doi = parca.match(/DOI:\s*([^<\s]+)/), atif = parca.match(/aria-label="(\d+) ATIF"/);
    const yazarlar = [...parca.matchAll(/class="profile-publication"[^>]*>([\s\S]*?)<(?:span|\/a)/g)].map((m) => temiz(m[1])).filter((x) => x && x !== temiz(dergi ? dergi[1] : ''));
    const baslik = ortak.baslikDuzelt(temiz(t[1]));
    out.push({
      doi: doi ? ortak.doiTemiz(doi[1]) : '', baslik, yil: yil ? +yil[1] : null,
      tur: /kitap incelemesi|^[^:]+,.*(çev\.|yayın)/i.test(baslik.toLocaleLowerCase('tr')) || /insanvetoplum/.test(u[1]) ? 'inceleme' : 'makale',
      dergi: dergi ? temiz(dergi[1]) : '', yazarlar, atif: atif ? +atif[1] : 0,
      url: 'https://dergipark.org.tr' + u[1], dp: true
    });
  }
  if (!out.length) throw new Error('DergiPark sayfasında yayın bulunamadı');
  return out;
}
async function openalex() {
  const r = await fetch(ortak.OA_URL);
  if (!r.ok) throw new Error('OpenAlex ' + r.status);
  return (await r.json()).results.map(ortak.openalexten).filter(Boolean);
}
async function akademik() {
  const [oa, dp] = await Promise.allSettled([openalex(), dergipark()]);
  if (oa.status === 'rejected') console.warn('uyarı:', oa.reason.message);
  if (dp.status === 'rejected') console.warn('uyarı:', dp.reason.message);
  if (oa.status === 'rejected' && dp.status === 'rejected') return console.warn('akademik veri değişmedi');
  // DergiPark kayıtları önce girer: makale sayfası bağlantısı ve dergi adı oradan gelir.
  let liste = ortak.birlestir([], dp.value || []);
  liste = ortak.birlestir(liste, oa.value || []);
  yaz('akademik.js', '// Otomatik üretilir (araclar/guncelle.mjs). Kaynak: OpenAlex ve DergiPark. Elle düzenlemeyin.', 'AKADEMIK',
    { guncelleme: bugun, orcid: ortak.ORCID, eserler: liste });
}

/* ---------- türküler ---------- */
function turkuler(dizin) {
  const T = jsOku(path.join(dizin, 'app/data/turkuler.js'), 'TURKULER');
  if (!Array.isArray(T) || T.length < 50) throw new Error('Türkü Defteri verisi okunamadı');
  const liste = T.filter((t) => t.id && t.ad && t.tur !== 'siir').map((t) => {
    const d = (t.dinle || [])[0] || {};
    const o = { id: t.id, ad: t.ad, kim: t.sair || d.kim || 'Anonim' };
    if (t.yore) o.yore = t.yore;
    if (d.yt) o.yt = d.yt;
    return o;
  });
  yaz('turkuler.js', '// Otomatik üretilir (araclar/guncelle.mjs). Kaynak: Türkü Defteri (alierendemir/turku). Elle düzenlemeyin.', 'TURKULER', liste);
}

/* ---------- kavram ve kuramcı sözlüğü ---------- */
// Gündelik dilde başka anlamla da geçen sözcükler yazılarda bağlantıya dönüşmesin diye ayıklanır.
const ATLA = new Set(['alan', 'yabancı', 'ben', 'beni', 'i', 'me', 'anlama', 'mardin', 'sabahattin', 'haldun', 'yapılaşma', 'kayıtsız tutum', 'söylem']);
const EK = {
  rasyonellesme: ['rasyonelleşme', 'demir kafes'], biyoiktidar: ['biyoiktidar', 'biyopolitika'],
  simulasyon: ['simülasyon', 'hipergerçeklik'], dramaturji: ['dramaturji', 'benlik sunumu'],
  'acik-gizil-islev': ['gizil işlev'], 'ben-beni': [], blase: ['blasé tutum'], performatiflik: ['performatiflik', 'performatif'],
  berger: ['peter l. berger', 'berger', 'thomas luckmann', 'luckmann'], damga: ['damga', 'damgalanma', 'stigma'],
  'mekanik-organik': ['mekanik dayanışma', 'organik dayanışma'], 'altyapi-ustyapi': ['altyapı ve üstyapı', 'üstyapı'], 'cemaat-cemiyet': ['cemaat ve cemiyet']
};
function terimler(kayit, tur) {
  const t = new Set(EK[kayit.id] || []);
  if (tur === 'kavram') {
    const ana = kayit.ad.replace(/\s*\(.*?\)\s*/g, ' ').trim(), alt = (kayit.ad.match(/\((.*?)\)/) || [])[1];
    t.add(ana); if (alt) t.add(alt);
  } else if (kayit.id !== 'berger') {
    t.add(kayit.ad);
    const soyad = kayit.ad.split(' ').pop();
    if (soyad.length >= 4) t.add(soyad);
  }
  return [...t].map((x) => x.toLocaleLowerCase('tr').trim()).filter((x) => x.length >= 4 && !ATLA.has(x));
}
function sozluk(dizin) {
  const KV = jsOku(path.join(dizin, 'app/data/kavramlar.js'), 'KAVRAMLAR'), KR = jsOku(path.join(dizin, 'app/data/kuramcilar.js'), 'KURAMCILAR');
  if (!Array.isArray(KV) || !Array.isArray(KR)) throw new Error('Sosyoloji Cebimde verisi okunamadı');
  const liste = KV.map((k) => ({ tur: 'kavram', id: k.id, ad: k.ad, k: terimler(k, 'kavram') }))
    .concat(KR.map((k) => ({ tur: 'kuramci', id: k.id, ad: k.ad, k: terimler(k, 'kuramci') })))
    .filter((x) => x.k.length);
  yaz('sozluk.js', '// Otomatik üretilir (araclar/guncelle.mjs). Kaynak: Sosyoloji Cebimde (alierendemir/sosyoloji). Elle düzenlemeyin.', 'SOZLUK', liste);
}

const isler = [['akademik', () => akademik()]];
if (arg('turku')) isler.push(['türküler', () => turkuler(arg('turku'))]);
if (arg('sosyoloji')) isler.push(['sözlük', () => sozluk(arg('sosyoloji'))]);
for (const [ad, is] of isler) {
  try { await is(); } catch (e) { console.warn('uyarı: ' + ad + ' güncellenemedi, eski dosya kalıyor. ' + e.message); }
}
