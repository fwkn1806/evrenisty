// Dünyanın kapağı: üstte haritası, altta içindekiler.
// Mekânlar haritada kendi yerlerinde durur, fareyle ya da Shift ve ok tuşlarıyla
// taşınabilir.

import { kartAdi, kartDegistir, sonDuzenlenen, turdekiler } from "../islem.js";
import { KART_TURLERI } from "../sema.js";
import { HARITA_BOYU, HARITA_ENI, araziCiz, haritaBirimi, karadaYer } from "./arazi.js";
import { ikon } from "./ikon.js";
import { dunyaAyari, dunyaKapagi } from "./kapak-gorseli.js";
import { h, neZaman, satirHarfi } from "./ortak.js";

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
    const yeni = dunyaKapagi(dunya, (t) => ({ olcek: haritaBirimi(t.clientWidth, t.clientHeight) * t.clientHeight }));
    zemin.append(yeni);
    if (eski) setTimeout(() => eski.remove(), 1100); // Yenisi üstünde belirirken altta dursun.
  }

  /* Haritadaki mekânlar */

  let isaretler = []; // Her biri: { oge, ad, konum }

  // Haritanın sınırları içinde kalan yer
  const sinirla = ({ x, y }) => {
    const [yx, yy] = [HARITA_ENI / 2 - 0.03, HARITA_BOYU / 2 - 0.03];
    return { x: Math.min(Math.max(x, -yx), yx), y: Math.min(Math.max(y, -yy), yy) };
  };
  const birim = () => haritaBirimi(yerler.clientWidth, yerler.clientHeight);
  function otur(m) {
    const { x, y } = sinirla(m.konum);
    m.x = yerler.clientWidth / 2 + x / birim();
    m.y = yerler.clientHeight / 2 - y / birim();
    m.oge.style.left = `${m.x}px`;
    m.oge.style.top = `${m.y}px`;
  }

  // Her adı, başka bir adın ya da dünyanın adının üstüne binmeyen ilk yana yazar.
  // Hiçbir yana sığmayan ad, üstüne gelinene kadar gizli durur.
  function dagit() {
    if (!yerler.clientWidth || !isaretler.length) return;
    const kutu = yerler.getBoundingClientRect();
    const aralik = document.createRange();
    aralik.selectNodeContents(ad);
    const dolu = [...aralik.getClientRects()].map((d) => [d.left - kutu.left, d.top - kutu.top, d.right - kutu.left, d.bottom - kutu.top]);
    for (const m of isaretler) {
      otur(m);
      [m.en, m.boy] = [m.ad.offsetWidth, m.ad.offsetHeight];
      m.kare = [m.x - 7, m.y - 7, m.x + 7, m.y + 7];
      dolu.push(m.kare);
    }
    for (const m of [...isaretler].sort((a, b) => a.y - b.y)) {
      const yanlar = [[11, -m.boy / 2], [-11 - m.en, -m.boy / 2], [-m.en / 2, -8 - m.boy], [-m.en / 2, 8]];
      const kutusu = ([dx, dy]) => [m.x + dx, m.y + dy, m.x + dx + m.en, m.y + dy + m.boy];
      const sigar = ([sol, ust, sag, alt]) => sol >= 4 && ust >= 4 && sag <= kutu.width - 4 && alt <= kutu.height - 4;
      const bos = (k) => dolu.every((d) => d === m.kare || k[0] >= d[2] || k[2] <= d[0] || k[1] >= d[3] || k[3] <= d[1]);
      const yan = yanlar.find((y) => sigar(kutusu(y)) && bos(kutusu(y)));
      if (yan) dolu.push(kutusu(yan));
      const [dx, dy] = yan ?? yanlar.find((y) => sigar(kutusu(y))) ?? yanlar[0];
      m.ad.style.translate = `${dx}px ${dy}px`;
      m.oge.classList.toggle("sigmadi", !yan);
    }
  }
  const boyutIzle = new ResizeObserver(dagit);
  boyutIzle.observe(yerler);
  document.fonts?.ready.then(dagit); // Yazı tipi gelince adların eni değişir.

  function isaretKur({ kimlik, ...k }) {
    const yazi = h("span", {}, kartAdi(k));
    const oge = h("a", { class: "harita-yer", href: baglam.kartAdresi({ kimlik }), draggable: "false", title: "Taşımak için sürükle" }, yazi);
    const m = { oge, ad: yazi, konum: k.konum };
    let tasindi = false;
    oge.addEventListener("pointerdown", (olay) => {
      if (olay.pointerType === "touch" || olay.button !== 0) return;
      const [bas, ilk] = [[olay.clientX, olay.clientY], sinirla(m.konum)];
      tasindi = false;
      const surukle = (o) => {
        const [dx, dy] = [o.clientX - bas[0], o.clientY - bas[1]];
        if (!tasindi) {
          if (Math.hypot(dx, dy) < 5) return;
          tasindi = true;
          oge.setPointerCapture(olay.pointerId);
          oge.classList.add("tasiniyor");
        }
        m.konum = sinirla({ x: ilk.x + dx * birim(), y: ilk.y - dy * birim() });
        otur(m);
      };
      const birak = () => {
        oge.removeEventListener("pointermove", surukle);
        oge.classList.remove("tasiniyor");
        if (tasindi) oturum.yaz(kimlik, { konum: m.konum });
      };
      oge.addEventListener("pointermove", surukle);
      oge.addEventListener("pointerup", birak, { once: true });
      oge.addEventListener("pointercancel", birak, { once: true });
    });
    oge.addEventListener("click", (olay) => {
      if (tasindi) olay.preventDefault();
      tasindi = false;
    });
    // Klavyeyle: Shift ve ok tuşları
    oge.addEventListener("keydown", (olay) => {
      const [dx, dy] = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[olay.key] ?? [];
      if (dx === undefined || !olay.shiftKey) return;
      olay.preventDefault();
      oturum.yaz(kimlik, { konum: sinirla({ x: m.konum.x + dx * 0.03, y: m.konum.y + dy * 0.03 }) });
    });
    return m;
  }

  function yerleriCiz() {
    const { dunya } = oturum;
    const mekanlar = dunya.kapak ? [] : turdekiler(dunya, "mekan").filter((k) => k.konum);
    if (degisti("yerler", mekanlar.map((k) => [k.kimlik, k.ad]))) {
      isaretler = mekanlar.map(isaretKur);
      yerler.replaceChildren(...isaretler.map((m) => m.oge));
    }
    mekanlar.forEach((k, i) => {
      isaretler[i].konum = k.konum;
    });
    dagit();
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
    ad.style.setProperty("--harf", satirHarfi(dunya.ad));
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
    const dolu = turdekiler(oturum.dunya, "mekan").map((k) => k.konum).filter(Boolean);
    const konumlar = new Map();
    for (const k of yersiz) {
      const konum = await karadaYer(dunyaAyari(oturum.dunya), { dolu });
      konumlar.set(k.kimlik, konum);
      dolu.push(konum);
    }
    await oturum.degistir((d) => yersiz.reduce((x, k) => {
      const eldeki = x.kartlar.find((y) => y.kimlik === k.kimlik);
      return eldeki && !eldeki.konum ? kartDegistir(x, k.kimlik, { konum: konumlar.get(k.kimlik) }, eldeki.guncelleme) : x;
    }, d));
  }

  return {
    baslik: "",
    oge,
    tazele: ciz,
    birak: () => boyutIzle.disconnect(),
    acilinca() {
      yersizleriYerlestir().catch((hata) => console.warn(hata));
      const tuval = zemin.querySelector("canvas");
      return tuval ? araziCiz(tuval, tuval.araziAyari()) : undefined;
    },
  };
}
