// Deponun hem IndexedDB'de hem bellekte aynı davranması gereken yönleri.
// Her test boş bir depo alır. Node'da depo.test.js, tarayıcıda depo.html çalıştırır.

import { dunyaDuzenle, kartDegistir, kartEkle, kartSil } from "../js/islem.js";
import { yeniDunya, yeniKart } from "../js/sema.js";
import { dogru, esit, hataBekle } from "./yardimci.js";

export const ornekDunya = (ad = "Kuzey Diyarı", ustune = {}) => ({ ...yeniDunya({ ad, tur: "murim" }), ...ustune });

export const ortakTestler = {
  "eklenen dünya aynen geri geliyor": async (depo) => {
    const dunya = ornekDunya("Işıklı Şehrin Göğü");
    await depo.dunyaEkle(dunya);
    esit(await depo.dunyaGetir(dunya.kimlik), dunya);
  },

  "olmayan dünya null": async (depo) => {
    esit(await depo.dunyaGetir("yok"), null);
    esit(await depo.dunyalariListele(), []);
  },

  "aynı dünya iki kez eklenemiyor": async (depo) => {
    const dunya = ornekDunya();
    await depo.dunyaEkle(dunya);
    await hataBekle(depo.dunyaEkle({ ...dunya, ad: "Başka" }), "BEKLENMEYEN");
    esit((await depo.dunyaGetir(dunya.kimlik)).ad, "Kuzey Diyarı");
  },

  "liste en yeniden eskiye": async (depo) => {
    for (const [ad, gun] of [["Orta", "15"], ["Eski", "01"], ["Yeni", "28"]]) {
      await depo.dunyaEkle(ornekDunya(ad, { olusturma: `2026-12-${gun}T10:00:00.000Z` }));
    }
    esit((await depo.dunyalariListele()).map((d) => d.ad), ["Yeni", "Orta", "Eski"]);
  },

  "verilen nesneyi sonradan değiştirmek kaydı bozmuyor": async (depo) => {
    const dunya = ornekDunya();
    await depo.dunyaEkle(dunya);
    dunya.kartlar.push("sızıntı");
    const gelen = await depo.dunyaGetir(dunya.kimlik);
    gelen.kartlar.push("sızıntı");
    esit((await depo.dunyaGetir(dunya.kimlik)).kartlar, []);
  },

  "silinen dünya gidiyor, diğeri kalıyor": async (depo) => {
    const [a, b] = [ornekDunya("A"), ornekDunya("B")];
    await depo.dunyaEkle(a);
    await depo.dunyaEkle(b);
    await depo.dunyaSil(a.kimlik);
    esit(await depo.dunyaGetir(a.kimlik), null);
    esit((await depo.dunyalariListele()).map((d) => d.ad), ["B"]);
    await depo.dunyaSil(a.kimlik); // İkinci kez silmek sorun değil.
  },

  "değişiklik kaydediliyor ve tarihi ilerliyor": async (depo) => {
    const dunya = ornekDunya();
    await depo.dunyaEkle(dunya);
    const yeni = await depo.dunyaDegistir(dunya.kimlik, (d) => ({ ...d, aciklama: "Dağlar" }));
    esit(yeni.aciklama, "Dağlar");
    dogru(yeni.guncelleme > dunya.guncelleme, "guncelleme ilerlemedi");
    esit(yeni.olusturma, dunya.olusturma);
    esit(await depo.dunyaGetir(dunya.kimlik), yeni);
  },

  "bilgisayarın saati geri alınsa da tarih ilerliyor": async (depo) => {
    const dunya = ornekDunya("Gelecek", { guncelleme: "2099-01-01T00:00:00.000Z" });
    await depo.dunyaEkle(dunya);
    const yeni = await depo.dunyaDegistir(dunya.kimlik, (d) => d);
    esit(yeni.guncelleme, "2099-01-01T00:00:00.001Z");
  },

  "aynı anda yapılan 25 değişikliğin hiçbiri kaybolmuyor": async (depo) => {
    const dunya = ornekDunya();
    await depo.dunyaEkle(dunya);
    const kartlar = Array.from({ length: 25 }, (_, i) => yeniKart({ tur: "karakter", ad: `K${i}` }));
    const sonuclar = await Promise.all(kartlar.map((k) => depo.dunyaDegistir(dunya.kimlik, (d) => kartEkle(d, k))));
    const son = await depo.dunyaGetir(dunya.kimlik);
    esit(new Set(son.kartlar.map((k) => k.kimlik)).size, 25);
    esit(new Set(sonuclar.map((d) => d.guncelleme)).size, 25, "İki kayıt aynı tarihi aldı");
  },

  "silinmiş dünya değiştirilerek geri gelmiyor": async (depo) => {
    const dunya = ornekDunya();
    await depo.dunyaEkle(dunya);
    await depo.dunyaSil(dunya.kimlik);
    await hataBekle(depo.dunyaDegistir(dunya.kimlik, (d) => d), "YOK");
    esit(await depo.dunyaGetir(dunya.kimlik), null);
  },

  "hatalı işlev dünyayı bozmuyor": async (depo) => {
    const dunya = ornekDunya();
    await depo.dunyaEkle(dunya);
    const hatalilar = [
      () => undefined,
      () => ({}),
      async (d) => d,
      (d) => ({ ...d, kimlik: "baska" }),
      (d) => {
        d.ad = "Yarım";
        throw new RangeError("kart bulunamadı");
      },
    ];
    for (const islev of hatalilar) await hataBekle(depo.dunyaDegistir(dunya.kimlik, islev));
    esit(await depo.dunyalariListele(), [dunya]);
  },

  "işlevin kendi hatası olduğu gibi iletiliyor": async (depo) => {
    const dunya = ornekDunya();
    await depo.dunyaEkle(dunya);
    const asil = new RangeError("kart bulunamadı");
    const gelen = await hataBekle(depo.dunyaDegistir(dunya.kimlik, () => {
      throw asil;
    }));
    dogru(gelen === asil);
  },

  "görsel, onu gösteren kartla birlikte kaydediliyor": async (depo) => {
    const dunya = ornekDunya();
    const kart = yeniKart({ tur: "mekan", ad: "Liman" });
    await depo.dunyaEkle(kartEkle(dunya, kart));
    const blob = new Blob(["resim"], { type: "image/webp" });
    await depo.dunyaDegistir(dunya.kimlik, (d) => kartDegistir(d, kart.kimlik, { gorsel: "g1" }), [{ kimlik: "g1", blob, en: 4, boy: 3 }]);
    const gorsel = await depo.gorselGetir("g1");
    esit([gorsel.dunya, gorsel.en, gorsel.boy, await gorsel.blob.text()], [dunya.kimlik, 4, 3, "resim"]);
    esit(await depo.gorselGetir("yok"), null);
  },

  "değişiklik başarısızsa görsel de kaydedilmiyor": async (depo) => {
    const dunya = ornekDunya();
    await depo.dunyaEkle(dunya);
    const gorsel = { kimlik: "g1", blob: new Blob(["x"]), en: 1, boy: 1 };
    await hataBekle(depo.dunyaDegistir(dunya.kimlik, (d) => kartDegistir(d, "yok", { gorsel: "g1" }), [gorsel]), "KART_YOK");
    esit(await depo.gorselGetir("g1"), null);
  },

  "yalnızca kullanılmayan görseller temizleniyor": async (depo) => {
    const [bir, iki] = [ornekDunya("Bir"), ornekDunya("İki")];
    const kart = yeniKart({ tur: "karakter" });
    await depo.dunyaEkle(kartEkle(bir, kart));
    await depo.dunyaEkle(iki);
    const g = (kimlik) => ({ kimlik, blob: new Blob([kimlik]), en: 1, boy: 1 });
    await depo.dunyaDegistir(bir.kimlik, (d) => dunyaDuzenle(kartDegistir(d, kart.kimlik, { gorsel: "kart" }), { kapak: "kapak" }), [g("kart"), g("kapak"), g("sahipsiz")]);
    await depo.dunyaDegistir(iki.kimlik, (d) => d, [g("baskasi")]);
    await depo.gorselleriTemizle(bir.kimlik);
    const duran = async () => (await Promise.all(["kart", "kapak", "sahipsiz", "baskasi"].map(depo.gorselGetir))).map((x) => x?.kimlik ?? null);
    esit(await duran(), ["kart", "kapak", null, "baskasi"]);
    await depo.dunyaDegistir(bir.kimlik, (d) => kartSil(d, kart.kimlik));
    await depo.gorselleriTemizle(bir.kimlik);
    esit(await duran(), [null, "kapak", null, "baskasi"]);
    await depo.dunyaSil(bir.kimlik);
    esit(await duran(), [null, null, null, "baskasi"]);
  },

  "eski biçimdeki dünya eksik alanlarıyla açılıyor": async (depo) => {
    const { renk, arazi, kapak, ...eski } = ornekDunya("Eski");
    await depo.dunyaEkle(eski);
    esit((await depo.dunyaGetir(eski.kimlik)).renk, "yesim");
    esit((await depo.dunyalariListele())[0].kapak, null);
    esit((await depo.dunyaDegistir(eski.kimlik, (d) => d)).arazi.tohum, arazi.tohum);
  },

  "hatadan sonra depo çalışmaya devam ediyor": async (depo) => {
    await hataBekle(depo.dunyaDegistir("yok", (d) => d), "YOK");
    const dunya = ornekDunya();
    await depo.dunyaEkle(dunya);
    esit((await depo.dunyalariListele()).length, 1);
  },
};
