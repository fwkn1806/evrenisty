// SEMA.md'nin koddaki karşılığı. Yapıyı değiştirmeden önce SEMA.md'ye bak.

import { EvrenHatasi } from "./hata.js";

export const SURUM = 1;
export const AD_SINIRI = 60;
export const ACIKLAMA_SINIRI = 500;

export const DUNYA_TURLERI = {
  fantastik: { ad: "Fantastik", ipucu: "Büyü, krallıklar, yaratıklar" },
  modern: { ad: "Modern", ipucu: "Bugünün dünyası, senin kurallarınla" },
  murim: { ad: "Murim", ipucu: "Tarikatlar, qi, dövüş sanatları" },
  bos: { ad: "Boş", ipucu: "Hazır hiçbir şey yok" },
};

// Fazla boşlukları atar; "  Kuzey   Diyarı " -> "Kuzey Diyarı"
export function adiDuzelt(ad) {
  return String(ad ?? "").replace(/\s+/g, " ").trim();
}

export function yeniDunya({ ad, tur, aciklama = "" }) {
  const temizAd = adiDuzelt(ad);
  if (!temizAd) throw new EvrenHatasi("AD_BOS", "Dünyanın adı boş olamaz.");
  if (temizAd.length > AD_SINIRI) throw new EvrenHatasi("AD_UZUN", `Dünyanın adı en fazla ${AD_SINIRI} karakter olabilir.`);
  if (!Object.hasOwn(DUNYA_TURLERI, tur)) throw new EvrenHatasi("TUR_YOK", "Bilinmeyen dünya türü.");

  const simdi = new Date().toISOString();
  return {
    surum: SURUM,
    kimlik: crypto.randomUUID(),
    ad: temizAd,
    tur,
    aciklama: String(aciklama).trim().slice(0, ACIKLAMA_SINIRI),
    olusturma: simdi,
    guncelleme: simdi,
    sonYedek: null,
    kartlar: [],
    baglar: [],
    gucSistemleri: [],
  };
}
