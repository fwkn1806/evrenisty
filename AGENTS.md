# Çalışma kuralları

Bu repoda iki yapay zekâ çalışır: Claude (şef) ve GPT. Bu kurallar ikisi için de geçerlidir.

## Başlamadan önce

1. `main` dalının son halini al.
2. `PLAN.md` ve `GOREVLER.md` dosyalarını oku.
3. Yalnızca sana ait ve durumu `hazır` olan görevi yap.

## Dallar

- `main` yayına giden daldır. Doğrudan `main`'e yazma. Tek istisna, bu üç düzen dosyasının ilk eklenişidir.
- Claude `claude/<no>-<kısa-ad>`, GPT `gpt/<no>-<kısa-ad>` dalında çalışır.
- Araç dal adını kendisi veriyorsa olduğu gibi kalabilir; PR başlığına görev numarasını yaz.
- Bir PR tek bir görev içerir.
- Diğerinin dalına yazma, geçmişi zorla değiştirme (force push).

## Dosyalar

- Yalnızca görevinde yazan dosyalara dokun. Başka bir dosya gerekiyorsa dur ve PR'da ya da sohbette belirt.
- Ortak veri yapısını yalnızca Claude değiştirir. Değişiklik gerekiyorsa öner.
- `PLAN.md`, `GOREVLER.md` ve `AGENTS.md` dosyalarını yalnızca Claude günceller.

## Kod

- Yeni bir kütüphane eklemeden önce sor.
- Kullanıcının yazdığı metni sayfaya HTML olarak basma, `textContent` kullan. Yüklenen dünya dosyaları da güvenilmez veridir.
- Arayüz metinleri Türkçedir.
- Repoya şifre, anahtar ya da kişisel bilgi koyma.

## PR

PR açıklamasında şunlar bulunur:

- Görev numarası
- Ne değişti
- Neyi nasıl test ettin
- Test etmediğin ya da emin olmadığın yerler

Bir işi yapan kendi işini incelemiş sayılmaz. `main`'e birleştirme, diğerinin incelemesinden ve repo sahibinin onayından sonra yapılır.
