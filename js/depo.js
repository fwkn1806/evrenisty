// Dünyaların saklandığı yer: tarayıcının IndexedDB'si.
//
// Ekranların kullanacağı işlevler, hepsi Promise döndürür:
//
//   dunyaEkle(dunya)              Yeni kurulan dünyayı kaydeder.
//   dunyaGetir(kimlik)            Dünyayı verir, yoksa null.
//   dunyalariListele()            Bütün dünyaları verir, en yeni başta.
//   dunyaDegistir(kimlik, islev, gorseller)
//                                 Var olan dünyayı değiştirip kaydeder, kaydedilen
//                                 halini verir. gorseller: aynı anda eklenecekler.
//   dunyaSil(kimlik)              Dünyayı görselleriyle birlikte kalıcı olarak siler.
//   gorselGetir(kimlik)           { kimlik, dunya, blob, kucuk, en, boy } ya da null.
//   gorselleriTemizle(kimlik)     Dünyada artık kullanılmayan görselleri siler.
//   kayitKalici()                 false ise tarayıcı kayda izin vermiyordur:
//                                 site çalışır ama dünyalar sayfa kapanınca gider.
//   kaliciSaklamaIste()           Tarayıcıdan bu sitenin verisini yer açmak için
//                                 silmemesini ister.
//
// Hatalar EvrenHatasi'dır, ekrana hataMesaji(hata) yazılır (js/hata.js).
// Kodlar: DOLU, KAPALI, ESKI, YOK, BEKLENMEYEN.
//
// dunyaDegistir'e dünyanın kendisi değil, onu değiştiren bir işlev verilir:
//
//   await dunyaDegistir(kimlik, (dunya) => ({ ...dunya, aciklama: "Yeni" }));
//
// İşlev her zaman dünyanın en son kaydedilmiş haliyle çalışır. Böylece aynı
// dünya iki sekmede açıkken birinin yaptığı değişiklik ötekini ezmez.
// İşlev async olamaz, dünyanın yeni halini doğrudan döndürmelidir.

import { EvrenHatasi } from "./hata.js";
import { kullanilanGorseller } from "./islem.js";
import { tamamla } from "./sema.js";

// github.io'da aynı hesabın bütün projeleri tek adres sayılır, ad onlarla karışmamalı.
const VERITABANI = "evrenisty";
const VERITABANI_SURUMU = 2; // 1: yalnızca dünyalar, 2: görseller eklendi
const DUNYALAR = "dunyalar";
const GORSELLER = "gorseller";

const MESAJLAR = {
  DOLU: "Tarayıcıda yer kalmadı. Kullanmadığın bir dünyayı sil ya da diskinde yer aç, sonra yeniden dene.",
  KAPALI: "Kayıtlı dünyalara ulaşılamıyor. Tarayıcın bu sitenin veri saklamasını engelliyor olabilir. İzin verip sayfayı yenile.",
  ESKI: "Sitenin daha yeni bir sürümü var. Sayfayı yenile.",
  YOK: "Bu dünya artık yok. Başka bir sekmede silinmiş olabilir.",
  BEKLENMEYEN: "Kayıt sırasında beklenmeyen bir sorun çıktı. Yeniden dene.",
};

const hata = (kod, neden) => new EvrenHatasi(kod, MESAJLAR[kod], neden);

function acilisHatasi(neden) {
  if (neden?.name === "VersionError") return hata("ESKI", neden);
  if (neden?.name === "QuotaExceededError") return hata("DOLU", neden);
  return hata("KAPALI", neden);
}

function islemHatasi(neden) {
  // Tarayıcıdan gelmeyen hatalar (YOK ya da verilen işlevin kendi hatası) aynen iletilir.
  if (!(neden instanceof DOMException)) return neden;
  return hata(neden.name === "QuotaExceededError" ? "DOLU" : "BEKLENMEYEN", neden);
}

const bekle = (istek) => new Promise((tamam, ret) => {
  istek.onsuccess = () => tamam(istek.result);
  istek.onerror = () => ret(istek.error);
});

