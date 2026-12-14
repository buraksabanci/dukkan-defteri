# Dükkan Defteri — spec (v2)

A pocket ledger for a small machining workshop (torna, freze, disk). Phone, one hand, few taps, plain Turkish. NOT formal accounting.

## Data (src/domain/types.ts) — replaces the old model
```ts
type KayitType = 'alacak' | 'tahsilat' | 'borc' | 'odeme' | 'gider';
interface Kayit { id: string; type: KayitType; amount: string /*decimal*/; date: string /*YYYY-MM-DD*/;
  note: string; category: string; party: string /*cari name, '' for gider*/; person: string /*'' unless personnel gider*/; createdAt: string }
interface AppData { version: 2; kayitlar: Kayit[]; personeller: string[]; acilisKasa: string /*decimal*/ }
```
- Cari is NOT a stored entity: it is derived from `party` names. Matching is case-insensitive with Turkish locale (`toLocaleLowerCase('tr')`); a new record reuses the existing spelling (prototype `canon`).
- Use a new AsyncStorage key; ignore old data (app has no real users yet). Keep persistence behind src/data/repository.ts.
- All money via decimal.js (src/domain/money.ts). Input accepts comma or dot decimals ("1250,50"). Display tr-TR: `1.250,5 ₺`.

## Record types (same as prototype `T`)
| type | label | hint | cari balance | kasa |
|---|---|---|---|---|
| alacak | Alacak | Yaptığım iş için cariye alacak yaz. | + | – |
| tahsilat | Tahsilat | Cariden alacağımı aldım. | − | + |
| borc | Borç | Cariye yaptırdığım iş için borçlandım. | − | – |
| odeme | Borç ödeme | Cariye olan borcumu ödedim. | + | − |
| gider | Diğer gider | Kira, fatura, yemek, personel gideri... | – | − |

Balance > 0 → "Bana borçlu"; < 0 → "Ben borçluyum"; 0 → "Hesap kapalı".
Kasa = acilisKasa + Σ cash effects. Net durum = kasa + toplam alacak − toplam borç.

Categories: defaults per bucket + every category previously used in that bucket.
- is (alacak, borc): İşçilik, Disk, Malzeme, Torna, Freze
- gen (gider, no person): Kira, Fatura, Yemek, Malzeme, Diğer
- per (gider with person): Maaş, Yemek, Yol, Avans, Prim
tahsilat/odeme have no category. Gider with empty category → "Diğer".

## Navigation — bottom tabs (one-hand), styled like the prototype
1. **Özet** — month switcher (‹ Kasım 2026 ›, default current month). Big dark card "Net durum (kasa + alacak − borç)". 2-col stat grid: Toplam alacağım (pos), Toplam borcum (neg), Bu ay yapılan iş, Bu ay tahsilat (pos), Bu ay gider (neg), Kasa. Then "Yapılan işler, kategoriye göre" and "Giderler, kategoriye göre" bar lists (personnel gider key: "Personel · <kategori>"). Totals/kasa are all-time; monthly ones follow the switcher.
2. **Cariler** — list sorted by |balance| desc, name + status + amount colored. Empty state text from prototype. Tap → detail screen: big card with status + |balance|, quick chips (+ Alacak, Tahsilat al / Borç öde depending on sign, + Borç) that open the add sheet prefilled with that cari & type, then "Hareketler" list.
3. **Personel** — merges prototype "Personeller" + "Personel raporu": add employee (name input + Ekle, no duplicates case-insensitive), month switcher, big card "Toplam personel gideri", per-person rows with category breakdown + total; tap → person detail (records that month). Remove employee with two-tap confirm ("Çıkar" → "Emin misin?"); hint: "Çıkardığın çalışanın eski giderleri raporda kalır."
4. **Defter** — type filter chips (Hepsi + 5 types), all records newest first. Section "Ayarlar": Açılış kasası (decimal input, saved) and a link "Yedekler ve ürünler → Ayarlar".

## Ayarlar (app/ayarlar/index.tsx; ⚙ button top-right of Özet; no FAB)
- **Yedekler**: "Yedek al" (optional name) stores a snapshot in AsyncStorage key `muhasebe:backups:v1` (max 30, newest first; repository.ts listBackups/saveBackup/deleteBackup). Row: name or "<GG.AA.YYYY> tarihli yedek", date+time, record count; actions Yükle (two-tap), Paylaş (JSON file), Sil (two-tap). "Dosyadan yükle (JSON)" via document picker. Every replace (backup load, JSON, Excel) first saves "Geri yükleme öncesi otomatik yedek". Main data key/format unchanged.
- **Excel** (src/data/excel.ts, SheetJS): "Excel'e aktar", "Excel'den yükle" (summary + confirm; bad rows skipped, first errors shown as "Satır N: …"; fresh ids), "Boş Excel şablonu" (headers only + "Açıklama" sheet with column help and examples, ignored on import). Sheets: `Kayitlar` (Tarih YYYY-AA-GG/Excel date, Tür Alacak|Tahsilat|Borç|Borç ödeme|Diğer gider, Tutar number or "1.250,50", Cari, Kategori, Personel, Not, Ürün, Adet), `Urunler` (Ad, Fiyat, Varsayılan tür, Aktif Evet|Hayır), `Personel` (Ad), `Ayarlar` (Açılış kasa).
- **Sabit Fiyatlı Ürünler**: product list + add/edit form (src/components/UrunlerSection.tsx). `/ayarlar/urunler` redirects to `/ayarlar`.

QuickSheet step 1 "Diğer kayıtlar": same type chips as Defter (Alacak, Tahsilat, Borç, Borç ödeme, Diğer gider), each opens the detailed sheet with that type.

## Record row (everywhere)
"<Tür> · <cari/personel> · <kategori>" / "<16 Kas 2026> · <not>", amount colored (alacak/tahsilat pos, others neg). Tap row → edit sheet. Delete: two-tap ("Sil" → "Emin misin?").

## Add / edit sheet (bottom sheet modal) — FAB "+ Kayıt ekle" bottom-right on every tab
Type chips + hint · Tutar (₺, decimal keypad) · for non-gider: Cari adı with autocomplete (prefix matches first, then contains, max 6, shows balance) and a hint line "<X> bana 1.250 ₺ borçlu." / "<X> cariesine … borcum var." · for gider: "Gider kimin için?" chips Genel (dükkan) / Personel; Personel → checkbox list of employees + "Hepsini seç" + "3 kişi × 500 ₺ = 1.500 ₺"; one record per selected person · Kategori input + chips (hidden for tahsilat/odeme) · Tarih (prefilled today; chips Bugün / Dün plus a YYYY-MM-DD field, no extra date-picker lib) · Not · red error line · Kaydet / Vazgeç.
Errors: "Tutarı gir.", "Cari adını yaz.", "En az bir personel seç.", invalid date.
Edit mode: same sheet prefilled, single person for personnel gider, title "Kaydı düzenle", plus Sil (two-tap).

## Look
Prototype tokens, light + dark via `useColorScheme`:
light bg #EEF3F2 card #fff ink #14262B mute #5E7378 line #D5E0DE pos #0B7A6B neg #B42318 acc #14262B accfg #fff
dark  bg #0E1A1D card #162428 ink #E6F0EE mute #8FA7AB line #263A3F pos #4FD1B8 neg #FF8A7D acc #E6F0EE accfg #0E1A1D
Figtree font (400/600/800) via @expo-google-fonts/figtree. Radii 12–16, 1px line borders, big card on acc, FAB pos color pill, touch targets ≥ 44px. Max content width 560 (web).
