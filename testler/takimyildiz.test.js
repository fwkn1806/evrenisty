import assert from "node:assert/strict";
import test from "node:test";
import { cizgiler, yildizTozu, yildizlar } from "../js/takimyildiz.js";

const HARFLER = Array.from("abcçdefgğhıijklmnoöprsştuüvyz ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ0123456789'-");

// Her çalıştırmada aynı adları üretir.
function adUret(tohum, uzunluk) {
  let t = tohum + 1;
  return Array.from({ length: uzunluk }, () => {
    t = (t * 48271) % 2147483647;
    return HARFLER[t % HARFLER.length];
  }).join("");
}

test("aynı ad aynı şekli veriyor, büyük harf ve fazla boşluk fark etmiyor", () => {
  assert.deepEqual(yildizlar("Işık İli"), yildizlar("Işık İli"));
  assert.deepEqual(yildizlar("IŞIK  İLİ "), yildizlar("ışık ili"));
  assert.notDeepEqual(yildizlar("Kuzey"), yildizlar("Güney"));
});

test("her harf bir yıldız, boşluk çizgiyi kesiyor", () => {
  const liste = yildizlar("Kuzey Diyarı");
  assert.equal(liste.length, 11);
  assert.deepEqual(liste.map((y) => y.bagli), [false, true, true, true, true, false, true, true, true, true, true]);
  assert.equal(cizgiler(liste).length, 9);
});

test("yazmaya devam edince eski yıldızlar yerinde kalıyor", () => {
  const ad = "Işıklı Şehrin Göğü";
  const tam = yildizlar(ad);
  for (let i = 0; i <= ad.length; i++) {
    const parca = yildizlar(ad.slice(0, i));
    assert.deepEqual(parca, tam.slice(0, parca.length));
  }
});

test("yıldızlar ve çizgiler gökyüzünden taşmıyor", () => {
  for (let i = 0; i < 400; i++) {
    const ad = adUret(i, 1 + (i % 60));
    const liste = yildizlar(ad);
    for (const y of liste) {
      assert.ok(Number.isFinite(y.x) && Number.isFinite(y.y), `Geçersiz konum: "${ad}"`);
      assert.ok(Math.hypot(y.x, y.y) + y.boy <= 98, `Taşan yıldız: "${ad}"`);
    }
    for (const c of cizgiler(liste)) {
      assert.ok([c.x1, c.y1, c.x2, c.y2].every(Number.isFinite), `Geçersiz çizgi: "${ad}"`);
    }
  }
});

test("boş ad ve sıra dışı karakterler hata vermiyor", () => {
  assert.deepEqual(yildizlar(""), []);
  assert.deepEqual(yildizlar("   "), []);
  assert.equal(yildizlar("🌙 ay").length, 3);
  assert.deepEqual(cizgiler([]), []);
});

test("yıldız tozu hep aynı yerde ve gökyüzünün içinde", () => {
  assert.deepEqual(yildizTozu(), yildizTozu());
  assert.equal(yildizTozu().length, 110);
  assert.ok(yildizTozu().every((t) => Math.hypot(t.x, t.y) + t.boy <= 98));
});
