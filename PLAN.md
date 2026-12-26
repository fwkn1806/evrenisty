# Plan

evrenisty, siteyi açan herkesin kendi evrenini kurabildiği bir dünya kurma sitesi. Keyfi bir proje: küçük, sade ve çalışır kalması büyümesinden önemli.

## Kararlar

- Siteyi açan herkes kendi dünyasını oluşturabilir.
- Kodu Claude yazar, son karar repo sahibinindir. İş küçük parçalar halinde ilerler (`GOREVLER.md`).
- Üyelik ve sunucu yok. Dünyalar kullanıcının tarayıcısında, IndexedDB'de saklanır.
- Dünya dosya olarak indirilir, başka bir tarayıcıda yüklenip açılır.
- Site GitHub Pages'ten yayınlanır.
- Düz HTML, CSS ve JavaScript modülleri kullanılır; derleme adımı yoktur.
- Arayüz Türkçedir.
- Veri yapısı `SEMA.md`'dedir. Kayıtlar birbirine isimle değil kimlikle bağlanır.
- Aynı ada uyan birden çok kart varsa site kullanıcıya hangisi olduğunu sorar.
- Kesme işaretli Türkçe ekler (`Ahmet'in`) otomatik linke dahildir, diğer yazımlar için takma ad eklenir.
- Her dünyanın adından ve türünden kendi kabartma haritası üretilir. Kullanıcı isterse yerine kendi görselini koyar.

## İlk sürüm

1. Dünya kurma: fantastik, bilim kurgu, modern, murim ya da boş
2. Kartlar: karakter, mekân, organizasyon, eşya, teknik
3. Metinde geçen kart adlarının otomatik linke dönüşmesi
4. Kartların bağlarını gösteren ilişki ağı
5. Kullanıcının kendi güç sistemini tanımlaması: aşamalar, statlar, enerji türleri
6. Dünyayı dosya olarak indirme ve yükleme

## Tasarım

- Önde dünyanın kendisi durur: haritası, görselleri, yazıları. Arayüz geri planda kalır.
- Zeminler kömür, antrasit ve bazalt; yazı kemik rengi. Tek vurgu rengi vardır, o da açık olan dünyanın rengidir. Renkler ve ölçüler `css/temel.css`'in başındadır.
- Başlık ve metin Newsreader, arayüz Commissioner ile yazılır. Dünya adları türüne göre kendi harita yazısını kullanır.
- Köşeler düzdür, bölümleri ince çizgiler ayırır. Gölgeli kart, gradyan, parlama ve emoji kullanılmaz.
- Görseli olmayan kayıt boş kutu göstermez: dünya ve mekânda arazi, karakter ve eşyada baş harf, organizasyonda mühür, teknikte fırça izi çizilir. Aynı kayıt hep aynı işareti taşır.
- Her kart türünün kendi listesi ve kendi sayfa düzeni vardır.
- Kaldırılan her şey geri alınabilir. Tek istisna dünyayı silmektir, o da onay ister.
- Hareket, bir şeyin nereden geldiğini göstermek için kullanılır. Hareketi azaltan sistem ayarına uyulur.

## Sonraya kalanlar

Zaman çizelgesi, ortak düzenleme, üyelik ve veritabanı.

## Bilinen eksiler

- Tarayıcı verisi silinirse yedeği alınmamış dünya kaybolur. Site kullanıcıya yedek almasını hatırlatmalı.
- Cihazlar arasında eşitleme yoktur.
- Gizli sekmede kurulan dünyalar sekme kapanınca silinir.
- Safari, yedi günlük kullanım boyunca hiç açılmayan sitelerin kaydını silebilir.
