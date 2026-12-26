// Bir kaydın listelerde ve bağlarda nasıl göründüğü. Görseli yoksa türüne göre
// kendi işareti: karakter ve eşyada baş harf, mekânda haritadaki yeri,
// organizasyonda mührü, teknikte fırça izi.

import { kartAdi } from "../islem.js";
import { katla } from "../metin.js";
import { izCiz, muhur } from "./isaret.js";
import { araziOgesi, dunyaAyari, gorselOgesi } from "./kapak-gorseli.js";
import { h } from "./ortak.js";

export const basHarf = (kart) => (Array.from(kartAdi(kart))[0] ?? "").toLocaleUpperCase("tr");

// Mekânın haritadaki yerine yakından bakış. genis: görüntünün eni, arazi biriminde.
export const mekanArazisi = (dunya, kart, genis = 1) => araziOgesi((tuval) => ({
  ...dunyaAyari(dunya),
  merkez: kart.konum ?? { x: 0, y: 0 },
  olcek: (genis * tuval.clientHeight) / tuval.clientWidth,
}));

const izIzleyen = new ResizeObserver((kayitlar) => {
  for (const { target } of kayitlar) if (target.clientWidth) target.izYaz();
});
// Fırça izi tuvali. cizilince(duraklar) iz her çizildiğinde çağrılır.
export function izOgesi(kart, { cizilince, ...secenek } = {}) {
  const tuval = h("canvas", { class: "iz", "aria-hidden": "true" });
  tuval.izYaz = () => {
    const k = Math.min(devicePixelRatio || 1, 2);
    tuval.width = Math.round(tuval.clientWidth * k);
    tuval.height = Math.round(tuval.clientHeight * k);
    const duraklar = izCiz(tuval, kart.kimlik, getComputedStyle(tuval).color, secenek);
    cizilince?.(duraklar);
  };
  izIzleyen.observe(tuval);
  return tuval;
}

export function kartGorseli(dunya, kart, { genis = 1, iz } = {}) {
  if (kart.gorsel) return gorselOgesi(kart.gorsel, kart.odak);
  if (kart.tur === "mekan") return mekanArazisi(dunya, kart, genis);
  if (kart.tur === "grup") return muhur(kart.kimlik);
  if (kart.tur === "teknik") return izOgesi(kart, iz ?? { kil: 26, kalinlik: 0.11 });
  return h("span", { class: "bas-harf", "aria-hidden": "true" }, basHarf(kart));
}

// Harfe göre gruplamada kullanılan sade baş harf
export const sadeBasHarf = (kart) => katla(basHarf(kart)).toUpperCase();
