// Dünyaların saklandığı yer: tarayıcının IndexedDB'si.
//
// Ekranların kullanacağı işlevler, hepsi Promise döndürür:
//
//   dunyaEkle(dunya)              Yeni kurulan dünyayı kaydeder.
//   dunyaGetir(kimlik)            Dünyayı verir, yoksa null.
//   dunyalariListele()            Bütün dünyaları verir, en yeni başta.
//   dunyaDegistir(kimlik, islev)  Var olan dünyayı değiştirip kaydeder,
//                                 kaydedilen halini verir.
//   dunyaSil(kimlik)              Dünyayı kalıcı olarak siler.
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

// github.io'da aynı hesabın bütün projeleri tek adres sayılır, ad onlarla karışmamalı.
const VERITABANI = "evrenisty";
const VERITABANI_SURUMU = 1;
const MAGAZA = "dunyalar";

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

const tarayiciMagazasi = (magaza) => ({
  getir: (kimlik) => bekle(magaza.get(kimlik)),
  hepsi: () => bekle(magaza.getAll()),
  ekle: (dunya) => bekle(magaza.add(dunya)),
  yaz: (dunya) => bekle(magaza.put(dunya)),
  sil: (kimlik) => bekle(magaza.delete(kimlik)),
});

function bellekMagazasi() {
  const kayitlar = new Map();
  return {
    getir: async (kimlik) => structuredClone(kayitlar.get(kimlik)),
    hepsi: async () => structuredClone([...kayitlar.values()]),
    ekle: async (dunya) => {
      if (kayitlar.has(dunya.kimlik)) throw hata("BEKLENMEYEN");
      kayitlar.set(dunya.kimlik, structuredClone(dunya));
    },
    yaz: async (dunya) => void kayitlar.set(dunya.kimlik, structuredClone(dunya)),
    sil: async (kimlik) => void kayitlar.delete(kimlik),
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
      istek.onupgradeneeded = () => istek.result.createObjectStore(MAGAZA, { keyPath: "kimlik" });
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
      islem = vt.transaction(MAGAZA, kip);
      const bitti = new Promise((tamam, ret) => {
        islem.oncomplete = () => tamam();
        islem.onabort = () => ret(islem.error ?? new DOMException("İşlem iptal edildi.", "AbortError"));
      });
      bitti.catch(() => {}); // Hata aşağıda ele alınıyor.
      const sonuc = await is(tarayiciMagazasi(islem.objectStore(MAGAZA)));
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

    dunyaGetir: (kimlik) => yurut("readonly", async (magaza) => (await magaza.getir(kimlik)) ?? null),

    dunyalariListele: () => yurut("readonly", async (magaza) => {
      const dunyalar = await magaza.hepsi();
      return dunyalar.sort((a, b) => b.olusturma.localeCompare(a.olusturma));
    }),

    dunyaDegistir: (kimlik, islev) => yurut("readwrite", async (magaza) => {
      const dunya = await magaza.getir(kimlik);
      if (!dunya) throw hata("YOK");
      const { guncelleme } = dunya;
      const yeni = islev(dunya);
      if (yeni?.kimlik !== kimlik) {
        throw new TypeError("dunyaDegistir'e verilen işlev, aynı dünyanın yeni halini doğrudan döndürmeli.");
      }
      const kayit = { ...yeni, guncelleme: sonrakiAn(guncelleme) };
      await magaza.yaz(kayit);
      return kayit;
    }),

    dunyaSil: (kimlik) => yurut("readwrite", async (magaza) => {
      await magaza.sil(kimlik);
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
