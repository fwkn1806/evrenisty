// Tek bir kaydın sayfası. Yazı alanları her türde aynıdır, sayfanın düzeni
// türe göre değişir:
//
//   karakter   Boydan boya bir portre, yanında dosyası
//   mekan      Geniş bir manzara, altında yerin bilgileri
//   grup       Mührü, yazısı ve kadrosu
//   esya       Vitrinde duran bir nesne, etrafında özellikleri
//   teknik     Fırça iziyle çizilmiş bir hareket, özellikleri izin üstünde

import { kartAdi, kartBul, kartinBaglari } from "../islem.js";
import { sozcukSay } from "../metin.js";
import { KART_TURLERI, SINIR } from "../sema.js";
import { birakmaAlani, dosyaSec } from "./gorsel-al.js";
import { basHarf, izOgesi, kartGorseli, mekanArazisi } from "./gorunum.js";
import { ikon } from "./ikon.js";
import { muhur } from "./isaret.js";
import { gorselOgesi } from "./kapak-gorseli.js";
import { h, yaziAlani } from "./ortak.js";

const EN_COK_DURAK = 5; // Fırça izinin üstüne dizilen özellikler, kalanı yandaki cetvelde
const GORSEL_ADI = { karakter: "Portre ekle", mekan: "Manzara ekle", grup: "Arma ekle", esya: "Görsel ekle", teknik: "Görsel ekle" };

