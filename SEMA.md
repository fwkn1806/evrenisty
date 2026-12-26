# Veri şeması (sürüm 1)

Bir dünyanın bütün verisi tek bir JSON nesnesidir. İki taraf da bu yapıya uyar. Değişiklik gerekiyorsa Claude'a önerilir, şemayı o günceller.

## Genel kurallar

- Her `kimlik` benzersiz bir metindir (`crypto.randomUUID()`), sonradan değişmez.
- Kayıtlar birbirine isimle değil **kimlikle** bağlanır. İsim değişince bağ kopmaz.
- Tarihler ISO 8601 biçiminde ve UTC'dir: `2026-12-26T15:00:00.000Z`.
- Boş alan silinmez: metin için `""`, liste için `[]`, güç bilgisi için `null` yazılır.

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
  "kartlar": [],
  "baglar": [],
  "gucSistemleri": []
}
```

- `tur`: `fantastik`, `modern`, `murim` ya da `bos`
- `ad`: 1-60 karakter
- `aciklama`: en fazla 500 karakter

## Kart

```json
{
  "kimlik": "…",
  "tur": "karakter",
  "ad": "Ahmet",
  "takmaAdlar": ["Demirci"],
  "metin": "",
  "eslesmeler": { "demirci": "kart-kimliği" },
  "guc": null
}
```

- `tur`: `karakter`, `mekan`, `grup`, `esya` ya da `teknik`
- `takmaAdlar`: Kartın linke dönüşecek diğer adları
- `eslesmeler`: Bu kartın metninde geçen bir ad birden çok karta uyuyorsa kullanıcının seçimi. Anahtar, `toLocaleLowerCase("tr")` ile küçültülmüş addır.

### Kartın güç bilgisi

```json
{
  "sistem": "güç-sistemi-kimliği",
  "asama": "aşama-kimliği",
  "statlar": { "stat-kimliği": 12 },
  "enerjiler": { "enerji-kimliği": 40 }
}
```

`asama` boş bırakılabilir (`null`).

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

Üç liste de boş olabilir. Aşamaların sırası listedeki sıradır.

## Otomatik link kuralları

- Büyük-küçük harf farkı Türkçeye göre yok sayılır (`I`/`ı`, `İ`/`i`).
- Yalnızca tam kelime eşleşir. Kesme işaretli ek kabul edilir: `Ahmet'in`, `Ahmet’e`.
- Ayrılmadan yazılan ekler (`tarikatın`) eşleşmez; kullanıcı takma ad ekler.
- İki ad çakışırsa uzun olan kazanır.
- Kart kendi metninde kendine link vermez.

## Silme kuralları

- Kart silinince ona giden ve ondan çıkan `baglar` ile diğer kartların ona işaret eden `eslesmeler` kayıtları da silinir.
- Güç sistemi silinince onu kullanan kartların `guc` alanı `null` olur.
- Aşama, stat ya da enerji silinince kartlardaki karşılığı da silinir (`asama` için `null`).

## Dosya biçimi

```json
{ "bicim": "evrenisty", "surum": 1, "tarih": "…", "dunya": { } }
```

- Dosya tamamen doğrulanmadan hiçbir şey kaydedilmez.
- `surum` sitenin bildiğinden büyükse dosya reddedilir ve nedeni söylenir.
- Yüklenen dünya yeni bir `kimlik` alır, böylece var olan bir dünyanın üstüne yazılmaz.
- Bilinmeyen alanlar atılır.
