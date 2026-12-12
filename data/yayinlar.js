// Akademik yayınlar, kitaplar ve profiller.
// Kitaplar, tezler ve profiller elle tutulur. Makale listesi data/akademik.js dosyasından (OpenAlex ve DergiPark)
// kendiliğinden gelir. Buradaki makaleler o dosya yüklenemezse gösterilir ve "anahtar" alanı blogdaki ilgili yazıları bulmaya yarar.
window.YAYINLAR = {
  profiller: [
    { ad: 'Google Akademik', url: 'https://scholar.google.com.tr/citations?hl=tr&user=OeXOZ2cAAAAJ' },
    { ad: 'DergiPark', url: 'https://dergipark.org.tr/tr/pub/@alierendemir' },
    { ad: 'ResearchGate', url: 'https://www.researchgate.net/profile/Ali-Demir-11/research' },
    { ad: 'SciProfiles', url: 'https://sciprofiles.com/profile/alierendemir' },
    { ad: 'Kitapyurdu', url: 'https://www.kitapyurdu.com/yazar/ali-eren-demir/266709.html' },
    { ad: 'ORCID', url: 'https://orcid.org/0000-0003-3812-3519' }
  ],
  kitaplar: [
    { ad: 'Mutemet', yazar: 'Ali Eren Demir, Abidin Çevik', yayinevi: 'Nika Yayınevi', yil: 2026,
      acik: '1951-1973 yılları arasında Elazığ Ruh ve Sinir Hastalıkları Hastanesi başhekimliğini yürüten Dr. Mutemit Yazıcı’nın yaşam öyküsü.',
      url: 'https://www.kitapyurdu.com/kitap/mutemet/757157.html' },
    { ad: 'Seyyid Seyfeddin (Piri Sevdin) Ocağı', yazar: 'Aziz Altı, Arif Kala, Ali Eren Demir', yayinevi: 'Çizgi Kitabevi', yil: 2024,
      url: 'https://www.kitapyurdu.com/yazar/ali-eren-demir/266709.html' },
    { ad: 'Babamın İzinde: Bir Anlatı Çalışması', yazar: 'Ali Eren Demir', yayinevi: 'Çizgi Kitabevi',
      url: 'https://www.kitapyurdu.com/yazar/ali-eren-demir/266709.html' }
  ],
  makaleler: [
    { ad: 'Terapi Endüstrisi: Duygusal Acının Piyasalaşması', yazar: 'Ali Eren Demir', dergi: 'Sosyoloji Dergisi', yil: 2026, cilt: 'Sayı 51', sayfa: '57-85',
      url: 'https://dergipark.org.tr/tr/pub/sosder/article/1873246', doi: '10.59572/sosder.1873246', anahtar: ['terapötik','terapi','piyasa','ticarileş','endüstri'] },
    { ad: 'Psikoterapi Sosyolojisi Bağlamında Türkiye’de Terapötik Tabakalaşma', yazar: 'Ali Eren Demir', dergi: 'Süleyman Demirel Üniversitesi İnsan ve Toplum Bilimleri Dergisi', yil: 2026, cilt: 'Sayı 65', sayfa: '215-234',
      url: 'https://dergipark.org.tr/tr/pub/suitder/article/1865958', doi: '10.35237/suitder.1865958', anahtar: ['terapötik','terapi','tabakalaş','eşitsiz'] },
    { ad: 'Ruh Sağlığı Sosyolojisinin Kuramsal Gelişimi', yazar: 'Ali Eren Demir', dergi: 'Dokuz Eylül Üniversitesi Sosyal Bilimler Enstitüsü Dergisi', yil: 2026, cilt: '28(1)', sayfa: '199-225',
      url: 'https://dergipark.org.tr/tr/pub/deusosbil/article/1668985', doi: '10.16953/deusosbil.1668985', anahtar: ['ruh sağlığı','sosyolojikleştir','depresyon'] },
    { ad: 'Franco Basaglia ve Ruh Sağlığı Sosyolojisi', yazar: 'Ali Eren Demir', dergi: 'Balıkesir Üniversitesi Sosyal Bilimler Enstitüsü Dergisi', yil: 2026, cilt: '29(55)', sayfa: '237-252',
      url: 'https://dergipark.org.tr/tr/pub/baunsobed/article/1757802', doi: '10.31795/baunsobed.1757802', anahtar: ['pinel','psikiyatri','damga','ruh sağlığı'] },
    { ad: 'Elazığ Ruh ve Sinir Hastalıkları Hastanesi’nin Sosyo-Kültürel Tarihi', yazar: 'Ali Eren Demir, Abidin Çevik', dergi: 'Sosyoloji Araştırmaları Dergisi', yil: 2025, cilt: '28(1)', sayfa: '120-148',
      url: 'https://dergipark.org.tr/tr/pub/sosars/article/1687019', doi: '10.18490/sosars.1687019', anahtar: ['hastane','ruh sağlığı','pinel'] },
    { ad: 'Ruh Sağlığının Mekânsal Yansıması: Bakırköy Ruh ve Sinir Hastalıkları Hastanesi Örneği Üzerine Sosyolojik Bir İnceleme', yazar: 'Ali Eren Demir', dergi: 'Uludağ Üniversitesi Fen-Edebiyat Fakültesi Sosyal Bilimler Dergisi', yil: 2024, cilt: '25(47)', sayfa: '755-773',
      url: 'https://dergipark.org.tr/tr/pub/sosbilder/article/1417522', doi: '10.21550/sosbilder.1417522', anahtar: ['hastane','mekân','ruh sağlığı','bekleme salonu'] },
    { ad: 'Siber Mekânda Duygu Deneyimleri Bağlamında Meditasyon Uygulamaları', yazar: 'Ali Eren Demir, İbrahim Yücedağ', dergi: 'Anadolu Üniversitesi Sosyal Bilimler Dergisi', yil: 2024, cilt: '24(1)', sayfa: '177-200',
      url: 'https://dergipark.org.tr/tr/pub/ausbd/article/1253208', doi: '10.18037/ausbd.1253208', anahtar: ['duygu','sosyal medya','kişisel gelişim','dijital'] },
    { ad: 'Performans Toplumunda Mutluluk Endüstrisi ve Spiritüellik', yazar: 'İbrahim Yücedağ, Ali Eren Demir', dergi: 'Şırnak Üniversitesi İlahiyat Fakültesi Dergisi', yil: 2024, cilt: 'Sayı 34', sayfa: '6-26',
      url: 'https://dergipark.org.tr/tr/pub/sirnakifd/article/1413220', doi: '10.35415/sirnakifd.1413220', anahtar: ['mutluluk','kişisel gelişim','performatif','sekülerleşme'] },
    { ad: 'Hekim-Hemşire İlişkisinin Bourdieucu İncelemesi', yazar: 'Ali Eren Demir, İbrahim Yücedağ', dergi: 'HAFIZA', yil: 2022, cilt: '4(3)', sayfa: '150-163',
      url: 'https://dergipark.org.tr/tr/pub/hafizadergisi/article/1206755', doi: '10.56671/hafizadergisi.1206755', anahtar: ['hemşire','hekim','doktor','hastane'] },
    { ad: 'Gündelik Hayat Sosyolojisi Bağlamında Müzik Dinleme Pratikleri ve Spotify Uygulaması', yazar: 'Ali Eren Demir', dergi: 'Haliç Üniversitesi Sosyal Bilimler Dergisi', yil: 2022, cilt: '5(1)', sayfa: '163-188',
      url: 'https://dergipark.org.tr/tr/pub/husbd/article/1058026', doi: '10.5281/zenodo.6831018', anahtar: ['müzik','türkü','gündelik'] }
  ],
  tezler: [
    { ad: 'Terapi Sosyolojisi: Toplumsal Etkileşimler ve Sosyal Dinamikler', tur: 'Doktora tezi', yer: 'Mardin Artuklu Üniversitesi', yil: 2025, danisman: 'İbrahim Yücedağ',
      url: 'https://www.researchgate.net/publication/398738549_Terapi_Sosyolojisi_Toplumsal_Etkilesimler_ve_Sosyal_Dinamikler' },
    { ad: 'Mekân ve Ruh Sağlığı Sosyolojisi Bağlamında Ruh Sağlığı Mekânları: Bakırköy Ruh Sağlığı ve Sinir Hastalıkları Eğitim ve Araştırma Hastanesi Örneği', tur: 'Yüksek lisans tezi', yil: 2021, danisman: 'Arif Kala',
      url: 'https://www.researchgate.net/publication/353014101_Mekan_ve_Ruh_Sagligi_Sosyolojisi_Baglaminda_Ruh_Sagligi_Mekanlari_Bakirkoy_Ruh_Sagligi_ve_Sinir_Hastaliklari_Egitim_ve_Arastirma_Hastanesi_Ornegi' }
  ],
  diger: [
    { ad: 'Biyopolitika: İktidar ve Direniş. Foucault, Agamben, Hardt-Negri (Utku Özmakas) kitap incelemesi', tur: 'Kitap incelemesi', yer: 'Mülkiye Dergisi, 45(1), 285-292', yil: 2021,
      url: 'https://dergipark.org.tr/tr/pub/@alierendemir' },
    { ad: 'Osmanlı’dan Cumhuriyet’e Modernleşme', tur: 'Kitap bölümü', yer: 'Nobel Akademik Yayıncılık',
      url: 'https://www.nobelyayin.com/yazar-ali-eren-demir-21501/' }
  ]
};