export function kartSayfasi(baglam, ilk) {
  const { oturum } = baglam;
  const { kimlik, tur } = ilk;
  const kart = () => kartBul(oturum.dunya, kimlik) ?? ilk;
  const parcalar = []; // Her biri: { imza(), ciz() }. İmzası değişen yeniden çizilir.

  function parca(oge, imza, ciz) {
    const p = { son: null, tazele() {
      const yeni = JSON.stringify(imza());
      if (yeni === p.son) return;
      p.son = yeni;
      ciz();
    } };
    parcalar.push(p);
    return oge;
  }

  /* Yazılar */

  const sonraki = (hedef) => (olay) => {
    if (olay.key !== "Enter" || olay.isComposing) return;
    olay.preventDefault();
    hedef().focus();
  };
  const metin = yaziAlani({
    class: "kart-metni",
    value: ilk.metin,
    placeholder: "Yazmaya başla",
    "aria-label": "Metin",
    maxlength: SINIR.metin,
    onyaz: (v) => oturum.yaz(kimlik, { metin: v }),
  });
  const ozet = yaziAlani({
    tekSatir: true,
    class: "kart-ozeti",
    value: ilk.ozet,
    placeholder: KART_TURLERI[tur].ozet,
    "aria-label": "Özet",
    maxlength: SINIR.ozet,
    onyaz: (v) => oturum.yaz(kimlik, { ozet: v }),
    onkeydown: sonraki(() => metin),
  });
  const adBoyu = (v) => {
    ad.classList.toggle("uzun", v.length > 26);
    ad.classList.toggle("cok-uzun", v.length > 48);
  };
  const ad = yaziAlani({
    tekSatir: true,
    class: "kart-adi",
    value: ilk.ad,
    placeholder: KART_TURLERI[tur].adsiz,
    "aria-label": "Ad",
    maxlength: SINIR.kartAdi,
    onyaz: (v) => {
      adBoyu(v);
      oturum.yaz(kimlik, { ad: v });
    },
    onkeydown: sonraki(() => ozet),
  });
  adBoyu(ilk.ad);
  const baslik = h("h1", {}, ad);
  const yazilar = { ad: [ad, "ad"], ozet: [ozet, "ozet"], metin: [metin, "metin"] };

  /* Özellikler */

  // bas, son: özelliklerin yalnızca bir bölümünü göstermek için. İlk bölüm boşsa
  // ekleme düğmesini gösterir, sonrakiler boşken görünmez.
  function olgular(sinif = "", { bas = 0, son, yerlestir } = {}) {
    const oge = h("dl", { class: `olgular ${sinif}` });
    return parca(oge, () => kart().ozellikler, () => {
      const ozellikler = kart().ozellikler.slice(bas, son);
      oge.hidden = bas > 0 && !ozellikler.length;
      oge.replaceChildren(...ozellikler.map((o) => h("div", { onclick: () => baglam.paneliAc(`ozellik:${o.kimlik}`) },
        h("dt", {}, o.ad || "Adsız"),
        h("dd", {}, h("button", { type: "button", class: o.deger ? null : "bos" }, o.deger || "Boş")))));
      if (!ozellikler.length) {
        oge.append(h("div", { class: "olgu-ekle" }, h("dt", { class: "gizli-metin" }, "Özellikler"), h("dd", {},
          h("button", { type: "button", class: "yazi-dugme", onclick: () => baglam.paneliAc("ozellik") }, ikon("arti"), "Özellik ekle"))));
      }
      yerlestir?.(oge);
    });
  }

  /* Bağlar */

  function baglar({ sinif = "", baslikYazisi = "Bağlar", ekle = "Bağ ekle", genis } = {}) {
    const liste = h("ul", {});
    const oge = h("section", { class: `baglar ${sinif}` },
      h("header", {}, h("h2", {}, baslikYazisi), h("button", { type: "button", class: "yazi-dugme", onclick: () => baglam.paneliAc("bag") }, ikon("arti"), h("span", { class: "gizli-metin" }, ekle))),
      liste);
    const eldeki = () => kartinBaglari(oturum.dunya, kimlik);
    return parca(oge, () => eldeki().map(({ kart: k, etiket, ters }) => [k.kimlik, k.ad, k.gorsel, k.odak, etiket, ters]), () => {
      const l = eldeki();
      oge.classList.toggle("bos", !l.length);
      liste.replaceChildren(...l.map(({ kart: k, etiket, ters }) => h("li", {}, h("a", { href: baglam.kartAdresi(k) },
        h("span", { class: `bag-gorsel tur-${k.tur}` }, kartGorseli(oturum.dunya, k, { genis: genis ?? 0.4, iz: { kil: 14, kalinlik: 0.16 } })),
        h("span", { class: "bag-ad" }, kartAdi(k)),
        h("span", { class: "bag-etiket" }, ters ? `Onun gözünden: ${etiket}` : etiket || KART_TURLERI[k.tur].ad)))));
    });
  }

  /* Ana görsel */

  const koy = (dosya) => baglam.gorselKoy(kimlik, dosya);
  function anaGorsel(sinif, bosken) {
    const oge = h("div", { class: `ana-gorsel ${sinif}` });
    birakmaAlani(oge, koy);
    return parca(oge, () => [kart().gorsel, tur === "karakter" || tur === "esya" ? kart().ad && basHarf(kart()) : 0, kart().konum], () => {
      const k = kart();
      oge.classList.toggle("gorselli", Boolean(k.gorsel));
      if (k.gorsel) {
        oge.replaceChildren(gorselOgesi(k.gorsel, k.odak), h("button", { type: "button", class: "gorsel-duzenle", "aria-label": "Görseli düzenle", onclick: () => baglam.paneliAc("gorsel") }));
      } else {
        oge.replaceChildren(bosken(k), h("button", { type: "button", class: "gorsel-cagri", onclick: () => dosyaSec().then(koy) }, ikon("gorsel"), GORSEL_ADI[tur]));
      }
    });
  }

  /* Düzenler */

  const DUZENLER = {
    karakter: () => h("article", { class: "kayit kisi" },
      anaGorsel("portre", (k) => h("span", { class: "dev-harf", "aria-hidden": "true" }, k.ad && basHarf(k))),
      h("div", { class: "yazi" }, baslik, ozet, olgular("cetvel"), metin, baglar())),

    mekan: () => h("article", { class: "kayit yer" },
      anaGorsel("manzara", (k) => h("div", { class: "yer-bakis" }, mekanArazisi(oturum.dunya, k, 1.15), h("span", { class: "nisan", "aria-hidden": "true" }))),
      olgular("serit-olgu"),
      h("div", { class: "yer-govde" },
        h("div", { class: "yer-bas" }, baslik, ozet, baglar({ baslikYazisi: "Burada", ekle: "Buraya bağ ekle" })),
        h("div", { class: "yazi" }, metin))),

    grup: () => h("article", { class: "kayit topluluk" },
      h("header", { class: "topluluk-bas" }, anaGorsel("arma", (k) => muhur(k.kimlik)), h("div", {}, baslik, ozet)),
      h("div", { class: "topluluk-govde" },
        h("div", { class: "yazi" }, metin),
        h("div", { class: "topluluk-yan" }, baglar({ sinif: "kadro", baslikYazisi: "Kadro", ekle: "Kadroya ekle" }), olgular("cetvel tek")))),

    esya: () => h("article", { class: "kayit nesne" },
      h("div", { class: "vitrin" },
        anaGorsel("nesne-gorsel", (k) => h("span", { class: "dev-harf", "aria-hidden": "true" }, k.ad && basHarf(k))),
        olgular("cagri")),
      h("div", { class: "yazi" }, baslik, ozet, metin, baglar())),

    teknik: () => {
      const akis = h("div", { class: "akis" });
      let duraklar = null;
      let liste = null;
      const yerlestir = () => {
        if (!duraklar || !liste) return;
        const l = [...liste.children].filter((x) => !x.classList.contains("olgu-ekle"));
        liste.style.setProperty("--durak", l.length);
        duraklar(Math.max(l.length, 1)).forEach((d, i) => {
          if (!l[i]) return;
          const altta = i % 2 === 1;
          const [iz, bos] = altta ? [d.alt, d.bosAlt] : [d.ust, d.bosUst];
          l[i].style.setProperty("--x", `${d.x * 100}%`);
          l[i].style.setProperty("--y", `${bos * 100}%`);
          l[i].style.setProperty("--uzan", `${Math.abs(bos - iz) * akis.clientHeight}px`);
          l[i].classList.toggle("altta", altta);
        });
      };
      akis.append(
        izOgesi(ilk, { kil: 60, kalinlik: 0.075, cizilince: (d) => {
          duraklar = d;
          yerlestir();
        } }),
        olgular("durak", { son: EN_COK_DURAK, yerlestir: (oge) => {
          liste = oge;
          yerlestir();
        } }));
      return h("article", { class: "kayit beceri" }, akis,
        h("div", { class: "beceri-govde" },
          h("div", { class: "yazi" }, baslik, ozet, metin),
          h("div", { class: "beceri-yan" }, baglar({ baslikYazisi: "Bilenler", ekle: "Bilen ekle" }), olgular("cetvel tek", { bas: EN_COK_DURAK }), anaGorsel("beceri-gorsel", () => h("span")))));
    },
  };

  const oge = DUZENLER[tur]();
  const tazele = () => parcalar.forEach((p) => p.tazele());
  tazele();

  return {
    get baslik() {
      return kartAdi(kart());
    },
    oge,
    tazele(olay) {
      const k = kart();
      // Başka sekmeden ya da panelden gelen değişiklik. Üstünde yazılan alana dokunma.
      for (const [alan, anahtar] of Object.values(yazilar)) {
        if (alan !== document.activeElement && alan.value !== k[anahtar]) {
          alan.value = k[anahtar];
          if (alan === ad) adBoyu(k.ad);
          alan.dispatchEvent(new Event("boy"));
        }
      }
      if (olay?.tur === "yazi" && olay.alanlar.includes("odak")) {
        const resim = oge.querySelector(".ana-gorsel > img");
        if (resim) resim.style.objectPosition = `${k.odak.x * 100}% ${k.odak.y * 100}%`;
      }
      tazele();
    },
    acilinca() {
      if (!ilk.ad && matchMedia("(hover: hover)").matches) ad.focus({ preventScroll: true });
    },
    odaklan() {
      metin.focus({ preventScroll: true });
      metin.setSelectionRange(metin.value.length, metin.value.length);
    },
    sayac: () => `${sozcukSay(metin.value).toLocaleString("tr")} sözcük`,
  };
}
