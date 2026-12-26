// Bir türdeki bütün kayıtlar. Her türün listesi kendi görselliğine göre kurulur:
// karakterler yan yana portreler, mekânlar üst üste manzaralar, organizasyonlar
// mühürlü bir defter, eşyalar bölmeli bir çekmece, teknikler fırça izleri.

import { kartAdi, kartinBaglari, turdekiler } from "../islem.js";
import { KART_TURLERI } from "../sema.js";
import { kartGorseli } from "./gorunum.js";
import { ikon } from "./ikon.js";
import { h } from "./ortak.js";

const ICERIK = {
  karakter: () => [],
  mekan: () => [],
  grup: (baglam, kart) => {
    const kadro = kartinBaglari(baglam.oturum.dunya, kart.kimlik).filter((b) => b.kart.tur === "karakter").map((b) => kartAdi(b.kart));
    return [h("span", { class: "liste-ek" }, kadro.length > 3 ? `${kadro.slice(0, 3).join(", ")} ve ${kadro.length - 3} kişi daha` : kadro.join(", "))];
  },
  esya: () => [],
  teknik: () => [],
};

export function listeSayfasi(baglam, tur) {
  const { oturum } = baglam;
  const bilgi = KART_TURLERI[tur];
  const liste = h("ol", { class: `liste liste-${tur}` });
  const sayi = h("span", { class: "liste-sayi" });
  const yeniYazisi = `Yeni ${bilgi.ad.toLocaleLowerCase("tr")}`;
  const oge = h("div", { class: "liste-sayfasi" },
    h("header", { class: "liste-bas" }, h("h1", {}, bilgi.cogul, sayi),
      h("button", { type: "button", class: "dugme sade", title: yeniYazisi, "aria-label": yeniYazisi, onclick: () => baglam.yeniKart(tur) }, ikon("arti"), h("span", {}, yeniYazisi))),
    liste);

  let imza = null;
  function ciz() {
    const { dunya } = oturum;
    const kartlar = turdekiler(dunya, tur);
    const yeni = JSON.stringify([dunya.renk, dunya.tur, dunya.arazi, kartlar.map((k) => [k.kimlik, k.ad, k.ozet, k.gorsel, k.odak, k.konum]), tur === "grup" ? dunya.baglar.length : 0]);
    if (yeni === imza) return;
    imza = yeni;
    sayi.textContent = kartlar.length || "";
    oge.classList.toggle("bos", !kartlar.length);
    if (!kartlar.length) {
      liste.replaceChildren(h("li", { class: "liste-bos" }, h("button", { type: "button", onclick: () => baglam.yeniKart(tur) }, h("span", {}, `İlk ${bilgi.ad.toLocaleLowerCase("tr")}`), ikon("arti"))));
      return;
    }
    liste.replaceChildren(...kartlar.map((kart) => {
      const gorsel = h("span", { class: "liste-gorsel" }, kartGorseli(dunya, kart, { genis: 1.6, kucuk: tur !== "mekan" }));
      if (kart.kimlik === baglam.oncekiKart) gorsel.style.viewTransitionName = "gorsel";
      return h("li", {}, h("a", {
        href: baglam.kartAdresi(kart),
        onclick: () => {
          for (const g of liste.querySelectorAll(".liste-gorsel")) g.style.viewTransitionName = "";
          gorsel.style.viewTransitionName = "gorsel";
        },
      },
      gorsel,
      h("span", { class: "liste-ad" }, kartAdi(kart)),
      kart.ozet && h("span", { class: "liste-ozet" }, kart.ozet),
      ICERIK[tur](baglam, kart)));
    }));
  }
  ciz();
  return { baslik: bilgi.cogul, oge, tazele: ciz };
}
