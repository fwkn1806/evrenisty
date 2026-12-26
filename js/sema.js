// SEMA.md'nin koddaki karşılığı. Yapıyı değiştirmeden önce SEMA.md'ye bak.

import { EvrenHatasi } from "./hata.js";
import { tohumla } from "./metin.js";

export const SURUM = 1;

export const SINIR = {
  dunyaAdi: 60,
  aciklama: 500,
  kartAdi: 80,
  ozet: 200,
  metin: 100_000,
  takmaAd: 60,
  ozellikAdi: 40,
  ozellikDegeri: 200,
  etiket: 60,
};

// Pigmentler: koyu zeminde okunan, doğal ve sakin renkler.
export const RENKLER = {
  kemik: { ad: "Kemik", hex: "#d6d1c4" },
  okra: { ad: "Okra", hex: "#c9a566" },
  nar: { ad: "Nar", hex: "#c98983" },
  murdum: { ad: "Mürdüm", hex: "#ab93b3" },
  civit: { ad: "Çivit", hex: "#92a8c4" },
  yesim: { ad: "Yeşim", hex: "#8bb3a0" },
  yosun: { ad: "Yosun", hex: "#a3b07c" },
};

export const DUNYA_TURLERI = {
  fantastik: { ad: "Fantastik", renk: "okra" },
  bilimkurgu: { ad: "Bilim kurgu", renk: "civit" },
  modern: { ad: "Modern", renk: "nar" },
  murim: { ad: "Murim", renk: "yesim" },
  bos: { ad: "Boş", renk: "kemik" },
};

export const KART_TURLERI = {
  karakter: {
    ad: "Karakter",
    cogul: "Karakterler",
    adsiz: "Adsız karakter",
    ozet: "Tek cümleyle kim?",
    ozellikler: ["Unvan", "Yaş", "Köken", "Amaç", "Zaaf"],
  },
  mekan: {
    ad: "Mekân",
    cogul: "Mekânlar",
    adsiz: "Adsız mekân",
    ozet: "Nasıl bir yer?",
    ozellikler: ["Bölge", "İklim", "Nüfus", "Yöneten"],
  },
  grup: {
    ad: "Organizasyon",
    cogul: "Organizasyonlar",
    adsiz: "Adsız organizasyon",
    ozet: "Onları ne bir arada tutuyor?",
    ozellikler: ["Merkez", "Kuruluş", "Amaç", "Düşman"],
  },
  esya: {
    ad: "Eşya",
    cogul: "Eşyalar",
    adsiz: "Adsız eşya",
    ozet: "Onu özel yapan ne?",
    ozellikler: ["Malzeme", "Yapan", "Yaş", "Bulunduğu yer"],
  },
  teknik: {
    ad: "Teknik",
    cogul: "Teknikler",
    adsiz: "Adsız teknik",
    ozet: "Ne yapar?",
    ozellikler: ["Kaynak", "Bedel", "Menzil", "Süre"],
  },
};

// Fazla boşlukları atar; "  Kuzey   Diyarı " -> "Kuzey Diyarı"
export function adiDuzelt(ad) {
  return String(ad ?? "").replace(/\s+/g, " ").trim();
}

const simdi = () => new Date().toISOString();

export function yeniDunya({ ad, tur, aciklama = "", renk, tohum }) {
  const temizAd = adiDuzelt(ad);
  if (!temizAd) throw new EvrenHatasi("AD_BOS", "Dünyanın adı boş olamaz.");
  if (temizAd.length > SINIR.dunyaAdi) {
    throw new EvrenHatasi("AD_UZUN", `Dünyanın adı en fazla ${SINIR.dunyaAdi} karakter olabilir.`);
  }
  if (!Object.hasOwn(DUNYA_TURLERI, tur)) throw new EvrenHatasi("TUR_YOK", "Bilinmeyen dünya türü.");

  const an = simdi();
  return {
    surum: SURUM,
    kimlik: crypto.randomUUID(),
    ad: temizAd,
    tur,
    aciklama: String(aciklama).trim().slice(0, SINIR.aciklama),
    renk: Object.hasOwn(RENKLER, renk ?? "") ? renk : DUNYA_TURLERI[tur].renk,
    arazi: { tohum: (tohum ?? tohumla(temizAd)) >>> 0 },
    kapak: null,
    olusturma: an,
    guncelleme: an,
    sonYedek: null,
    kartlar: [],
    baglar: [],
    gucSistemleri: [],
  };
}

export function yeniKart({ tur, ad = "" }) {
  if (!Object.hasOwn(KART_TURLERI, tur)) throw new EvrenHatasi("TUR_YOK", "Bilinmeyen kayıt türü.");
  const an = simdi();
  return {
    kimlik: crypto.randomUUID(),
    tur,
    ad: adiDuzelt(ad).slice(0, SINIR.kartAdi),
    ozet: "",
    metin: "",
    takmaAdlar: [],
    ozellikler: [],
    gorsel: null,
    odak: { x: 0.5, y: 0.5 },
    konum: null,
    eslesmeler: {},
    gucler: [],
    olusturma: an,
    guncelleme: an,
  };
}

// Eski bir kayıtta bulunmayan alanları varsayılanlarıyla doldurur.
// Var olan hiçbir değere dokunmaz.
export function tamamla(dunya) {
  const { kimlik, tur, olusturma, guncelleme } = dunya;
  return {
    renk: DUNYA_TURLERI[tur]?.renk ?? "kemik",
    arazi: { tohum: tohumla(dunya.ad ?? kimlik) },
    kapak: null,
    sonYedek: null,
    baglar: [],
    gucSistemleri: [],
    ...dunya,
    kartlar: (dunya.kartlar ?? []).map((kart) => ({
      ozet: "",
      metin: "",
      takmaAdlar: [],
      ozellikler: [],
      gorsel: null,
      odak: { x: 0.5, y: 0.5 },
      konum: null,
      eslesmeler: {},
      gucler: [],
      olusturma,
      guncelleme,
      ...kart,
    })),
  };
}
