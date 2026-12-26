// Node'da IndexedDB olmadığı için burada deponun bellekte çalışan hali denenir.
// Gerçek IndexedDB testleri: depo.html

import assert from "node:assert/strict";
import test from "node:test";
import { depoKur } from "../js/depo.js";
import { hataMesaji } from "../js/hata.js";
import { ornekDunya, ortakTestler } from "./depo-ortak.js";

for (const [ad, calistir] of Object.entries(ortakTestler)) {
  test(ad, () => calistir(depoKur("test", null)));
}

test("IndexedDB yoksa kayıt kalıcı değil", async () => {
  assert.equal(await depoKur("test", null).kayitKalici(), false);
});

const acilmayan = (ad) => ({
  open() {
    throw new DOMException("deneme", ad);
  },
});

test("izin verilmiyorsa bellekte çalışıyor", async () => {
  const depo = depoKur("test", acilmayan("SecurityError"));
  await depo.dunyaEkle(ornekDunya());
  assert.equal((await depo.dunyalariListele()).length, 1);
  assert.equal(await depo.kayitKalici(), false);
});

// Dünyalar duruyor ama açılamıyorsa boş liste göstermek "hepsi silinmiş" gibi
// görünür. Bu yüzden belleğe geçmez, hata verir.
for (const [neden, kod] of [
  ["UnknownError", "KAPALI"],
  ["InvalidStateError", "KAPALI"],
  ["VersionError", "ESKI"],
  ["QuotaExceededError", "DOLU"],
]) {
  test(`açılışta ${neden} olursa ${kod} hatası veriyor`, async () => {
    const depo = depoKur("test", acilmayan(neden));
    for (const is of [depo.dunyalariListele, depo.kayitKalici]) {
      await assert.rejects(is(), (hata) => {
        assert.equal(hata.kod, kod);
        assert.equal(hata.cause.name, neden);
        assert.equal(hataMesaji(hata), hata.message);
        return true;
      });
    }
  });
}

test("beklenmeyen hatanın teknik metni kullanıcıya gitmiyor", () => {
  assert.doesNotMatch(hataMesaji(new TypeError("x is undefined")), /undefined/);
  assert.ok(hataMesaji(null).length > 0);
});
