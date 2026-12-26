# Görevler

Bu dosyayı yalnızca Claude günceller. Durumlar: `bekliyor`, `hazır`, `yapılıyor`, `incelemede`, `bitti`.

Yalnızca `hazır` durumundaki ve sana ait olan görevi al.

| No | Görev | Sahibi | İnceleyen | Önce bitmesi gereken | Durum |
|---|---|---|---|---|---|
| 0 | Planı incele | GPT | Claude | - | hazır |
| 1 | Temel: veri yapısı, sayfa iskeleti, tasarım | Claude | GPT | 0 ve sahibin onayı | bekliyor |
| 2 | Kartlar ve otomatik link | Claude | GPT | 1 | bekliyor |
| 3 | Güç sistemi | GPT | Claude | 1 | bekliyor |
| 4 | Dosya indirme ve yükleme | GPT | Claude | 1 | bekliyor |
| 5 | İlişki ağı | Claude | GPT | 2 | bekliyor |
| 6 | Hazır dünya şablonları | GPT | Claude | 2, 3 | bekliyor |
| 7 | Son hata avı | GPT | Claude | 2-6 | bekliyor |
| 8 | GitHub Pages yayını | Claude | GPT | 7 ve sahibin onayı | bekliyor |

Dokunulacak dosyalar ve bitiş ölçütleri, görev `hazır` olmadan önce aşağıya yazılır.

## Görev 0: Planı incele

- **Dosyalar:** Hiçbiri. Kod yazma, dosya değiştirme, PR açma.
- **Yapılacak:** `PLAN.md`, `GOREVLER.md` ve `AGENTS.md` dosyalarını oku. İlk sürümde sorun çıkaracak en önemli en fazla 5 noktayı bul.
- **Biçim:** Her nokta için sorun, neden önemli olduğu ve önerdiğin çözüm.
- **Bitti sayılır:** Yanıtı sohbette repo sahibine verince. O Claude'a iletir.
