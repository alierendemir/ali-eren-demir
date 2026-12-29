# Ali Eren Demir

Ali Eren Demir'in [aedemir.wordpress.com](https://aedemir.wordpress.com) sitesindeki yazıları, şiirleri, öyküleri ve ders notlarını telefonda okumak için sade bir web uygulaması.

- Günün yazısı, günün şiiri ve Türkü Defteri’nden gelen günün türküsü
- Tüm yazılar, türe göre süzme ve arama
- Kayıtlı yazılar, yazı boyutu, açık ve koyu görünüm
- Çevrimdışı okuma (açılan yazılar önbellekte kalır)
- Yeni yazı bildirimi
- Yayınlar: kitaplar, makaleler, kitap incelemeleri, tezler, atıf sayıları ve akademik profiller
- Yazılarda geçen sosyoloji kavramları ve kuramcı adları Sosyoloji Cebimde’deki sayfalarına bağlanır
- Uygulamayı ve yazıları paylaşma
- Kaldığınız yerden devam etme ve okuma ilerleme çubuğu
- Sesli okuma (cihazın Türkçe sesiyle)
- Günün dizesi kartı: şiirden bir dizeyi görsel olarak paylaşma
- Konu dizini (`data/konular.js`) ve ilgili yazılar
- Bu tarihte: geçmiş yıllarda aynı gün yayımlanan yazılar
- Yayınlar sayfasında her makalenin altında blogdaki ilgili yazılar

Yazılar sitenin herkese açık WordPress API'sinden okunur. Uygulama hiçbir kişisel veri toplamaz. Kaç kişinin kullandığı GoatCounter ile çerezsiz ve anonim olarak sayılır (`aed-sayac.js`).

## Veri kaynakları

| Dosya | Kaynak | Nasıl güncellenir |
| --- | --- | --- |
| `data/akademik.js` | [OpenAlex](https://openalex.org) (ORCID 0000-0003-3812-3519) ve DergiPark profili | Her yayında ve haftada bir kez `araclar/guncelle.mjs` ile. Uygulama atıf sayılarını ve yeni yayınları OpenAlex'ten günde en çok bir kez kendisi de yeniler |
| `data/turkuler.js` | [Türkü Defteri](https://alierendemir.github.io/turku/) (`alierendemir/turku`, `app/data/turkuler.js`) | Her yayında ve haftada bir kez |
| `data/sozluk.js` | [Sosyoloji Cebimde](https://alierendemir.github.io/sosyoloji/) (`alierendemir/sosyoloji`, `app/data/kavramlar.js` ve `kuramcilar.js`) | Her yayında ve haftada bir kez |
| `data/yayinlar.js` | Elle tutulur: kitaplar, tezler, profiller ve makalelerin blogdaki ilgili yazıları bulan anahtar sözcükleri | Elle |
| `data/konular.js` | Elle tutulur: blog yazılarının konu dizini | Elle |

Otomatik dosyaları elle düzenlemeyin. Yerelde yenilemek için iki depo yanına indirildikten sonra:

```
node araclar/guncelle.mjs --turku ../turku --sosyoloji ../sosyoloji
```

Bir kaynağa ulaşılamazsa o kaynağın eski dosyası kalır ve yayın sürer. OpenAlex bu ORCID'e başka kişilere ait birkaç kurumsal depo kaydı da bağladığı için DOI'si olmayan kayıtlar listeye alınmaz. Türü kaynakta yanlış görünen yayınlar `akademik.js` içindeki `DUZELTME` listesinden düzeltilir. Yazılarda bağlantıya dönüşmemesi gereken gündelik sözcükler (`alan`, `yabancı`, `Mardin` gibi) `araclar/guncelle.mjs` içindeki `ATLA` listesindedir.

Uygulama OpenAlex'e yalnızca yazarın ORCID numarasıyla istek gönderir. Bu istekte okura ait bir bilgi yer almaz.

Uygulama: https://alierendemir.github.io/ali-eren-demir/
