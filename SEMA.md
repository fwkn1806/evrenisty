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
  "renk": "okra",
  "arazi": { "tohum": 2873019455 },
  "kapak": null,
  "olusturma": "2026-12-26T15:00:00.000Z",
  "guncelleme": "2026-12-26T15:00:00.000Z",
  "sonYedek": null,
  "kartlar": [],
  "baglar": [],
  "gucSistemleri": []
}
```

- `tur`: `fantastik`, `bilimkurgu`, `modern`, `murim` ya da `bos`
- `renk`: `kemik`, `okra`, `nar`, `murdum`, `civit`, `yesim` ya da `yosun`. Dünyanın vurgu rengi.
- `arazi.tohum`: Dünyanın haritası bu sayıdan üretilir (0 ile 4294967295 arası). Aynı sayı ve tür hep aynı haritayı verir.
- `kapak`: Haritanın yerine gösterilecek görselin kimliği ya da `null`
- `sonYedek`: En son indirilen kopyanın `guncelleme` değeri, hiç indirilmediyse `null`. `guncelleme` bundan yeniyse site yedek almayı hatırlatır. `sonYedek`'i yazmak `guncelleme`'yi değiştirmez.

## Kart

```json
{
  "kimlik": "…",
  "tur": "karakter",
  "ad": "Ahmet",
  "ozet": "Köyün son demircisi.",
  "takmaAdlar": ["Demirci"],
  "metin": "",
  "ozellikler": [{ "kimlik": "…", "ad": "Yaş", "deger": "41" }],
  "gorsel": null,
  "odak": { "x": 0.5, "y": 0.5 },
  "konum": null,
  "eslesmeler": { "demirci": "kart-kimliği" },
  "gucler": [],
  "olusturma": "2026-12-26T15:00:00.000Z",
  "guncelleme": "2026-12-26T15:00:00.000Z"
}
```

- `tur`: `karakter`, `mekan`, `grup`, `esya` ya da `teknik`. `grup` ekranda "Organizasyon" diye görünür.
- `ad` boş olabilir, ekranda "Adsız karakter" gibi görünür.
- `metin`: Düz yazı, biçimlendirme yok. Satır sonları korunur.
- `ozellikler`: Kullanıcının seçtiği adlarla kısa bilgiler, listedeki sırayla gösterilir.
- `gorsel`: Görselin kimliği ya da `null`. `odak`, görsel kırpıldığında görünür kalacak noktadır (0-1).
- `konum`: Mekânın haritadaki yeri. Haritanın ortası sıfırdır; `x` -1,5 ile 1,5, `y` -0,675 ile 0,675 arasındadır, yukarısı artıdır. Öteki türlerde `null`.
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

İki kart arasında kullanıcının elle kurduğu bağ. İki taraf birbirine ayrı ad verebilir.

```json
{ "kimlik": "…", "kaynak": "kart-kimliği", "hedef": "kart-kimliği", "etiket": "ustası", "karsi": "çırağı" }
```

- `etiket`: Kaynağın gözünden hedef. `karsi`: Hedefin gözünden kaynak. İkisi de boş olabilir.
- Yukarıdaki örnekte kaynağın sayfasında hedef "ustası", hedefin sayfasında kaynak "çırağı" diye görünür.
- Bir kart kendine bağlanamaz.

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

## Görseller

Görseller dünyanın içinde değil, ayrı bir depoda durur (IndexedDB `gorseller`). Dünya yalnızca kimliklerini tutar.

```
{ kimlik, dunya, blob, kucuk, en, boy }
```

- `blob`: Uzun kenarı en fazla 2200 piksel. `kucuk`: Listeler için uzun kenarı 960 piksellik kopya, görsel zaten küçükse `null`.
- Kullanılmayan görseller dünya bir sonraki açılışta silinir. Böylece kaldırılan görsel o ana kadar geri alınabilir.
- Dünya silinince görselleri de silinir.

## Sınırlar

| Alan | En çok karakter |
|---|---|
| Dünyanın adı | 60 |
| Dünyanın açıklaması | 500 |
| Kartın adı | 80 |
| Özet | 200 |
| Metin | 100.000 |
| Takma ad | 60 |
| Özelliğin adı, değeri | 40, 200 |
| Bağın adı | 60 |

## Eksik alanlar

Şemaya sonradan eklenen alanlar eski kayıtlarda bulunmaz. `js/sema.js` içindeki `tamamla`, dünya okunurken bunları varsayılan değerleriyle doldurur; `surum` yalnızca eski kayıtların böyle okunamayacağı bir değişiklikte artar.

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
{ "bicim": "evrenisty", "surum": 1, "tarih": "…", "dunya": { }, "gorseller": [{ "kimlik": "…", "en": 1804, "boy": 1200, "veri": "data:image/webp;base64,…" }] }
```

- Dünyanın kullandığı bütün görseller dosyanın içindedir. `kucuk` kopyalar yazılmaz, yüklenirken yeniden üretilir.
- Dosya tamamen doğrulanmadan hiçbir şey kaydedilmez.
- Bu sürümde dosyanın ve dünyanın `surum` değeri 1 olmalıdır, değilse dosya reddedilir ve nedeni söylenir.
- Tekrarlanan bir kimlik ya da var olmayan bir kayda giden bağlantı (`baglar`, `eslesmeler`, `gucler`) varsa dosya reddedilir.
- Yalnızca dünyanın `kimlik` değeri yenilenir, içerideki kimlikler aynı kalır. Böylece var olan bir dünyanın üstüne yazılmaz.
- Yüklenen dünyanın `sonYedek` değeri kendi `guncelleme` değerine eşitlenir, çünkü dosyası zaten kullanıcıdadır.
- Bilinmeyen alanlar atılır.
