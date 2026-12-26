import assert from "node:assert/strict";
import test from "node:test";
import { ACIKLAMA_SINIRI, AD_SINIRI, DUNYA_TURLERI, adiDuzelt, yeniDunya } from "../js/sema.js";

test("yeni dünya SEMA.md'deki alanları taşıyor", () => {
  const dunya = yeniDunya({ ad: "Kuzey", tur: "fantastik" });
  assert.deepEqual(Object.keys(dunya), [
    "surum", "kimlik", "ad", "tur", "aciklama", "olusturma", "guncelleme",
    "sonYedek", "kartlar", "baglar", "gucSistemleri",
  ]);
  assert.equal(dunya.surum, 1);
  assert.equal(dunya.sonYedek, null);
  assert.equal(dunya.olusturma, dunya.guncelleme);
  assert.equal(new Date(dunya.olusturma).toISOString(), dunya.olusturma);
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

test("geçersiz ad ve tür reddediliyor", () => {
  assert.throws(() => yeniDunya({ ad: "   ", tur: "bos" }), { kod: "AD_BOS" });
  assert.throws(() => yeniDunya({ ad: "a".repeat(AD_SINIRI + 1), tur: "bos" }), { kod: "AD_UZUN" });
  for (const tur of ["", "uzay", "toString", "__proto__", undefined]) {
    assert.throws(() => yeniDunya({ ad: "Kuzey", tur }), { kod: "TUR_YOK" });
  }
  assert.ok(yeniDunya({ ad: "a".repeat(AD_SINIRI), tur: "bos" }));
});

test("uzun açıklama sınırda kesiliyor", () => {
  assert.equal(yeniDunya({ ad: "Kuzey", tur: "bos", aciklama: "a".repeat(900) }).aciklama.length, ACIKLAMA_SINIRI);
});

test("bütün türlerin adı ve ipucu var", () => {
  for (const tur of Object.values(DUNYA_TURLERI)) assert.ok(tur.ad && tur.ipucu);
});
