// Deponun gerçek IndexedDB testleri. testler/depo.html ile açılır.
// Aynı ada kurulan iki depo, aynı siteyi açmış iki sekme gibi davranır.

import { depoKur } from "../js/depo.js";
import { kartEkle } from "../js/islem.js";
import { yeniKart } from "../js/sema.js";
import { ornekDunya, ortakTestler } from "./depo-ortak.js";
import { dogru, esit, hataBekle } from "./yardimci.js";

const sozVer = (istek) => new Promise((tamam, ret) => {
  istek.onsuccess = () => tamam(istek.result);
  istek.onerror = () => ret(istek.error);
  istek.onblocked = () => ret(new Error("Açık kalan bir bağlantı veritabanını kilitledi"));
});

const testler = {
  "kayıt kalıcı": async (depo) => {
    esit(await depo.kayitKalici(), true);
  },

  "ikinci sekme ilkinin dünyasını görüyor": async (depo, ad) => {
    const dunya = ornekDunya();
    await depo.dunyaEkle(dunya);
    esit(await depoKur(ad).dunyalariListele(), [dunya]);
  },

  "iki sekmenin aynı dünyadaki değişiklikleri birbirini ezmiyor": async (birinci, ad) => {
    const ikinci = depoKur(ad);
    const dunya = ornekDunya();
    await birinci.dunyaEkle(dunya);
    // İki sekme de dünyayı aynı halde açtı.
    await Promise.all([birinci.dunyaGetir(dunya.kimlik), ikinci.dunyaGetir(dunya.kimlik)]);
    await Promise.all(Array.from({ length: 20 }, (_, i) => {
      const kart = yeniKart({ tur: "esya", ad: `Eşya ${i}` });
      return (i % 2 ? birinci : ikinci).dunyaDegistir(dunya.kimlik, (d) => kartEkle(d, kart));
    }));
    esit((await birinci.dunyaGetir(dunya.kimlik)).kartlar.length, 20);
  },

  "bir sekmede silinen dünya öbür sekmeden geri gelmiyor": async (birinci, ad) => {
    const ikinci = depoKur(ad);
    const dunya = ornekDunya();
    await birinci.dunyaEkle(dunya);
    await ikinci.dunyaGetir(dunya.kimlik);
    await birinci.dunyaSil(dunya.kimlik);
    await hataBekle(ikinci.dunyaDegistir(dunya.kimlik, (d) => d), "YOK");
    esit(await birinci.dunyalariListele(), []);
  },

  "saklanamayan veri eski kaydı bozmuyor": async (depo) => {
    const dunya = ornekDunya();
    await depo.dunyaEkle(dunya);
    await hataBekle(depo.dunyaDegistir(dunya.kimlik, (d) => ({ ...d, aciklama: () => {} })), "BEKLENMEYEN");
    esit(await depo.dunyaGetir(dunya.kimlik), dunya);
  },

  "sitenin yeni sürümü açılınca eski sekme yol veriyor": async (depo, ad) => {
    await depo.dunyaEkle(ornekDunya());
    const yeniSurum = await sozVer(indexedDB.open(ad, 99));
    await hataBekle(depo.dunyalariListele(), "ESKI");
    yeniSurum.close();
  },

  "görselsiz ilk sürümdeki veritabanı açılıyor, dünyalar yerinde": async (_, ad) => {
    const dunya = ornekDunya();
    const istek = indexedDB.open(ad, 1);
    istek.onupgradeneeded = () => istek.result.createObjectStore("dunyalar", { keyPath: "kimlik" }).add(dunya);
    (await sozVer(istek)).close();
    const depo = depoKur(ad);
    esit(await depo.dunyaGetir(dunya.kimlik), dunya);
    await depo.dunyaDegistir(dunya.kimlik, (d) => d, [{ kimlik: "g", blob: new Blob(["x"]), en: 1, boy: 1 }]);
    esit((await depo.gorselGetir("g")).dunya, dunya.kimlik);
  },

  "açılış bir kez başarısız olursa sonraki deneme çalışıyor": async (_, ad) => {
    let deneme = 0;
    const nazli = {
      open(...bilgi) {
        deneme += 1;
        if (deneme === 1) throw new DOMException("deneme", "UnknownError");
        return indexedDB.open(...bilgi);
      },
    };
    const depo = depoKur(ad, nazli);
    await hataBekle(depo.dunyalariListele(), "KAPALI");
    esit(await depo.dunyalariListele(), []);
    esit(await depo.kayitKalici(), true);
  },

  "büyük dünya (2000 kart, 10 MB) kaydedilip açılıyor": async (depo) => {
    const dunya = ornekDunya();
    dunya.kartlar = Array.from({ length: 2000 }, () => ({ ...yeniKart({ tur: "mekan", ad: "Yer" }), metin: "ğüşıöç ".repeat(750) }));
    await depo.dunyaEkle(dunya);
    const basla = performance.now();
    await depo.dunyaDegistir(dunya.kimlik, (d) => ({ ...d, aciklama: "büyük" }));
    const sure = performance.now() - basla;
    esit((await depo.dunyaGetir(dunya.kimlik)).kartlar.length, 2000);
    dogru(sure < 3000, `Kayıt çok yavaş: ${Math.round(sure)} ms`);
  },
};

const satirlar = [];
let kalan = 0;
for (const [ad, calistir] of [...Object.entries(ortakTestler), ...Object.entries(testler)]) {
  const veritabani = `evrenisty-test-${crypto.randomUUID()}`;
  try {
    await calistir(depoKur(veritabani), veritabani);
    satirlar.push(`geçti  ${ad}`);
  } catch (hata) {
    kalan += 1;
    satirlar.push(`KALDI  ${ad}\n  ${hata?.stack ?? hata}`);
  }
  await sozVer(indexedDB.deleteDatabase(veritabani)).catch((hata) => {
    kalan += 1;
    satirlar.push(`KALDI  ${ad} (temizlik): ${hata.message}`);
  });
}

satirlar.push("", kalan ? `${kalan} test kaldı.` : `${satirlar.length} testin hepsi geçti.`);
document.getElementById("sonuc").textContent = satirlar.join("\n");
document.title = kalan ? "KALDI - Kayıt testleri" : "Geçti - Kayıt testleri";
