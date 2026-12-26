# evrenisty
Evrenini kendin tasarla

## Bilgisayarında açmak

Dosyaya çift tıklamak yetmez, tarayıcı modülleri öyle yüklemez. Repo klasöründe:

```
python -m http.server 8000
```

Sonra `http://localhost:8000` adresini aç.

## Dosyalar

- `js/ekran/`: sayfaya çizilen her şey
- `js/`: kayıt, veri yapısı ve hesaplar
- `css/`: tasarım, renkler ve ölçüler `temel.css`'in başında
- `fonts/`: yazı tipleri ve lisansları
- `SEMA.md`: verinin yapısı
- `PLAN.md`, `GOREVLER.md`: kararlar ve sıradaki işler

## Testler

- `node --test`
- Gerçek tarayıcı kaydı için: `http://localhost:8000/testler/depo.html`
