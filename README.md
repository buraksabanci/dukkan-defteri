# Dükkan Defteri

Küçük bir torna/freze atölyesi için tek elle kullanılabilen cep muhasebesi: stok, veresiye, kasa ve cari bakiyeler.

![Expo](https://img.shields.io/badge/Expo-58-000020?logo=expo&logoColor=white)
![React Native](https://img.shields.io/badge/React_Native-0.88-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![decimal.js](https://img.shields.io/badge/decimal.js-money_math-0B7A6B)
![License](https://img.shields.io/badge/license-MIT-green)

**Canlı demo:** [buraksabanci.pages.dev/demo/muhasebe/](https://buraksabanci.pages.dev/demo/muhasebe/) (tarayıcı sürümü, örnek verilerle)

| Özet | Cariler | Defter |
|---|---|---|
| ![Özet](docs/screenshots/ozet.png) | ![Cariler](docs/screenshots/cariler.png) | ![Defter](docs/screenshots/defter.png) |

> Ekran görüntüleri uydurma örnek verilerle alınmıştır.

## Özellikler

- **Kayıt türleri:** alacak, tahsilat, borç, borç ödeme, diğer gider; hepsi hızlı "Kayıt ekle" sayfasından.
- **Cari bakiyeler:** cariler kayıtlardaki isimlerden türetilir (Türkçe büyük/küçük harf uyumlu eşleşme); "Bana borçlu / Ben borçluyum / Hesap kapalı".
- **Kasa ve net durum:** açılış kasası + nakit hareketleri; aylık özet ve kategoriye göre dağılım.
- **Sabit fiyatlı ürünler:** iş seç, adet seç, cari seç ile restoran POS'u gibi hızlı giriş.
- **Personel giderleri:** çalışan bazlı gider takibi ve aylık rapor.
- **Excel içe/dışa aktarma** (SheetJS) ve boş şablon; hatalı satırlar atlanıp raporlanır.
- **Yedekleme:** uygulama içi yedekler (JSON), her geri yüklemeden önce otomatik yedek.
- **Hassas para hesabı:** tüm tutarlar `decimal.js` ile; virgül/nokta girişi, `1.250,5 ₺` biçiminde tr-TR gösterim.
- Açık/koyu tema, Android APK ve web.

## Teknoloji

Expo (SDK 58) · React Native 0.88 · expo-router · TypeScript (strict) · AsyncStorage · decimal.js · SheetJS (xlsx) · react-native-web

## Çalıştırma

```bash
npm install
npm run web       # tarayıcıda
npm start         # Expo Go / geliştirme sunucusu
```

Android projesi bu depoda yoktur (üretilen dosyalardır). Yerel Android derlemesi için:

```bash
npx expo prebuild --platform android
npm run android
```

## Proje yapısı

```
app/            expo-router ekranları (sekmeler, cari detayı, personel, ayarlar)
src/domain/     tipler, para (decimal.js), tarih ve hesaplama mantığı
src/data/       depo (AsyncStorage), store, Excel ve dosya işlemleri
src/components/ kayıt ekleme sayfası, ürünler, ortak arayüz parçaları
docs/SPEC.md    ürün spesifikasyonu
```

---

## English

**Dükkan Defteri** ("Shop Ledger") is a one-handed pocket ledger for a small machining workshop, built with Expo / React Native and strict TypeScript. It tracks credit sales and purchases (*veresiye*), payments, cash position and per-customer balances, with Excel import/export, JSON backups and exact money math via decimal.js. The Android project is generated: run `npm install`, then `npm run web`, or `npx expo prebuild` for native builds. A seeded browser demo is linked above.

## Yazar / Author

**Hasan Burak Sabancı** — Yazılım Geliştirici · ERP & SQL, İzmir

- Portfolyo: [buraksabanci.pages.dev](https://buraksabanci.pages.dev)
- LinkedIn: [burak-sabanci](https://www.linkedin.com/in/burak-sabanci-986667213/)
- E-posta: buraksa.2000@gmail.com

## Lisans / License

[MIT](LICENSE) © 2026 Hasan Burak Sabancı
