import assert from "node:assert/strict";
import test from "node:test";
import {
  bagDegistir, bagEkle, bagSil, dunyaDuzenle, geriKoy, kartAra, kartBos, kartBul, kartDegistir, kartEkle,
  kartSil, kartinBaglari, kullanilanGorseller, silmePaketi, sonDuzenlenen, turdekiler,
} from "../js/islem.js";
import { SINIR, yeniDunya, yeniKart } from "../js/sema.js";

function kur(...kartlar) {
  let dunya = yeniDunya({ ad: "Deneme", tur: "murim" });
  for (const [kimlik, tur, ad] of kartlar) dunya = kartEkle(dunya, { ...yeniKart({ tur, ad }), kimlik });
  return dondur(dunya);
}
// Saf olduklarını kanıtlamak için verilen dünya dondurulur; dokunan işlev hata verir.
function dondur(nesne) {
  if (nesne && typeof nesne === "object" && !Object.isFrozen(nesne)) {
    Object.freeze(nesne);
    Object.values(nesne).forEach(dondur);
  }
  return nesne;
}
const uclu = () => kur(["a", "karakter", "Ahmet"], ["b", "karakter", "Baran"], ["c", "mekan", "Çatı"]);

test("kart ekleniyor, aynısı ikinci kez eklenmiyor", () => {
  const dunya = uclu();
  assert.equal(dunya.kartlar.length, 3);
  assert.equal(kartEkle(dunya, dunya.kartlar[0]), dunya);
});

test("kart alanları değişiyor, diğer kartlar aynı kalıyor", () => {
  const dunya = uclu();
  const yeni = kartDegistir(dunya, "a", { ad: "Ahmet  Usta", ozet: "Demirci\nustası", metin: "1\n2" }, "2030-01-01T00:00:00.000Z");
  const kart = kartBul(yeni, "a");
  assert.equal(kart.ad, "Ahmet Usta");
  assert.equal(kart.ozet, "Demirci ustası");
  assert.equal(kart.metin, "1\n2");
  assert.equal(kart.guncelleme, "2030-01-01T00:00:00.000Z");
  assert.equal(yeni.kartlar[1], dunya.kartlar[1]);
  assert.equal(kartBul(dunya, "a").ad, "Ahmet");
  assert.equal(sonDuzenlenen(yeni).kimlik, "a");
});

test("değişim eldeki karta bakarak hesaplanabiliyor", () => {
  const yeni = kartDegistir(uclu(), "a", (k) => ({ takmaAdlar: [...k.takmaAdlar, " Usta ", "usta", "", "USTA", "Demirci"] }));
  assert.deepEqual(kartBul(yeni, "a").takmaAdlar, ["Usta", "Demirci"]);
});

test("sınırlar uygulanıyor", () => {
  const yeni = kartDegistir(uclu(), "a", {
    ad: "a".repeat(500), odak: { x: 7, y: -3 },
    ozellikler: [{ kimlik: "o", ad: "x".repeat(99), deger: "y".repeat(999), fazla: 1 }],
  });
  const kart = kartBul(yeni, "a");
  assert.equal(kart.ad.length, SINIR.kartAdi);
  assert.deepEqual(kart.odak, { x: 1, y: 0 });
  assert.deepEqual(Object.keys(kart.ozellikler[0]), ["kimlik", "ad", "deger"]);
  assert.equal(kart.ozellikler[0].deger.length, SINIR.ozellikDegeri);
});

test("kimlik ve tür gibi alanlar değiştirilemiyor", () => {
  for (const alan of ["kimlik", "tur", "olusturma", "__proto__x"]) {
    assert.throws(() => kartDegistir(uclu(), "a", { [alan]: "x" }), TypeError);
  }
  assert.throws(() => dunyaDuzenle(uclu(), { kartlar: [] }), TypeError);
  assert.throws(() => kartDegistir(uclu(), "yok", { ad: "x" }), { kod: "KART_YOK" });
});

test("dünya bilgileri", () => {
  const yeni = dunyaDuzenle(uclu(), { ad: " Yeni  Ad ", tur: "modern", renk: "civit", arazi: { tohum: 5 } });
  assert.equal(yeni.ad, "Yeni Ad");
  assert.deepEqual([yeni.tur, yeni.renk, yeni.arazi.tohum, yeni.kartlar.length], ["modern", "civit", 5, 3]);
  assert.throws(() => dunyaDuzenle(uclu(), { ad: "  " }), { kod: "AD_BOS" });
  assert.throws(() => dunyaDuzenle(uclu(), { tur: "uzay" }), { kod: "TUR_YOK" });
  assert.throws(() => dunyaDuzenle(uclu(), { renk: "neon" }), { kod: "RENK_YOK" });
});

