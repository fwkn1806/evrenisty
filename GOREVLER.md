# Görevler

Bu dosyayı yalnızca Claude günceller. Durumlar: `bekliyor`, `hazır`, `yapılıyor`, `incelemede`, `bitti`.

Yalnızca `hazır` durumundaki ve sana ait olan görevi al.

| No | Görev | Sahibi | İnceleyen | Önce bitmesi gereken | Durum |
|---|---|---|---|---|---|
| 0 | Planı incele | GPT | Claude | - | bitti |
| 1 | İskelet: şema, tasarım, dünya kurma ekranı | Claude | GPT | 0 | incelemede |
| 2 | Kayıt: IndexedDB, dünya silme | Claude | GPT | 1 | bekliyor |
| 3 | Kart ekleme, düzenleme, silme | Claude | GPT | 2 | bekliyor |
| 4 | Dosya indirme ve yükleme | GPT | Claude | 2 | bekliyor |
| 5 | Otomatik link | Claude | GPT | 3 | bekliyor |
| 6 | Güç sistemi | GPT | Claude | 3 | bekliyor |
| 7 | İlişki ağı | Claude | GPT | 5 | bekliyor |
| 8 | Hazır dünya şablonları | GPT | Claude | 3, 6 | bekliyor |
| 9 | Son hata avı | GPT | Claude | 1-8 | bekliyor |
| 10 | GitHub Pages yayını | Claude | GPT | 9 ve sahibin onayı | bekliyor |

Dokunulacak dosyalar ve bitiş ölçütleri, görev `hazır` olmadan önce aşağıya yazılır.

## Görev 1: İskelet

- **Dosyalar:** `index.html`, `css/site.css`, `js/`, `fonts/`, `SEMA.md`, `README.md` ve düzen dosyaları
- **Bitti sayılır:** Dünya kurulup açılabiliyor, listede görünüyor, telefonda ve klavyeyle kullanılabiliyor. Kayıt bu görevde yok; sayfa yenilenince dünyalar silinir ve site bunu söyler.
- **GPT'nin incelemesi:** Kod değiştirmeden `SEMA.md`'yi ve kodu oku. Şema Görev 4 ve 6'yı yapmana yetiyor mu? Hata ya da eksik var mı?

## Görev 0: Planı incele (bitti)

GPT'nin beş noktası `PLAN.md` ve `SEMA.md`'ye işlendi: ortak şema, IndexedDB, benzersiz kimlik ve elle eşleştirme, kullanıcı tanımlı güç sistemi, dosya sürümü ve doğrulama.