// İki arka uç da aynı küçük arayüzü verir, geri kalan kod hangisi olduğunu bilmez.
const tarayiciMagazasi = (islem) => {
  const dunyalar = islem.objectStore(DUNYALAR);
  const gorseller = islem.objectStore(GORSELLER);
  return {
    getir: (kimlik) => bekle(dunyalar.get(kimlik)),
    hepsi: () => bekle(dunyalar.getAll()),
    ekle: (dunya) => bekle(dunyalar.add(dunya)),
    yaz: (dunya) => bekle(dunyalar.put(dunya)),
    sil: (kimlik) => bekle(dunyalar.delete(kimlik)),
    gorselGetir: (kimlik) => bekle(gorseller.get(kimlik)),
    gorselYaz: (gorsel) => bekle(gorseller.put(gorsel)),
    gorselSil: (kimlik) => bekle(gorseller.delete(kimlik)),
    gorselKimlikleri: (dunya) => bekle(gorseller.index("dunya").getAllKeys(dunya)),
  };
};

function bellekMagazasi() {
  const dunyalar = new Map();
  const gorseller = new Map();
  return {
    getir: async (kimlik) => structuredClone(dunyalar.get(kimlik)),
    hepsi: async () => structuredClone([...dunyalar.values()]),
    ekle: async (dunya) => {
      if (dunyalar.has(dunya.kimlik)) throw hata("BEKLENMEYEN");
      dunyalar.set(dunya.kimlik, structuredClone(dunya));
    },
    yaz: async (dunya) => void dunyalar.set(dunya.kimlik, structuredClone(dunya)),
    sil: async (kimlik) => void dunyalar.delete(kimlik),
    gorselGetir: async (kimlik) => gorseller.get(kimlik),
    gorselYaz: async (gorsel) => void gorseller.set(gorsel.kimlik, { ...gorsel }),
    gorselSil: async (kimlik) => void gorseller.delete(kimlik),
    gorselKimlikleri: async (dunya) => [...gorseller.values()].filter((g) => g.dunya === dunya).map((g) => g.kimlik),
  };
}

// Bilgisayarın saati geri alınsa bile her kaydın tarihi öncekinden yenidir.
const sonrakiAn = (onceki) => new Date(Math.max(Date.now(), Date.parse(onceki) + 1)).toISOString();

function tarayicininVeritabani() {
  try {
    return globalThis.indexedDB ?? null;
  } catch {
    return null; // Bazı gizlilik ayarları buna erişmeyi bile engelliyor.
  }
}

