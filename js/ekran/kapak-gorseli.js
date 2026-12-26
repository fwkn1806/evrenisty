// Görsellerin ekrandaki karşılığı: kayıttaki resim ya da yerine geçen çizim.

import { gorselGetir } from "../depo.js";
import { araziCiz } from "./arazi.js";
import { gorununce, h } from "./ortak.js";

const adresler = new Map(); // Görsel kimliği -> Promise<{ buyuk, kucuk } | null>

function adresle({ blob, kucuk }) {
  const buyuk = URL.createObjectURL(blob);
  return { buyuk, kucuk: kucuk ? URL.createObjectURL(kucuk) : buyuk };
}

export function gorselAdresi(kimlik) {
  if (!adresler.has(kimlik)) {
    const soz = gorselGetir(kimlik).then((g) => g && adresle(g));
    soz.catch(() => adresler.delete(kimlik));
    adresler.set(kimlik, soz);
  }
  return adresler.get(kimlik);
}

// Yeni yüklenen görsel, kaydın bitmesini beklemeden gösterilsin.
export function gorselTanit(gorsel) {
  adresler.set(gorsel.kimlik, Promise.resolve(adresle(gorsel)));
}

// kucuk: listelerde ve küçük karelerde resmin hafif kopyası yeter.
export function gorselOgesi(kimlik, odak, { kucuk = false } = {}) {
  const resim = h("img", { alt: "", decoding: "async", draggable: "false" });
  if (odak) resim.style.objectPosition = `${odak.x * 100}% ${odak.y * 100}%`;
  gorselAdresi(kimlik).then((g) => {
    if (g) resim.src = kucuk ? g.kucuk : g.buyuk;
    else resim.classList.add("kayip");
  }).catch(() => resim.classList.add("kayip"));
  return resim;
}

function araziyiCiz(tuval) {
  clearTimeout(tuval.araziSaati);
  tuval.araziSaati = setTimeout(() => {
    if (tuval.isConnected) araziCiz(tuval, tuval.araziAyari());
  }, tuval.classList.contains("cizildi") ? 180 : 0); // Boyut değişirken her karede yeniden çizme.
}

// ayar: (tuval) => araziCiz ayarı. Boyut değişince yeniden sorulur.
export function araziOgesi(ayar) {
  const tuval = h("canvas", { "aria-hidden": "true", class: "arazi" });
  tuval.araziAyari = () => ayar(tuval);
  gorununce(tuval, araziyiCiz);
  return tuval;
}

export const dunyaAyari = (dunya) => ({ tohum: dunya.arazi.tohum, tur: dunya.tur, renk: dunya.renk });

// Dünyanın kapağı: kullanıcının resmi varsa o, yoksa kendi arazisi.
export function dunyaKapagi(dunya, ayar = () => ({})) {
  if (dunya.kapak) return gorselOgesi(dunya.kapak, null);
  return araziOgesi((tuval) => ({ ...dunyaAyari(dunya), ...ayar(tuval) }));
}
