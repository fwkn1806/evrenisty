# Plan

evrenisty, siteyi açan herkesin kendi evrenini kurabildiği bir dünya kurma sitesi. Keyfi bir proje: küçük, sade ve çalışır kalması büyümesinden önemli.

## Kararlar

- Siteyi açan herkes kendi dünyasını oluşturabilir.
- Kod GitHub'da durur, iki yapay zekâ (Claude ve GPT) aynı repoda çalışır.
- Claude işi böler, inceler ve birleştirir. Son karar repo sahibinindir.
- Site küçük parçalara bölünür. Her parça ayrı dal ve ayrı PR'dır, sahibi görmeden sonrakine geçilmez.
- Üyelik ve sunucu yok. Dünyalar kullanıcının tarayıcısında, IndexedDB'de saklanır.
- Dünya dosya olarak indirilir, başka bir tarayıcıda yüklenip açılır.
- Site GitHub Pages'ten yayınlanır.
- Düz HTML, CSS ve JavaScript modülleri kullanılır; derleme adımı yoktur.
- Arayüz Türkçe, görünüm koyu ve sade olur.
- Veri yapısı `SEMA.md`'dedir. Kayıtlar birbirine isimle değil kimlikle bağlanır.
- Aynı ada uyan birden çok kart varsa site kullanıcıya hangisi olduğunu sorar.
- Kesme işaretli Türkçe ekler (`Ahmet'in`) otomatik linke dahildir, diğer yazımlar için takma ad eklenir.
- Her dünyanın adından bir takımyıldız çizilir: her harf bir yıldız.

## İlk sürüm

1. Dünya kurma: fantastik, modern, murim ya da boş
2. Kartlar: karakter, mekân, grup, eşya, teknik
3. Metinde geçen kart adlarının otomatik linke dönüşmesi
4. Kartların bağlarını gösteren ilişki ağı
5. Kullanıcının kendi güç sistemini tanımlaması: aşamalar, statlar, enerji türleri
6. Dünyayı dosya olarak indirme ve yükleme

## Sonraya kalanlar

Harita, zaman çizelgesi, ortak düzenleme, üyelik ve veritabanı.

## Bilinen eksiler

- Tarayıcı verisi silinirse yedeği alınmamış dünya kaybolur. Site kullanıcıya yedek almasını hatırlatmalı.
- Cihazlar arasında eşitleme yoktur.
