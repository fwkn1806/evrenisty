// Dünyanın kapağı: üstte haritası, altta içindekiler.
// Mekânlar haritada kendi yerlerinde durur, fareyle taşınabilir.

import { kartAdi, kartDegistir, sonDuzenlenen, turdekiler } from "../islem.js";
import { KART_TURLERI } from "../sema.js";
import { HARITA_ENI, araziCiz, karadaYer } from "./arazi.js";
import { ikon } from "./ikon.js";
import { dunyaAyari, dunyaKapagi } from "./kapak-gorseli.js";
import { h, neZaman } from "./ortak.js";

const EN_COK_AD = 60;

export function kapakSayfasi(baglam) {
  const { oturum } = baglam;
  const zemin = h("div", { class: "harita-zemin" });
  const yerler = h("div", { class: "harita-yerler" });
  const ad = h("h1", {});
  const harita = h("div", { class: "harita" }, zemin, yerler, ad);
  const onsoz = h("div", { class: "onsoz" });
  const icindekiler = h("div", { class: "icindekiler" });
  const oge = h("div", { class: "kapak" }, harita, onsoz, icindekiler);
  const imzalar = {};
  const degisti = (anahtar, deger) => {
    const yeni = JSON.stringify(deger);
    if (imzalar[anahtar] === yeni) return false;
    imzalar[anahtar] = yeni;
    return true;
  };

  function zeminCiz() {
    const { dunya } = oturum;
    if (!degisti("zemin", [dunya.kapak, dunya.arazi, dunya.tur, dunya.renk])) return;
    const eski = zemin.lastElementChild;
    const yeni = dunyaKapagi(dunya, (t) => ({ olcek: (HARITA_ENI * t.clientHeight) / t.clientWidth }));
    zemin.append(yeni);
    if (eski) setTimeout(() => eski.remove(), 1100); // Yenisi üstünde belirirken altta dursun.
  }

  function yerleriCiz() {
    const { dunya } = oturum;
    const mekanlar = dunya.kapak ? [] : turdekiler(dunya, "mekan").filter((k) => k.konum);
    if (!degisti("yerler", mekanlar.map((k) => [k.kimlik, k.ad, k.konum]))) return;
    yerler.replaceChildren(...mekanlar.map((k) => {
      const a = h("a", { class: "harita-yer", href: baglam.kartAdresi(k), draggable: "false" }, h("span", {}, kartAdi(k)));
      const yerlestir = ({ x, y }) => {
        a.style.left = `${(x / HARITA_ENI + 0.5) * 100}%`;
        a.style.top = `calc(50% - ${(y / HARITA_ENI) * 100}cqw)`;
        a.classList.toggle("solda", x > HARITA_ENI * 0.3);
      };
      yerlestir(k.konum);
      let tasindi = false;
      a.addEventListener("pointerdown", (olay) => {
        if (olay.pointerType === "touch" || olay.button !== 0) return;
        const kutu = yerler.getBoundingClientRect();
        const bas = [olay.clientX, olay.clientY];
        let konum = null;
        tasindi = false;
        const surukle = (o) => {
          const [dx, dy] = [o.clientX - bas[0], o.clientY - bas[1]];
          if (!tasindi && Math.hypot(dx, dy) < 5) return;
          if (!tasindi) a.setPointerCapture(olay.pointerId);
          tasindi = true;
          a.classList.add("tasiniyor");
          const birim = HARITA_ENI / kutu.width;
          const [yx, yy] = [HARITA_ENI / 2 - 0.03, (kutu.height * birim) / 2 - 0.03];
          konum = {
            x: Math.min(Math.max(k.konum.x + dx * birim, -yx), yx),
            y: Math.min(Math.max(k.konum.y - dy * birim, -yy), yy),
          };
          yerlestir(konum);
        };
        const birak = () => {
          a.removeEventListener("pointermove", surukle);
          a.classList.remove("tasiniyor");
          if (konum) oturum.yaz(k.kimlik, { konum });
        };
        a.addEventListener("pointermove", surukle);
        a.addEventListener("pointerup", birak, { once: true });
        a.addEventListener("pointercancel", birak, { once: true });
      });
      a.addEventListener("click", (olay) => {
        if (tasindi) olay.preventDefault();
      });
      return a;
    }));
  }

  function onsozCiz() {
    const { dunya } = oturum;
    const son = sonDuzenlenen(dunya);
    if (!degisti("onsoz", [dunya.aciklama, son?.kimlik, son?.ad])) return;
    onsoz.replaceChildren(
      dunya.aciklama
        ? h("p", { class: "onsoz-metin" }, dunya.aciklama)
        : h("button", { type: "button", class: "onsoz-metin bos", onclick: () => baglam.paneliAc("aciklama") }, "Bu dünyayı birkaç cümleyle anlat"),
      ...(son ? [h("a", { class: "kaldigin-yer", href: baglam.kartAdresi(son) }, h("span", {}, "Kaldığın yer"), h("strong", {}, kartAdi(son)), h("span", {}, neZaman(son.guncelleme)))] : []));
  }

  function icindekileriCiz() {
    const { dunya } = oturum;
    if (!degisti("icindekiler", dunya.kartlar.map((k) => [k.kimlik, k.ad]))) return;
    icindekiler.replaceChildren(...Object.entries(KART_TURLERI).map(([tur, bilgi]) => {
      const kartlar = turdekiler(dunya, tur);
      const yeni = `Yeni ${bilgi.ad.toLocaleLowerCase("tr")}`;
      return h("section", { class: kartlar.length ? null : "bos" },
        h("div", { class: "icindekiler-bas" },
          h("h2", {}, h("a", { href: baglam.turAdresi(tur) }, bilgi.cogul), kartlar.length > 0 && h("small", {}, String(kartlar.length))),
          h("button", { type: "button", class: "ikon-dugme", "aria-label": yeni, title: yeni, onclick: () => baglam.yeniKart(tur) }, ikon("arti"))),
        h("div", { class: "icindekiler-adlar" },
          kartlar.slice(0, EN_COK_AD).map((k) => h("a", { href: baglam.kartAdresi(k) }, kartAdi(k))),
          kartlar.length > EN_COK_AD && h("a", { class: "hepsi", href: baglam.turAdresi(tur) }, `Hepsi (${kartlar.length})`),
          !kartlar.length && h("button", { type: "button", class: "yazi-dugme", onclick: () => baglam.yeniKart(tur) }, yeni)));
    }));
  }

  function ciz() {
    const { dunya } = oturum;
    ad.textContent = dunya.ad;
    ad.className = `harf harf-${dunya.tur}`;
    zeminCiz();
    yerleriCiz();
    onsozCiz();
    icindekileriCiz();
  }
  ciz();

  // Haritadan önce eklenmiş mekânlara bir yer bul.
  async function yersizleriYerlestir() {
    const yersiz = turdekiler(oturum.dunya, "mekan").filter((k) => !k.konum);
    if (!yersiz.length) return;
    const konumlar = new Map();
    for (const k of yersiz) konumlar.set(k.kimlik, await karadaYer(dunyaAyari(oturum.dunya)));
    await oturum.degistir((d) => yersiz.reduce((x, k) => {
      const eldeki = x.kartlar.find((y) => y.kimlik === k.kimlik);
      return eldeki && !eldeki.konum ? kartDegistir(x, k.kimlik, { konum: konumlar.get(k.kimlik) }, eldeki.guncelleme) : x;
    }, d));
  }

  return {
    baslik: "",
    oge,
    tazele: ciz,
    acilinca() {
      yersizleriYerlestir().catch((hata) => console.warn(hata));
      const tuval = zemin.querySelector("canvas");
      return tuval ? araziCiz(tuval, tuval.araziAyari()) : undefined;
    },
  };
}
