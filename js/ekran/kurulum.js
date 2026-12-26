// Dünya kurma ekranı. Adı yazdıkça dünyanın arazisi oluşur.

import { dunyaEkle, kaliciSaklamaIste } from "../depo.js";
import { hataMesaji } from "../hata.js";
import { tohumla } from "../metin.js";
import { DUNYA_TURLERI, RENKLER, SINIR, adiDuzelt, yeniDunya } from "../sema.js";
import { canliArazi } from "./arazi.js";
import { h, ikonDugme, marka, pigment, yaziAlani } from "./ortak.js";
import { hatirla } from "./tercih.js";

const BOYLAR = [104, 92, 80, 70, 60, 52, 44, 38, 32];

export function kurulumEkrani({ ilk = false } = {}) {
  const secim = { tur: "fantastik", renk: DUNYA_TURLERI.fantastik.renk, renkSecildi: false, deneme: 0 };
  let arazi = null;

  const tuval = h("canvas", { class: "arazi", "aria-hidden": "true" });
  const hataYeri = h("p", { class: "hata-yazisi", id: "ad-hata", role: "alert" });
  const ad = yaziAlani({
    tekSatir: true,
    class: "harf harf-fantastik",
    placeholder: "Dünyanın adı",
    "aria-label": "Dünyanın adı",
    "aria-describedby": "ad-hata",
    maxlength: SINIR.dunyaAdi,
    autofocus: true,
    onyaz: () => {
      hataYeri.textContent = "";
      ad.removeAttribute("aria-invalid");
      adiSigdir();
      clearTimeout(adSaati);
      adSaati = setTimeout(sekillendir, 140);
    },
  });
  let adSaati = 0;

  // Uzun adlar iki satıra sığana kadar küçülür.
  function adiSigdir() {
    const en = ad.clientWidth;
    if (!en) return;
    for (const boy of BOYLAR) {
      if (boy > en * 0.13 && boy !== BOYLAR.at(-1)) continue;
      ad.style.setProperty("--ad-boyu", `${boy}px`);
      ad.style.height = "auto";
      if (ad.scrollHeight <= boy * (1.14 * 2 + 0.22) + 8 && ad.scrollWidth <= en + 1) break;
    }
    ad.style.height = CSS.supports("field-sizing", "content") ? "" : `${ad.scrollHeight}px`;
  }

  const tohum = () => {
    const metin = adiDuzelt(ad.value).toLocaleLowerCase("tr") || "evrenisty";
    return tohumla(secim.deneme ? `${metin}#${secim.deneme}` : metin);
  };
  const sekillendir = () => arazi?.ayarla({ tohum: tohum(), tur: secim.tur, renk: secim.renk });

  const renkler = h("div", { class: "renk-secimi" }, Object.entries(RENKLER).map(([anahtar, renk]) => (
    h("label", { title: renk.ad, style: { "--ornek": renk.hex } },
      h("input", { type: "radio", name: "renk", value: anahtar, checked: anahtar === secim.renk, "aria-label": renk.ad }),
      h("span", {})))));

  function renkSec(renk) {
    secim.renk = renk;
    form.style.setProperty("--pigment", RENKLER[renk].hex);
    renkler.querySelector(`[value=${renk}]`).checked = true;
  }
  renkler.addEventListener("change", (olay) => {
    secim.renkSecildi = true;
    renkSec(olay.target.value);
    sekillendir();
  });

  const turler = h("div", { class: "tur-secimi" }, Object.entries(DUNYA_TURLERI).map(([anahtar, tur]) => (
    h("label", {},
      h("input", { type: "radio", name: "tur", value: anahtar, checked: anahtar === secim.tur }),
      h("span", {}, tur.ad)))));
  turler.addEventListener("change", (olay) => {
    ad.classList.replace(`harf-${secim.tur}`, `harf-${olay.target.value}`);
    secim.tur = olay.target.value;
    if (!secim.renkSecildi) renkSec(DUNYA_TURLERI[secim.tur].renk);
    adiSigdir();
    sekillendir();
  });

  const aciklama = yaziAlani({ class: "aciklama-alani", id: "aciklama", placeholder: "Nasıl bir yer?", maxlength: SINIR.aciklama });
  const dugme = h("button", { type: "submit", class: "dugme" }, "Dünyayı kur");
  const kayitHatasi = h("p", { class: "hata-yazisi", role: "alert" });

  let kaydediliyor = false;
  const form = h("form", { class: "kurulum", novalidate: true, style: pigment(secim.renk) },
    h("header", { class: "ust-serit" },
      marka(),
      !ilk && h("a", { class: "yazi-dugme", href: "#/" }, "Vazgeç")),
    h("div", { class: "kurulum-sahne" },
      tuval,
      ikonDugme("yenile", "Araziyi yeniden şekillendir", {
        class: "yeniden",
        onclick: () => {
          secim.deneme += 1;
          sekillendir();
        },
      }),
      h("div", { class: "kurulum-ad" }, h("h1", { class: "gizli-metin" }, "Yeni bir dünya kur"), ad, hataYeri)),
    h("div", { class: "lejant" },
      h("fieldset", {}, h("legend", {}, "Tür"), turler),
      h("fieldset", {}, h("legend", {}, "Renk"), renkler),
      h("div", {}, h("label", { class: "alan-adi", for: "aciklama" }, "Açıklama"), aciklama),
      h("div", { class: "lejant-son" }, kayitHatasi, dugme)));

  form.addEventListener("submit", async (olay) => {
    olay.preventDefault();
    if (kaydediliyor) return;
    kayitHatasi.textContent = "";
    if (!adiDuzelt(ad.value)) {
      hataYeri.textContent = "Dünyana bir ad yaz.";
      ad.setAttribute("aria-invalid", "true");
      ad.focus();
      return;
    }
    kaydediliyor = true;
    dugme.setAttribute("aria-disabled", "true");
    try {
      const dunya = yeniDunya({ ad: ad.value, tur: secim.tur, renk: secim.renk, aciklama: aciklama.value, tohum: tohum() });
      await dunyaEkle(dunya);
      kaliciSaklamaIste(); // Cevabı beklemeye gerek yok.
      hatirla("son-dunya", dunya.kimlik);
      tuval.style.viewTransitionName = "kapak";
      location.hash = `#/dunya/${dunya.kimlik}`;
    } catch (hata) {
      console.error(hata);
      kayitHatasi.textContent = `Dünya kaydedilemedi, yazdıkların duruyor. ${hataMesaji(hata)}`;
      kaydediliyor = false;
      dugme.removeAttribute("aria-disabled");
    }
  });
  // Ad alanında Enter formu gönderir.
  ad.addEventListener("keydown", (olay) => {
    if (olay.key === "Enter" && !olay.isComposing) form.requestSubmit();
  });

  const pencereBoyu = new ResizeObserver(adiSigdir);
  return {
    baslik: "Yeni dünya - evrenisty",
    parca: h("main", {}, form),
    acilinca() {
      arazi = canliArazi(tuval, { tohum: tohum(), tur: secim.tur, renk: secim.renk });
      pencereBoyu.observe(form);
      document.fonts?.ready.then(adiSigdir);
      if (matchMedia("(hover: hover)").matches) ad.focus();
    },
    birak() {
      clearTimeout(adSaati);
      pencereBoyu.disconnect();
      arazi?.birak();
    },
  };
}