test("bağ kuruluyor, iki taraftan da görünüyor", () => {
  let dunya = bagEkle(uclu(), { kimlik: "1", kaynak: "a", hedef: "b", etiket: "ustası" });
  const gor = (kimlik) => kartinBaglari(dunya, kimlik).map(({ kart, alan, etiket, ters }) => [kart.kimlik, alan, etiket, ters]);
  assert.deepEqual(gor("a"), [["b", "etiket", "ustası", false]]);
  assert.deepEqual(gor("b"), [["a", "karsi", "ustası", true]]);
  dunya = bagDegistir(dunya, "1", { karsi: "çırağı" });
  assert.deepEqual(gor("b"), [["a", "karsi", "çırağı", false]]);
  assert.throws(() => bagDegistir(dunya, "1", { kaynak: "c" }), TypeError);
  dunya = bagDegistir(dunya, "1", { etiket: "hocası" });
  assert.equal(dunya.baglar[0].etiket, "hocası");
  assert.deepEqual(bagSil(dunya, "1").baglar, []);
  assert.throws(() => bagEkle(dunya, { kimlik: "2", kaynak: "a", hedef: "a" }), { kod: "BAG_KENDINE" });
  assert.throws(() => bagEkle(dunya, { kimlik: "2", kaynak: "a", hedef: "yok" }), { kod: "KART_YOK" });
});

test("kart silinince bağları ve ona giden eşleşmeler de gidiyor, geri alınabiliyor", () => {
  let dunya = bagEkle(uclu(), { kimlik: "1", kaynak: "a", hedef: "b", etiket: "ustası" });
  dunya = bagEkle(dunya, { kimlik: "2", kaynak: "b", hedef: "c", etiket: "yaşıyor" });
  dunya = dondur({ ...dunya, kartlar: dunya.kartlar.map((k) => (k.kimlik === "c" ? { ...k, eslesmeler: { usta: "a", b: "b" } } : k)) });
  const paket = silmePaketi(dunya, "a");
  const silinmis = kartSil(dunya, "a");
  assert.deepEqual(silinmis.kartlar.map((k) => k.kimlik), ["b", "c"]);
  assert.deepEqual(silinmis.baglar.map((b) => b.kimlik), ["2"]);
  assert.deepEqual(kartBul(silinmis, "c").eslesmeler, { b: "b" });
  const geri = geriKoy(silinmis, paket);
  assert.deepEqual(new Set(geri.kartlar.map((k) => k.kimlik)), new Set(["a", "b", "c"]));
  assert.deepEqual(new Set(geri.baglar.map((b) => b.kimlik)), new Set(["1", "2"]));
  assert.deepEqual(kartBul(geri, "c").eslesmeler, { b: "b", usta: "a" });
  assert.deepEqual(geriKoy(geri, paket).baglar.length, 2);
  // Karşı taraf bu arada silindiyse kopuk bağ geri gelmiyor.
  assert.deepEqual(geriKoy(kartSil(silinmis, "b"), paket).baglar, []);
  assert.equal(kartSil(dunya, "yok"), dunya);
});

test("türdekiler Türkçe alfabeyle sıralanıyor, adsızlar sonda", () => {
  const dunya = kur(["1", "karakter", "Zeynep"], ["2", "karakter", ""], ["3", "karakter", "Çağla"], ["4", "karakter", "Cem"], ["5", "karakter", "Şule"], ["6", "karakter", "Sami"], ["7", "mekan", "Ada"], ["8", "karakter", "ırmak"], ["9", "karakter", "İnci"]);
  assert.deepEqual(turdekiler(dunya, "karakter").map((k) => k.ad), ["Cem", "Çağla", "ırmak", "İnci", "Sami", "Şule", "Zeynep", ""]);
});

test("arama Türkçe harf, takma ad ve metin içinde buluyor", () => {
  let dunya = kur(["a", "karakter", "Işık Şövalyesi"], ["b", "mekan", "Şehir Işığı"], ["c", "esya", "Kılıç"], ["d", "grup", "Boz Lonca"]);
  dunya = kartDegistir(dunya, "c", { takmaAdlar: ["Işıldayan"], metin: "Boz ayı avında kullanıldı." });
  const bul = (s) => kartAra(dunya, s).map((k) => k.kimlik);
  assert.deepEqual(bul("isik"), ["a"]);
  assert.deepEqual(bul("IŞI"), ["a", "b", "c"]);
  assert.deepEqual(bul("sehir"), ["b"]);
  assert.deepEqual(bul("boz"), ["d", "c"]);
  assert.deepEqual(bul("  "), []);
  assert.deepEqual(bul("(.*"), []);
});

test("dokunulmamış kart boş sayılıyor", () => {
  const dunya = kur(["a", "karakter", ""], ["b", "karakter", "Baran"]);
  assert.equal(kartBos(dunya, kartBul(dunya, "a")), true);
  assert.equal(kartBos(dunya, kartBul(dunya, "b")), false);
  assert.equal(kartBos(dunya, null), false);
  const bagli = bagEkle(dunya, { kimlik: "1", kaynak: "b", hedef: "a" });
  assert.equal(kartBos(bagli, kartBul(bagli, "a")), false);
  const ozellikli = kartDegistir(dunya, "a", { ozellikler: [{ kimlik: "o", ad: "Yaş", deger: "19" }] });
  assert.equal(kartBos(ozellikli, kartBul(ozellikli, "a")), false);
});

test("kullanılan görseller", () => {
  let dunya = dunyaDuzenle(uclu(), { kapak: "g1" });
  dunya = kartDegistir(dunya, "a", { gorsel: "g2" });
  assert.deepEqual([...kullanilanGorseller(dunya)], ["g1", "g2"]);
});
