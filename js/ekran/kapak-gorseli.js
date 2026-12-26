// Görsellerin ekrandaki karşılığı: kayıttaki resim ya da yerine geçen çizim.

import { gorselGetir } from "../depo.js";
import { araziCiz } from "./arazi.js";
import { h } from "./ortak.js";

const adresler = new Map(); // Görsel kimliği -> Promise<{ adres, en, boy } | null>

export function gorselAdresi(kimlik) {
  if (!adresler.has(kimlik)) {
    const soz = gorselGetir(kimlik).then((g) => g && { adres: URL.createObjectURL(g.blob), en: g.en, boy: g.boy });
    soz.catch(() => adresler.delete(kimlik));
    adresler.set(kimlik, soz);
  }
  return adresler.get(kimlik);
}

// Yeni yüklenen görsel, kaydın bitmesini beklemeden gösterilsin.
export function gorselTanit({ kimlik, blob, en, boy }) {
  adresler.set(kimlik, Promise.resolve({ adres: URL.createObjectURL(blob), en, boy }));
}

export function gorselOgesi(kimlik, odak, ozellikler = {}) {
  const resim = h("img", { alt: "", decoding: "async", draggable: "false", ...ozellikler });
  if (odak) resim.style.objectPosition = `${odak.x * 100}% ${odak.y * 100}%`;
  gorselAdresi(kimlik).then((g) => {
    if (g) resim.src = g.adres;
    else resim.classList.add("kayip");
  }).catch(() => resim.classList.add("kayip"));
  return resim;
}

// Boyutu ancak sayfaya girince bilindiği için çizim, öğe görünür olunca başlar.
const izleyen = new ResizeObserver((kayitlar) => {
  for (const { target } of kayitlar) {
    if (!target.isConnected || !target.clientWidth) continue;
    clearTimeout(target.araziSaati);
    target.araziSaati = setTimeout(() => {
      if (target.isConnected) araziCiz(target, target.araziAyari());
    }, target.classList.contains("cizildi") ? 180 : 0);
  }
});

// ayar: (tuval) => araziCiz ayarı. Boyut değişince yeniden sorulur.
export function araziOgesi(ayar, ozellikler = {}) {
  const tuval = h("canvas", { "aria-hidden": "true", ...ozellikler, class: `arazi ${ozellikler.class ?? ""}` });
  tuval.araziAyari = () => ayar(tuval);
  izleyen.observe(tuval);
  return tuval;
}

export const dunyaAyari = (dunya) => ({ tohum: dunya.arazi.tohum, tur: dunya.tur, renk: dunya.renk });

// Dünyanın kapağı: kullanıcının resmi varsa o, yoksa kendi arazisi.
export function dunyaKapagi(dunya, ayar = () => ({})) {
  if (dunya.kapak) return gorselOgesi(dunya.kapak, null);
  return araziOgesi((tuval) => ({ ...dunyaAyari(dunya), ...ayar(tuval) }));
}
