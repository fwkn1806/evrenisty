// Bir dünyanın içindeki her değişiklik. Hepsi saf işlevdir: dünyayı alır,
// değiştirilmiş yeni bir dünya verir, verilene dokunmaz. Kaydetmek için
// depo.js'deki dunyaDegistir'e verilirler:
//
//   dunyaDegistir(kimlik, (d) => kartDegistir(d, kartKimligi, { ad: "Ahmet" }))

import { EvrenHatasi } from "./hata.js";
import { katla } from "./metin.js";
import { DUNYA_TURLERI, KART_TURLERI, RENKLER, SINIR, adiDuzelt } from "./sema.js";

const kes = (metin, sinir) => String(metin ?? "").slice(0, sinir);
const ara01 = (n) => Math.min(Math.max(Number(n) || 0, 0), 1);

function kartYok() {
  return new EvrenHatasi("KART_YOK", "Bu kayıt artık yok. Başka bir sekmede silinmiş olabilir.");
}

export const kartBul = (dunya, kimlik) => dunya.kartlar.find((k) => k.kimlik === kimlik) ?? null;

export const kartAdi = (kart) => kart.ad || KART_TURLERI[kart.tur].adsiz;

const siralama = new Intl.Collator("tr", { numeric: true, sensitivity: "base" });

// Adı olanlar alfabetik, adsızlar en sonda.
export function turdekiler(dunya, tur) {
  return dunya.kartlar
    .filter((k) => k.tur === tur)
    .sort((a, b) => Number(!a.ad) - Number(!b.ad) || siralama.compare(a.ad, b.ad));
}

export function sonDuzenlenen(dunya) {
  return dunya.kartlar.reduce((son, k) => (!son || k.guncelleme > son.guncelleme ? k : son), null);
}

/* Dünya */

const DUNYA_ALANLARI = {
  ad: (v) => {
    const ad = adiDuzelt(v).slice(0, SINIR.dunyaAdi);
    if (!ad) throw new EvrenHatasi("AD_BOS", "Dünyanın adı boş olamaz.");
    return ad;
  },
  aciklama: (v) => kes(v, SINIR.aciklama),
  tur: (v) => {
    if (!Object.hasOwn(DUNYA_TURLERI, v)) throw new EvrenHatasi("TUR_YOK", "Bilinmeyen dünya türü.");
    return v;
  },
  renk: (v) => {
    if (!Object.hasOwn(RENKLER, v)) throw new EvrenHatasi("RENK_YOK", "Bilinmeyen renk.");
    return v;
  },
  arazi: (v) => ({ tohum: Number(v.tohum) >>> 0 }),
  kapak: (v) => v ?? null,
};

function alanlariUygula(kurallar, degisim) {
  const sonuc = {};
  for (const [alan, deger] of Object.entries(degisim)) {
    if (!Object.hasOwn(kurallar, alan)) throw new TypeError(`Değiştirilemeyen alan: ${alan}`);
    sonuc[alan] = kurallar[alan](deger);
  }
  return sonuc;
}

export const dunyaDuzenle = (dunya, degisim) => ({ ...dunya, ...alanlariUygula(DUNYA_ALANLARI, degisim) });

/* Kart */

const KART_ALANLARI = {
  ad: (v) => kes(String(v ?? "").replace(/\s+/g, " "), SINIR.kartAdi),
  ozet: (v) => kes(String(v ?? "").replace(/\s+/g, " "), SINIR.ozet),
  metin: (v) => kes(v, SINIR.metin),
  takmaAdlar: (v) => {
    const gorulen = new Set();
    return v.map((t) => adiDuzelt(t).slice(0, SINIR.takmaAd)).filter((t) => {
      const anahtar = t.toLocaleLowerCase("tr");
      if (!t || gorulen.has(anahtar)) return false;
      gorulen.add(anahtar);
      return true;
    });
  },
  ozellikler: (v) => v.map(({ kimlik, ad, deger }) => ({
    kimlik,
    ad: kes(ad, SINIR.ozellikAdi),
    deger: kes(deger, SINIR.ozellikDegeri),
  })),
  gorsel: (v) => v ?? null,
  odak: (v) => ({ x: ara01(v.x), y: ara01(v.y) }),
  konum: (v) => (v ? { x: Number(v.x) || 0, y: Number(v.y) || 0 } : null),
};

export function kartEkle(dunya, kart) {
  if (kartBul(dunya, kart.kimlik)) return dunya;
  return { ...dunya, kartlar: [...dunya.kartlar, kart] };
}

// degisim: değişecek alanlar ya da kartı alıp değişecek alanları veren işlev.
export function kartDegistir(dunya, kimlik, degisim, an = new Date().toISOString()) {
  const kart = kartBul(dunya, kimlik);
  if (!kart) throw kartYok();
  const alanlar = alanlariUygula(KART_ALANLARI, typeof degisim === "function" ? degisim(kart) : degisim);
  const yeni = { ...kart, ...alanlar, guncelleme: an };
  return { ...dunya, kartlar: dunya.kartlar.map((k) => (k === kart ? yeni : k)) };
}

// Kartla birlikte ona giden ve ondan çıkan bağları, öteki kartların ona
// işaret eden eşleşmelerini de siler.
export function kartSil(dunya, kimlik) {
  if (!kartBul(dunya, kimlik)) return dunya;
  return {
    ...dunya,
    baglar: dunya.baglar.filter((b) => b.kaynak !== kimlik && b.hedef !== kimlik),
    kartlar: dunya.kartlar.filter((k) => k.kimlik !== kimlik).map((k) => {
      const kalan = Object.entries(k.eslesmeler).filter(([, hedef]) => hedef !== kimlik);
      return kalan.length === Object.keys(k.eslesmeler).length ? k : { ...k, eslesmeler: Object.fromEntries(kalan) };
    }),
  };
}

