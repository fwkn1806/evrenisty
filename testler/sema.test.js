import assert from "node:assert/strict";
import test from "node:test";
import { DUNYA_TURLERI, KART_TURLERI, RENKLER, SINIR, adiDuzelt, tamamla, yeniDunya, yeniKart } from "../js/sema.js";

test("yeni dünya SEMA.md'deki alanları taşıyor", () => {
  const dunya = yeniDunya({ ad: "Kuzey", tur: "fantastik" });
  assert.deepEqual(Object.keys(dunya), [
    "surum", "kimlik", "ad", "tur", "aciklama", "renk", "arazi", "kapak", "olusturma", "guncelleme",
    "sonYedek", "kartlar", "baglar", "gucSistemleri",
  ]);
  assert.equal(dunya.surum, 1);
  assert.equal(dunya.sonYedek, null);
  assert.equal(dunya.renk, "okra");
  assert.equal(dunya.olusturma, dunya.guncelleme);
  assert.equal(new Date(dunya.olusturma).toISOString(), dunya.olusturma);
});

test("arazi addan geliyor, istenirse dışarıdan veriliyor", () => {
  const tohum = (secenek) => yeniDunya({ ad: "Kuzey", tur: "bos", ...secenek }).arazi.tohum;
  assert.equal(tohum(), tohum());
  assert.notEqual(tohum(), yeniDunya({ ad: "Güney", tur: "bos" }).arazi.tohum);
  assert.equal(tohum({ tohum: 42 }), 42);
  assert.equal(tohum({ tohum: -1 }), 4294967295);
});

test("her dünya ayrı kimlik alıyor", () => {
  const kimlikler = Array.from({ length: 50 }, () => yeniDunya({ ad: "Aynı", tur: "bos" }).kimlik);
  assert.equal(new Set(kimlikler).size, 50);
});

test("addaki fazla boşluk atılıyor", () => {
  assert.equal(adiDuzelt("  Kuzey \n\t Diyarı "), "Kuzey Diyarı");
  assert.equal(adiDuzelt(undefined), "");
  assert.equal(yeniDunya({ ad: "  Kuzey   Diyarı ", tur: "bos" }).ad, "Kuzey Diyarı");
});

test("geçersiz ad, tür ve renk", () => {
  assert.throws(() => yeniDunya({ ad: "   ", tur: "bos" }), { kod: "AD_BOS" });
  assert.throws(() => yeniDunya({ ad: "a".repeat(SINIR.dunyaAdi + 1), tur: "bos" }), { kod: "AD_UZUN" });
  for (const tur of ["", "uzay", "toString", "__proto__", undefined]) {
    assert.throws(() => yeniDunya({ ad: "Kuzey", tur }), { kod: "TUR_YOK" });
    assert.throws(() => yeniKart({ tur }), { kod: "TUR_YOK" });
  }
  assert.equal(yeniDunya({ ad: "Kuzey", tur: "murim", renk: "toString" }).renk, "yesim");
});

test("uzun açıklama sınırda kesiliyor", () => {
  assert.equal(yeniDunya({ ad: "Kuzey", tur: "bos", aciklama: "a".repeat(900) }).aciklama.length, SINIR.aciklama);
});

test("türlerin tanımı eksiksiz", () => {
  for (const tur of Object.values(DUNYA_TURLERI)) assert.ok(tur.ad && RENKLER[tur.renk]);
  for (const tur of Object.values(KART_TURLERI)) {
    assert.ok(tur.ad && tur.cogul && tur.adsiz && tur.ozet && tur.ozellikler.length);
    assert.ok(tur.ozellikler.every((o) => o.length <= SINIR.ozellikAdi));
  }
});

test("eski kayıt eksik alanlarla açılıyor, eldekiler değişmiyor", () => {
  const eski = {
    surum: 1, kimlik: "d", ad: "Eski", tur: "modern", aciklama: "x",
    olusturma: "2026-01-01T00:00:00.000Z", guncelleme: "2026-01-02T00:00:00.000Z",
    kartlar: [{ kimlik: "k", tur: "karakter", ad: "Ahmet", metin: "yazı", takmaAdlar: ["Usta"] }],
  };
  const yeni = tamamla(eski);
  assert.equal(yeni.renk, "nar");
  assert.equal(yeni.kapak, null);
  assert.deepEqual(yeni.baglar, []);
  assert.equal(yeni.kartlar[0].metin, "yazı");
  assert.deepEqual(yeni.kartlar[0].takmaAdlar, ["Usta"]);
  assert.deepEqual(yeni.kartlar[0].ozellikler, []);
  assert.equal(yeni.kartlar[0].guncelleme, eski.guncelleme);
  assert.deepEqual(tamamla(yeni), yeni);
  const tam = yeniDunya({ ad: "Tam", tur: "murim" });
  assert.deepEqual(tamamla(tam), tam);
});
