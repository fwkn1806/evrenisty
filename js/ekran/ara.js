// Arama kutusu (Ctrl K): kayıtlara gider, bulunmayanı yeni kayıt olarak ekler.

import { kartAdi, kartAra, sonDuzenlenen, turdekiler } from "../islem.js";
import { KART_TURLERI, adiDuzelt } from "../sema.js";
import { ikon } from "./ikon.js";
import { h } from "./ortak.js";

let acik = null;

export function araAc(baglam) {
  if (acik) {
    acik.close();
    return;
  }
  const { oturum } = baglam;
  let secili = 0;
  let satirlar = [];

  const liste = h("ul", { class: "ara-liste", id: "ara-liste", role: "listbox", "aria-label": "Sonuçlar" });
  const girdi = h("input", { class: "yalin", placeholder: "Ara ya da ekle", role: "combobox", "aria-label": "Ara ya da ekle", "aria-expanded": "true", "aria-controls": "ara-liste", autocomplete: "off", spellcheck: "false" });
  const pencere = h("dialog", { class: "ara", "aria-label": "Ara ya da ekle", onclose: () => {
    acik = null;
    pencere.remove();
  }, onclick: (olay) => {
    if (olay.target === pencere) pencere.close();
  } }, h("div", { class: "ara-ic" }, h("label", { class: "ara-girdi" }, ikon("ara"), girdi), liste));

  function sonuclar() {
    const { dunya } = oturum;
    const sorgu = adiDuzelt(girdi.value);
    const git = (adres) => () => {
      location.hash = adres;
    };
    const ekle = (tur) => ({
      simge: sorgu ? tur : "arti",
      yeni: true,
      yazi: sorgu || `Yeni ${KART_TURLERI[tur].ad.toLocaleLowerCase("tr")}`,
      not: sorgu ? `Yeni ${KART_TURLERI[tur].ad.toLocaleLowerCase("tr")}` : "",
      is: () => baglam.yeniKart(tur, sorgu),
    });
    if (!sorgu) {
      const son = sonDuzenlenen(dunya);
      return [
        ...(son ? [{ simge: son.tur, yazi: kartAdi(son), not: "Kaldığın yer", is: git(baglam.kartAdresi(son)) }] : []),
        ...Object.entries(KART_TURLERI).filter(([tur]) => turdekiler(dunya, tur).length).map(([tur, b]) => ({ simge: tur, yazi: b.cogul, not: "", is: git(baglam.turAdresi(tur)) })),
        ...Object.keys(KART_TURLERI).map(ekle),
      ];
    }
    const bulunan = kartAra(dunya, sorgu, 9);
    const tamAdi = bulunan.some((k) => k.ad.toLocaleLowerCase("tr") === sorgu.toLocaleLowerCase("tr"));
    return [
      ...bulunan.map((k) => ({ simge: k.tur, yazi: kartAdi(k), not: k.ozet || KART_TURLERI[k.tur].ad, is: git(baglam.kartAdresi(k)) })),
      ...(tamAdi ? [] : Object.keys(KART_TURLERI).map(ekle)),
    ];
  }

  const calistir = (i) => {
    const satir = satirlar[i];
    if (!satir) return;
    pencere.close();
    satir.is();
  };

  function ciz() {
    satirlar = sonuclar();
    secili = Math.min(secili, satirlar.length - 1);
    liste.replaceChildren(...satirlar.map((s, i) => h("li", {
      role: "option",
      id: `ara-${i}`,
      class: s.yeni && i > 0 && !satirlar[i - 1].yeni ? "ilk-ekle" : null,
      "aria-selected": String(i === secili),
      onclick: () => calistir(i),
      onpointermove: () => sec(i),
    }, ikon(s.simge), h("span", { class: "ara-ad" }, s.yazi), h("span", { class: "ara-not" }, s.not))));
    girdi.setAttribute("aria-activedescendant", `ara-${secili}`);
  }
  function sec(i) {
    if (i === secili) return;
    liste.children[secili]?.setAttribute("aria-selected", "false");
    secili = i;
    liste.children[secili]?.setAttribute("aria-selected", "true");
    girdi.setAttribute("aria-activedescendant", `ara-${secili}`);
  }

  girdi.addEventListener("input", () => {
    secili = 0;
    ciz();
  });
  girdi.addEventListener("keydown", (olay) => {
    const yon = { ArrowDown: 1, ArrowUp: -1 }[olay.key];
    if (yon) {
      olay.preventDefault();
      sec((secili + yon + satirlar.length) % satirlar.length);
      liste.children[secili].scrollIntoView({ block: "nearest" });
    } else if (olay.key === "Enter" && !olay.isComposing) {
      olay.preventDefault();
      calistir(secili);
    }
  });

  acik = pencere;
  document.body.append(pencere);
  ciz();
  pencere.showModal();
  girdi.focus();
}