// Silmeyi geri almak için gereken her şey. kartSil'den önce alınır.
export function silmePaketi(dunya, kimlik) {
  return {
    kart: kartBul(dunya, kimlik),
    baglar: dunya.baglar.filter((b) => b.kaynak === kimlik || b.hedef === kimlik),
    eslesmeler: dunya.kartlar.flatMap((k) => (
      Object.entries(k.eslesmeler).filter(([, hedef]) => hedef === kimlik).map(([ad]) => [k.kimlik, ad])
    )),
  };
}

export function geriKoy(dunya, { kart, baglar, eslesmeler }) {
  const sonuc = kartEkle(dunya, kart);
  const var_ = (kimlik) => Boolean(kartBul(sonuc, kimlik));
  const eldekiler = new Set(sonuc.baglar.map((b) => b.kimlik));
  return {
    ...sonuc,
    baglar: [...sonuc.baglar, ...baglar.filter((b) => !eldekiler.has(b.kimlik) && var_(b.kaynak) && var_(b.hedef))],
    kartlar: sonuc.kartlar.map((k) => {
      const geri = eslesmeler.filter(([kimde]) => kimde === k.kimlik).map(([, ad]) => [ad, kart.kimlik]);
      return geri.length ? { ...k, eslesmeler: { ...k.eslesmeler, ...Object.fromEntries(geri) } } : k;
    }),
  };
}

// Hiç dokunulmamış kart: ekranlar bunu sessizce kaldırabilir.
export const kartBos = (dunya, kart) => Boolean(kart) && !kart.ad.trim() && !kart.ozet.trim() && !kart.metin.trim() && !kart.gorsel
  && !kart.takmaAdlar.length && !kart.ozellikler.some((o) => o.deger.trim())
  && !dunya.baglar.some((b) => b.kaynak === kart.kimlik || b.hedef === kart.kimlik);

/* Bağlar */

// etiket: kaynağın gözünden hedef ("ustası"). karsi: hedefin gözünden kaynak ("çırağı").
const BAG_ALANLARI = { etiket: (v) => kes(v, SINIR.etiket), karsi: (v) => kes(v, SINIR.etiket) };

export function bagEkle(dunya, { kimlik, kaynak, hedef, etiket = "", karsi = "" }) {
  if (kaynak === hedef) throw new EvrenHatasi("BAG_KENDINE", "Bir kayıt kendine bağlanamaz.");
  if (!kartBul(dunya, kaynak) || !kartBul(dunya, hedef)) throw kartYok();
  const bag = { kimlik, kaynak, hedef, ...alanlariUygula(BAG_ALANLARI, { etiket, karsi }) };
  return { ...dunya, baglar: [...dunya.baglar.filter((b) => b.kimlik !== kimlik), bag] };
}

export function bagDegistir(dunya, kimlik, degisim) {
  const alanlar = alanlariUygula(BAG_ALANLARI, degisim);
  return { ...dunya, baglar: dunya.baglar.map((b) => (b.kimlik === kimlik ? { ...b, ...alanlar } : b)) };
}

export const bagSil = (dunya, kimlik) => ({ ...dunya, baglar: dunya.baglar.filter((b) => b.kimlik !== kimlik) });

// Bir kartın iki yöndeki bağları: [{ bag, kart, alan, etiket, ters }]
//   kart    Öteki kart
//   alan    Bu kartın gözünden yazılan etiketin alanı: "etiket" ya da "karsi"
//   etiket  Gösterilecek yazı. Bu taraf boşsa öteki tarafın yazdığı, o zaman ters: true
export function kartinBaglari(dunya, kimlik) {
  return dunya.baglar.flatMap((bag) => {
    const giden = bag.kaynak === kimlik;
    if (!giden && bag.hedef !== kimlik) return [];
    const kart = kartBul(dunya, giden ? bag.hedef : bag.kaynak);
    if (!kart) return [];
    const [alan, oteki] = giden ? ["etiket", "karsi"] : ["karsi", "etiket"];
    return [{ bag, kart, alan, etiket: bag[alan] || bag[oteki] || "", ters: !bag[alan] && Boolean(bag[oteki]) }];
  });
}

/* Arama ve görseller */

// En iyi eşleşen başta: adın başı, adın içindeki bir kelimenin başı, adın içi,
// takma ad, özet, metin.
export function kartAra(dunya, sorgu, sinir = 30) {
  const s = katla(adiDuzelt(sorgu));
  if (!s) return [];
  const puanla = (kart) => {
    const ad = katla(kart.ad);
    if (ad.startsWith(s)) return 0;
    if (ad.includes(` ${s}`)) return 1;
    if (ad.includes(s)) return 2;
    if (kart.takmaAdlar.some((t) => katla(t).includes(s))) return 3;
    if (katla(kart.ozet).includes(s)) return 4;
    if (kart.ozellikler.some((o) => katla(o.deger).includes(s))) return 5;
    if (katla(kart.metin).includes(s)) return 6;
    return -1;
  };
  return dunya.kartlar
    .map((kart) => ({ kart, puan: puanla(kart) }))
    .filter(({ puan }) => puan >= 0)
    .sort((a, b) => a.puan - b.puan || siralama.compare(a.kart.ad, b.kart.ad))
    .slice(0, sinir)
    .map(({ kart }) => kart);
}

export function kullanilanGorseller(dunya) {
  return new Set([dunya.kapak, ...dunya.kartlar.map((k) => k.gorsel)].filter(Boolean));
}
