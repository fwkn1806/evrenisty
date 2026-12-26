// Giriş ekranı: dünya kurma formu ve dünya listesi.

import { dunyaEkle, dunyalariListele, kaliciSaklamaIste } from "../depo.js";
import { hataMesaji } from "../hata.js";
import { DUNYA_TURLERI, adiDuzelt, yeniDunya } from "../sema.js";
import { yildizlar } from "../takimyildiz.js";
import { sablon } from "./ortak.js";
import { takimyildizCiz } from "./takimyildiz.js";

const ORNEK_AD = "evrenisty";

function dunyaSatiri(dunya) {
  const li = document.createElement("li");
  const a = document.createElement("a");
  a.href = `#/dunya/${dunya.kimlik}`;
  a.dataset.tur = dunya.tur;

  const ad = document.createElement("span");
  ad.className = "satir-ad";
  ad.textContent = dunya.ad;
  const tur = document.createElement("span");
  tur.className = "satir-tur";
  tur.textContent = DUNYA_TURLERI[dunya.tur].ad;

  a.append(takimyildizCiz(dunya.ad, { arkaplan: false }), ad, tur);
  li.append(a);
  return li;
}

export async function girisEkrani() {
  const dunyalar = await dunyalariListele();
  const parca = sablon("giris");
  const form = parca.querySelector("form");
  const levha = parca.querySelector(".levha");
  const adHatasi = parca.querySelector("#ad-hata");
  const turler = parca.querySelector(".turler");

  Object.entries(DUNYA_TURLERI).forEach(([anahtar, tur], i) => {
    const etiket = document.createElement("label");
    etiket.dataset.tur = anahtar;
    const girdi = document.createElement("input");
    girdi.type = "radio";
    girdi.name = "tur";
    girdi.value = anahtar;
    girdi.checked = i === 0;
    const ad = document.createElement("span");
    ad.className = "tur-ad";
    ad.textContent = tur.ad;
    const ipucu = document.createElement("span");
    ipucu.className = "tur-ipucu";
    ipucu.textContent = tur.ipucu;
    etiket.append(girdi, ad, ipucu);
    turler.append(etiket);
  });

  let oncekiAd = "";
  const ciz = () => {
    const ad = adiDuzelt(form.elements.ad.value);
    const uzatildi = ad.startsWith(oncekiAd);
    levha.replaceChildren(takimyildizCiz(ad || ORNEK_AD, {
      yeniBaslangic: ad && uzatildi ? yildizlar(oncekiAd).length : Infinity,
    }));
    levha.classList.toggle("ornek", !ad);
    levha.dataset.tur = form.elements.tur.value;
    oncekiAd = ad;
  };

  form.elements.ad.addEventListener("input", () => {
    if (adiDuzelt(form.elements.ad.value)) {
      adHatasi.textContent = "";
      form.elements.ad.removeAttribute("aria-invalid");
    }
    ciz();
  });
  turler.addEventListener("change", () => {
    levha.dataset.tur = form.elements.tur.value;
  });

  const dugme = form.querySelector(".dugme");
  const kayitHatasi = parca.querySelector(".kayit-hatasi");
  let kaydediliyor = false;

  form.addEventListener("submit", async (olay) => {
    olay.preventDefault();
    if (kaydediliyor) return;
    kayitHatasi.textContent = "";
    if (!adiDuzelt(form.elements.ad.value)) {
      adHatasi.textContent = "Dünyana bir ad yaz.";
      form.elements.ad.setAttribute("aria-invalid", "true");
      form.elements.ad.focus();
      return;
    }
    kaydediliyor = true;
    dugme.setAttribute("aria-disabled", "true");
    try {
      const dunya = yeniDunya({
        ad: form.elements.ad.value,
        tur: form.elements.tur.value,
        aciklama: form.elements.aciklama.value,
      });
      await dunyaEkle(dunya);
      kaliciSaklamaIste(); // Cevabı beklemeye gerek yok.
      location.hash = `#/dunya/${dunya.kimlik}`;
    } catch (hata) {
      console.error(hata);
      kayitHatasi.textContent = `Dünya kaydedilemedi, yazdıkların duruyor. ${hataMesaji(hata)}`;
      kaydediliyor = false;
      dugme.removeAttribute("aria-disabled");
    }
  });

  ciz();
  if (dunyalar.length) {
    parca.querySelector(".dunyalar").hidden = false;
    parca.querySelector(".dunya-listesi").append(...dunyalar.map(dunyaSatiri));
  }
  return { parca, baslik: "evrenisty" };
}
