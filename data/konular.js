// Yazıları sosyolojik başlıklara göre gruplayan konu dizini.
// Bir yazı başlığında ya da özetinde bu sözcüklerden biri geçiyorsa o konuya girer.
window.KONULAR = [
  { id: 'ruh', ad: 'Ruh sağlığı', k: ['ruh sağlığı', 'depresyon', 'psikiyatri', 'terapi', 'terapötik', 'travma', 'anksiyete', 'damga', 'pinel', 'akıl hastane'] },
  { id: 'saglik', ad: 'Sağlık ve beden', k: ['sağlık', 'hastane', 'hekim', 'doktor', 'hemşire', 'tıp', 'doğum', 'sezaryen', 'beden', 'sünnet', 'hasta'] },
  { id: 'duygu', ad: 'Duygu ve mutluluk', k: ['duygu', 'mutluluk', 'neşe', 'melankoli', 'kişisel gelişim', 'performatif', 'duyarlılık'] },
  { id: 'olum', ad: 'Ölüm ve kayıp', k: ['ölüm', 'terminal', 'kayıp', 'yas', 'ölüme'] },
  { id: 'hafiza', ad: 'Hafıza ve Alevilik', k: ['alevi', 'hafıza', 'türkü', 'ozan', 'aşık', 'ocak', 'pertek', 'çocukluk', 'anı', 'öşürcü', 'babamın izinde'] },
  { id: 'akademi', ad: 'Akademi ve eğitim', k: ['akademi', 'ders', 'yayın', 'tez', 'öğretmen', 'üniversite', 'sosyoloji günleri', 'kanıt'] },
  { id: 'gundelik', ad: 'Gündelik hayat ve kent', k: ['gündelik', 'kent', 'şehir', 'bekle', 'sosyal medya', 'market', 'durak', 'meydan', 'asansör', 'afet'] },
  { id: 'kultur', ad: 'Edebiyat, sinema ve müzik', k: ['roman', 'film', 'yaşar kemal', 'gospodinov', 'şükrü erbaş', 'sadowsky', 'kemal sunal', 'müzik', 'okuma'] },
  { id: 'modern', ad: 'Modernlik ve ideoloji', k: ['modern', 'ideoloj', 'sekülerleşme', 'siyasal', 'dehümanizasyon', 'endüstri', 'piyasa', 'ticarileş', 'kapitalizm'] }
];
