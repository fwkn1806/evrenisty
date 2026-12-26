# Veri şeması (sürüm 1)

Bir dünyanın bütün verisi tek bir JSON nesnesidir. Yapı değişirse önce bu dosya güncellenir.

## Genel kurallar

- Her `kimlik` bir metindir (`crypto.randomUUID()`), aynı dünyanın içinde bir kez geçer ve sonradan değişmez.
- Kayıtlar birbirine isimle değil **kimlikle** bağlanır. İsim değişince bağ kopmaz.
- Tarihler ISO 8601 biçiminde ve UTC'dir: `2026-12-26T15:00:00.000Z`.
- `guncelleme`'yi yalnızca `js/depo.js` yazar ve her kayıtta ileri alır.
- Boş alan silinmez: metin için `""`, liste için `[]`, seçilmemiş değer için `null` yazılır.

## Dünya

```json
{
  "surum": 1,
  "kimlik": "…",
  "ad": "Kuzey Diyarı",
  "tur": "fantastik",
  "aciklama": "",
  "olusturma": "2026-12-26T15:00:00.000Z",
  "guncelleme": "2026-12-26T15:00:00.000Z",
  "sonYedek": null,
  "kartlar": [],
  "baglar": [],
  "gucSistemleri": []
}
```

- `tur`: `fantastik`, `modern`, `murim` ya da `bos`
- `ad`: 1-60 karakter
- `aciklama`: en fazla 500 karakter
- `sonYedek`: En son indirilen kopyanın `guncelleme` değeri, hiç indirilmediyse `null`. `guncelleme` bundan yeniyse site yedek almayı hatırlatır. `sonYedek`'i yazmak `guncelleme`'yi değiştirmez.

## Kart

```json
{
  "kimlik": "…",
  "tur": "karakter",
  "ad": "Ahmet",
  "takmaAdlar": ["Demirci"],
  "metin": "",
  "eslesmeler": { "demirci": "kart-kimliği" },
  "gucler": []
}
```

- `tur`: `karakter`, `mekan`, `grup`, `esya` ya da `teknik`
- `metin`: Düz yazı, biçimlendirme yok. Satır sonları korunur.
- `takmaAdlar`: Kartın linke dönüşecek diğer adları
- `eslesmeler`: Bu kartın metninde geçen bir ad birden çok karta uyuyorsa kullanıcının seçimi. Anahtar, `toLocaleLowerCase("tr")` ile küçültülmüş addır.

### Kartın güç bilgisi

`gucler`, kartın kullandığı her güç sistemi için bir kayıt tutar. Böylece bir karakterin mana ve qi'si ayrı aşamalarla ilerleyebilir. Aynı sistem bir kartta en fazla bir kez bulunur.

```json
{
  "sistem": "güç-sistemi-kimliği",
  "asama": "aşama-kimliği",
  "statlar": { "stat-kimliği": 12 },
  "enerjiler": { "enerji-kimliği": 40 }
}
```

- `asama` boş bırakılabilir (`null`).
- Stat değeri sonlu bir sayıdır ve `enAz ≤ değer ≤ enCok` olur.
- Enerji değeri sonlu bir sayıdır ve negatif olamaz.

## Bağ

İlişki ağında kullanıcının elle kurduğu bağ.

```json
{ "kimlik": "…", "kaynak": "kart-kimliği", "hedef": "kart-kimliği", "etiket": "ustası" }
```

Metinden çıkan otomatik linkler kaydedilmez, her seferinde metinden hesaplanır.

## Güç sistemi

```json
{
  "kimlik": "…",
  "ad": "",
  "asamalar": [{ "kimlik": "…", "ad": "", "aciklama": "" }],
  "statlar": [{ "kimlik": "…", "ad": "", "enAz": 0, "enCok": 100 }],
  "enerjiler": [{ "kimlik": "…", "ad": "", "aciklama": "" }]
}
```

Üç liste de boş olabilir. Her statta `enAz < enCok` olur. Aşamaların sırası listedeki sıradır.

## Otomatik link kuralları

- Büyük-küçük harf farkı Türkçeye göre yok sayılır (`I`/`ı`, `İ`/`i`).
- Yalnızca tam kelime eşleşir. Kesme işaretli ek kabul edilir: `Ahmet'in`, `Ahmet’e`.
- Ayrılmadan yazılan ekler (`tarikatın`) eşleşmez; kullanıcı takma ad ekler.
- İki ad çakışırsa uzun olan kazanır.
- Kart kendi metninde kendine link vermez.

## Silme kuralları

- Kart silinince ona giden ve ondan çıkan `baglar` ile diğer kartların ona işaret eden `eslesmeler` kayıtları da silinir.
- Güç sistemi silinince kartların `gucler` listesindeki kaydı da silinir.
- Aşama, stat ya da enerji silinince kartlardaki karşılığı da silinir (`asama` için `null`).

## Dosya biçimi

```json
{ "bicim": "evrenisty", "surum": 1, "tarih": "…", "dunya": { } }
```

- Dosya tamamen doğrulanmadan hiçbir şey kaydedilmez.
- Bu sürümde dosyanın ve dünyanın `surum` değeri 1 olmalıdır, değilse dosya reddedilir ve nedeni söylenir.
- Tekrarlanan bir kimlik ya da var olmayan bir kayda giden bağlantı (`baglar`, `eslesmeler`, `gucler`) varsa dosya reddedilir.
- Yalnızca dünyanın `kimlik` değeri yenilenir, içerideki kimlikler aynı kalır. Böylece var olan bir dünyanın üstüne yazılmaz.
- Yüklenen dünyanın `sonYedek` değeri kendi `guncelleme` değerine eşitlenir, çünkü dosyası zaten kullanıcıdadır.
- Bilinmeyen alanlar atılır.