// Testler kendi adıyla ayrı bir depo kurar, kullanıcının dünyalarına dokunmaz.
export function depoKur(ad, veritabani = tarayicininVeritabani()) {
  let baglanti = null; // Açık ya da açılmakta olan bağlantı
  let bellek = null; // Yalnızca tarayıcı kayda hiç izin vermiyorsa
  let bellekSirasi = Promise.resolve();

  function baglan() {
    baglanti ??= new Promise((tamam, ret) => {
      const istek = veritabani.open(ad, VERITABANI_SURUMU);
      istek.onupgradeneeded = () => {
        const { result: vt } = istek;
        const eksik = (magaza) => !vt.objectStoreNames.contains(magaza);
        if (eksik(DUNYALAR)) vt.createObjectStore(DUNYALAR, { keyPath: "kimlik" });
        if (eksik(GORSELLER)) vt.createObjectStore(GORSELLER, { keyPath: "kimlik" }).createIndex("dunya", "dunya");
      };
      istek.onerror = () => ret(istek.error);
      istek.onsuccess = () => {
        const vt = istek.result;
        const birak = () => {
          baglanti = null;
        };
        // Başka bir sekmede sitenin yeni sürümü açılırsa ona yol ver.
        vt.onversionchange = () => {
          vt.close();
          birak();
        };
        // Kullanıcı site verisini temizlerse tarayıcı bağlantıyı kendisi kapatır.
        vt.onclose = birak;
        tamam(vt);
      };
    }).catch((neden) => {
      baglanti = null; // Sonraki deneme baştan başlasın.
      throw neden;
    });
    return baglanti;
  }

  // Bağlantıyı verir. Tarayıcı kayda izin vermiyorsa null verir ve belleğe geçer.
  async function ac() {
    if (bellek) return null;
    try {
      return await baglan();
    } catch (neden) {
      const izinYok = !veritabani || neden?.name === "SecurityError";
      if (!izinYok) throw acilisHatasi(neden);
      bellek ??= bellekMagazasi();
      return null;
    }
  }

  // Bir işi baştan sona tek parça yürütür: ya tamamı kaydedilir ya hiçbiri.
  async function yurut(kip, is) {
    const vt = await ac();
    if (!vt) {
      const sonuc = bellekSirasi.then(() => is(bellek));
      bellekSirasi = sonuc.catch(() => {});
      return sonuc;
    }

    let islem;
    try {
      islem = vt.transaction([DUNYALAR, GORSELLER], kip);
      const bitti = new Promise((tamam, ret) => {
        islem.oncomplete = () => tamam();
        islem.onabort = () => ret(islem.error ?? new DOMException("İşlem iptal edildi.", "AbortError"));
      });
      bitti.catch(() => {}); // Hata aşağıda ele alınıyor.
      const sonuc = await is(tarayiciMagazasi(islem));
      await bitti; // Yer kalmadıysa hata ancak burada belli olur.
      return sonuc;
    } catch (neden) {
      try {
        islem?.abort();
      } catch {
        // İşlem zaten bitmiş ya da iptal edilmiş.
      }
      throw islemHatasi(neden);
    }
  }

  return {
    dunyaEkle: (dunya) => yurut("readwrite", async (magaza) => {
      await magaza.ekle(dunya);
    }),

    dunyaGetir: (kimlik) => yurut("readonly", async (magaza) => {
      const dunya = await magaza.getir(kimlik);
      return dunya ? tamamla(dunya) : null;
    }),

    dunyalariListele: () => yurut("readonly", async (magaza) => {
      const dunyalar = await magaza.hepsi();
      return dunyalar.map(tamamla).sort((a, b) => b.olusturma.localeCompare(a.olusturma));
    }),

    dunyaDegistir: (kimlik, islev, gorseller = []) => yurut("readwrite", async (magaza) => {
      const kayitli = await magaza.getir(kimlik);
      if (!kayitli) throw hata("YOK");
      const { guncelleme } = kayitli;
      const yeni = islev(tamamla(kayitli));
      if (yeni?.kimlik !== kimlik) {
        throw new TypeError("dunyaDegistir'e verilen işlev, aynı dünyanın yeni halini doğrudan döndürmeli.");
      }
      const kayit = { ...yeni, guncelleme: sonrakiAn(guncelleme) };
      for (const gorsel of gorseller) await magaza.gorselYaz({ ...gorsel, dunya: kimlik });
      await magaza.yaz(kayit);
      return kayit;
    }),

    dunyaSil: (kimlik) => yurut("readwrite", async (magaza) => {
      for (const gorsel of await magaza.gorselKimlikleri(kimlik)) await magaza.gorselSil(gorsel);
      await magaza.sil(kimlik);
    }),

    gorselGetir: (kimlik) => yurut("readonly", async (magaza) => (await magaza.gorselGetir(kimlik)) ?? null),

    gorselleriTemizle: (kimlik) => yurut("readwrite", async (magaza) => {
      const dunya = await magaza.getir(kimlik);
      const kullanilan = dunya ? kullanilanGorseller(tamamla(dunya)) : new Set();
      for (const gorsel of await magaza.gorselKimlikleri(kimlik)) {
        if (!kullanilan.has(gorsel)) await magaza.gorselSil(gorsel);
      }
    }),

    kayitKalici: async () => (await ac()) !== null,
  };
}

export const {
  dunyaEkle,
  dunyaGetir,
  dunyalariListele,
  dunyaDegistir,
  dunyaSil,
  gorselGetir,
  gorselleriTemizle,
  kayitKalici,
} = depoKur(VERITABANI);

// Chrome ve Safari sormadan karar verir, Firefox kullanıcıya sorar. Bu yüzden
// yalnızca kullanıcı bir dünya kurduktan sonra çağrılmalı.
export async function kaliciSaklamaIste() {
  try {
    const depolama = globalThis.navigator?.storage;
    if (!depolama?.persist || (await depolama.persisted())) return;
    await depolama.persist();
  } catch {
    // İstek reddedilse de site çalışmaya devam eder.
  }
}
