// Sağdaki özellik paneli. Neye bakıyorsan onun ayrıntılarını gösterir:
// dünyanın kapağında dünyayı, bir kayıtta o kaydı düzenler.
//
//   panel.goster({ kart } | { dunya: true } | null)
//   panel.git("gorsel" | "ozellik:<kimlik>" | "bag:<kimlik>" | ...)   O bölüme gider

import { dunyaSil } from "../depo.js";
import { bagDegistir, bagEkle, bagSil, dunyaDuzenle, kartAdi, kartAra, kartBul, kartDegistir, kartinBaglari } from "../islem.js";
import { DUNYA_TURLERI, KART_TURLERI, RENKLER, SINIR, adiDuzelt } from "../sema.js";
import { birakmaAlani, dosyaSec } from "./gorsel-al.js";
import { ikon } from "./ikon.js";
import { gorselOgesi } from "./kapak-gorseli.js";
import { bildir, h, hataBildir, ikonDugme, neZaman, onayIste, yaziAlani } from "./ortak.js";

const bolum = (ad, ...icerik) => h("section", { class: "panel-bolum", dataset: { bolum: ad.anahtar } }, h("h3", {}, ad.yazi), icerik);

export function panelKur(baglam, { kapat }) {
  const { oturum } = baglam;
  const baslik = h("h2", {});
  const govde = h("div", { class: "panel-govde" });
  const oge = h("aside", { class: "panel", "aria-label": "Özellikler" },
    h("div", { class: "panel-ic" },
      h("header", { class: "panel-bas" }, baslik, ikonDugme("kapat", "Paneli kapat", { onclick: kapat })),
      govde));
  let konu = null; // { kart: kimlik } | { dunya: true }
  let imza = "";

  const kart = () => kartBul(oturum.dunya, konu.kart);
  const dene = (soz) => soz.catch(hataBildir);

  // Kaldırılan her şey bir süre geri alınabilir. geri: eski hali yerine koyan işlev.
  const kaldir = (mesaj, islev, geri) => dene(oturum.degistir(islev).then(() => {
    bildir(mesaj, { eylem: "Geri al", islev: () => dene(oturum.degistir(geri)) });
  }));
  const araya = (liste, sira, oge) => [...liste.slice(0, sira), oge, ...liste.slice(sira)];

  /* Görsel: hem kart hem dünya kapağı için */

  function gorselBolumu() {
    const k = konu.dunya ? null : kart();
    const kimlik = k ? k.gorsel : oturum.dunya.kapak;
    const gorseliKaldir = () => {
      if (!k) return kaldir("Kapak görseli kaldırıldı.", (d) => dunyaDuzenle(d, { kapak: null }), (d) => dunyaDuzenle(d, { kapak: kimlik }));
      const { odak } = kart();
      return kaldir("Görsel kaldırıldı.", (d) => kartDegistir(d, k.kimlik, { gorsel: null }), (d) => kartDegistir(d, k.kimlik, { gorsel: kimlik, odak }));
    };
    const koy = (dosya) => baglam.gorselKoy(k?.kimlik ?? null, dosya);
    const sec = () => dosyaSec().then(koy);
    let alan;
    if (!kimlik) {
      alan = h("button", { type: "button", class: "gorsel-ekle", dataset: { odak: "gorsel" }, onclick: sec }, ikon("gorsel"), h("span", {}, "Görsel seç", h("span", { class: "fareyle" }, " ya da buraya bırak")));
    } else {
      const resim = gorselOgesi(kimlik, null, { kucuk: true });
      alan = h("div", { class: "gorsel-on" }, resim);
      if (k) {
        // Odak: resim kırpıldığında ortada kalacak nokta
        const imlec = h("button", { type: "button", class: "odak-noktasi", dataset: { odak: "gorsel" }, "aria-label": "Görselin odağı. Ok tuşlarıyla taşı." });
        const yaz = ({ x, y }) => {
          imlec.style.left = `${x * 100}%`;
          imlec.style.top = `${y * 100}%`;
        };
        const tasi = (x, y) => {
          const odak = { x: Math.min(Math.max(x, 0), 1), y: Math.min(Math.max(y, 0), 1) };
          yaz(odak);
          oturum.yaz(k.kimlik, { odak });
        };
        yaz(k.odak);
        alan.append(imlec);
        alan.addEventListener("pointerdown", (olay) => {
          olay.preventDefault();
          imlec.focus({ preventScroll: true });
          alan.setPointerCapture(olay.pointerId);
          const surukle = (o) => {
            const r = resim.getBoundingClientRect();
            tasi((o.clientX - r.left) / r.width, (o.clientY - r.top) / r.height);
          };
          surukle(olay);
          alan.addEventListener("pointermove", surukle);
          const birak = () => alan.removeEventListener("pointermove", surukle);
          alan.addEventListener("pointerup", birak, { once: true });
          alan.addEventListener("pointercancel", birak, { once: true });
        });
        imlec.addEventListener("keydown", (olay) => {
          const [dx, dy] = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[olay.key] ?? [];
          if (dx === undefined) return;
          olay.preventDefault();
          const { odak } = kart();
          tasi(odak.x + dx * 0.04, odak.y + dy * 0.04);
        });
      }
    }
    birakmaAlani(alan, koy);
    return bolum({ anahtar: "gorsel", yazi: konu.dunya ? "Kapak görseli" : "Görsel" }, alan,
      kimlik && h("div", { class: "panel-eylemler" },
        h("button", { type: "button", class: "yazi-dugme", onclick: sec }, "Değiştir"),
        h("button", { type: "button", class: "yazi-dugme", onclick: gorseliKaldir }, "Kaldır")));
  }

  /* Kart */

  function ozellikBolumu(k) {
    const yaz = (kimlik, degisim) => {
      const ozellikler = kart().ozellikler.map((o) => (o.kimlik === kimlik ? { ...o, ...degisim } : o));
      oturum.yaz(k.kimlik, { ozellikler });
    };
    const ekle = async (ad) => {
      const yeni = { kimlik: crypto.randomUUID(), ad, deger: "" };
      await dene(oturum.degistir((d) => kartDegistir(d, k.kimlik, (x) => ({ ozellikler: [...x.ozellikler, yeni] }))));
      git(`ozellik:${yeni.kimlik}${ad ? "" : ":ad"}`);
    };
    const var_ = new Set(k.ozellikler.map((o) => o.ad.toLocaleLowerCase("tr")));
    const oneriler = KART_TURLERI[k.tur].ozellikler.filter((o) => !var_.has(o.toLocaleLowerCase("tr")));
    return bolum({ anahtar: "ozellik", yazi: "Özellikler" },
      h("ul", { class: "ozellikler" }, k.ozellikler.map((o) => h("li", {},
        h("input", { class: "yalin", value: o.ad, placeholder: "Ad", "aria-label": "Özelliğin adı", maxlength: SINIR.ozellikAdi, dataset: { odak: `ozellik:${o.kimlik}:ad` }, oninput: (e) => yaz(o.kimlik, { ad: e.target.value }) }),
        yaziAlani({ value: o.deger, placeholder: "Boş", "aria-label": o.ad || "Değer", maxlength: SINIR.ozellikDegeri, dataset: { odak: `ozellik:${o.kimlik}` }, onyaz: (deger) => yaz(o.kimlik, { deger }) }),
        ikonDugme("kapat", `${o.ad || "Özelliği"} kaldır`, {
          class: "satir-sil",
          onclick: () => {
            const sira = kart().ozellikler.findIndex((x) => x.kimlik === o.kimlik);
            const eski = kart().ozellikler[sira];
            const olmadan = (l) => l.filter((x) => x.kimlik !== o.kimlik);
            kaldir(`${eski.ad || "Özellik"} kaldırıldı.`,
              (d) => kartDegistir(d, k.kimlik, (x) => ({ ozellikler: olmadan(x.ozellikler) })),
              (d) => kartDegistir(d, k.kimlik, (x) => ({ ozellikler: araya(olmadan(x.ozellikler), sira, eski) })));
          },
        })))),
      h("div", { class: "oneriler", role: "group", "aria-label": "Özellik ekle" }, ikon("arti"), h("div", {},
        oneriler.map((ad) => h("button", { type: "button", onclick: () => ekle(ad) }, ad)),
        h("button", { type: "button", dataset: { odak: "ozellik" }, onclick: () => ekle("") }, oneriler.length || k.ozellikler.length ? "Başka" : "Özellik ekle"))));
  }

  function takmaAdBolumu(k) {
    const kur = (islev) => (d) => kartDegistir(d, k.kimlik, (x) => ({ takmaAdlar: islev(x.takmaAdlar) }));
    const girdi = h("input", { class: "yalin", placeholder: "Takma ad ekle", "aria-label": "Takma ad ekle", maxlength: SINIR.takmaAd, dataset: { odak: "takma-ad" } });
    const ekle = async () => {
      const ad = adiDuzelt(girdi.value);
      if (!ad) return;
      girdi.value = "";
      await dene(oturum.degistir(kur((l) => [...l, ad])));
      git("takma-ad");
    };
    girdi.addEventListener("keydown", (olay) => {
      if (olay.key === "Enter" && !olay.isComposing) {
        olay.preventDefault();
        ekle();
      }
    });
    girdi.addEventListener("change", ekle);
    return bolum({ anahtar: "takma-ad", yazi: "Takma adlar" },
      h("ul", { class: "takma-adlar" }, k.takmaAdlar.map((t, i) => h("li", {}, t, ikonDugme("kapat", `${t} takma adını kaldır`, {
        class: "satir-sil",
        onclick: () => kaldir(`${t} kaldırıldı.`, kur((l) => l.filter((x) => x !== t)), kur((l) => araya(l, i, t))),
      })))),
      girdi);
  }

  function bagBolumu(k) {
    const baglar = kartinBaglari(oturum.dunya, k.kimlik);
    const sonuclar = h("ul", { class: "bag-onerileri", id: "bag-onerileri", role: "listbox", hidden: true });
    const girdi = h("input", { class: "yalin", placeholder: "Kime ya da neye bağlı?", role: "combobox", "aria-label": "Bağ ekle", "aria-controls": "bag-onerileri", "aria-expanded": "false", autocomplete: "off", dataset: { odak: "bag" } });
    let secili = 0;
    let bulunan = [];
    const bagla = async (hedef) => {
      const yeni = { kimlik: crypto.randomUUID(), kaynak: k.kimlik, hedef: hedef.kimlik };
      await dene(oturum.degistir((d) => bagEkle(d, yeni)));
      git(`bag:${yeni.kimlik}`);
    };
    const oner = () => {
      const eldeki = new Set([k.kimlik, ...baglar.map((b) => b.kart.kimlik)]);
      bulunan = kartAra(oturum.dunya, girdi.value, 20).filter((x) => !eldeki.has(x.kimlik)).slice(0, 6);
      secili = Math.min(secili, Math.max(bulunan.length - 1, 0));
      const bos = adiDuzelt(girdi.value) && !bulunan.length;
      sonuclar.replaceChildren(...bulunan.map((x, i) => h("li", { role: "option", id: `bag-oneri-${i}`, "aria-selected": String(i === secili), onpointerdown: (e) => {
        e.preventDefault();
        bagla(x);
      } }, ikon(x.tur), h("span", {}, kartAdi(x)))), ...(bos ? [h("li", { class: "bos" }, "Böyle bir kayıt yok.")] : []));
      sonuclar.hidden = !bulunan.length && !bos;
      girdi.setAttribute("aria-expanded", String(!sonuclar.hidden));
      if (bulunan.length) girdi.setAttribute("aria-activedescendant", `bag-oneri-${secili}`);
      else girdi.removeAttribute("aria-activedescendant");
    };
    girdi.addEventListener("input", () => {
      secili = 0;
      oner();
    });
    girdi.addEventListener("keydown", (olay) => {
      const yon = { ArrowDown: 1, ArrowUp: -1 }[olay.key];
      if (yon && bulunan.length) {
        olay.preventDefault();
        secili = (secili + yon + bulunan.length) % bulunan.length;
        oner();
      } else if (olay.key === "Enter" && bulunan[secili]) {
        olay.preventDefault();
        bagla(bulunan[secili]);
      } else if (olay.key === "Escape" && girdi.value) {
        olay.stopPropagation();
        girdi.value = "";
        oner();
      }
    });
    girdi.addEventListener("blur", () => {
      sonuclar.hidden = true;
      girdi.setAttribute("aria-expanded", "false");
    });
    return bolum({ anahtar: "bag", yazi: "Bağlar" },
      h("ul", { class: "panel-baglar" }, baglar.map(({ bag, kart: oteki, alan }) => {
        let saat = 0;
        return h("li", {},
          h("a", { href: baglam.kartAdresi(oteki) }, ikon(oteki.tur), h("span", {}, kartAdi(oteki))),
          h("input", {
            class: "yalin", value: bag[alan] ?? "", maxlength: SINIR.etiket, dataset: { odak: `bag:${bag.kimlik}` },
            placeholder: alan === "etiket" ? "Nesi oluyor?" : bag.etiket ? `Onun gözünden: ${bag.etiket}` : "Nesi oluyor?",
            "aria-label": `${kartAdi(oteki)} nesi oluyor?`,
            oninput: (e) => {
              const deger = e.target.value;
              clearTimeout(saat);
              saat = setTimeout(() => dene(oturum.degistir((d) => bagDegistir(d, bag.kimlik, { [alan]: deger }))), 400);
            },
          }),
          ikonDugme("kapat", `${kartAdi(oteki)} bağını kaldır`, {
            class: "satir-sil",
            onclick: () => {
              const eski = oturum.dunya.baglar.find((b) => b.kimlik === bag.kimlik);
              kaldir(`${kartAdi(oteki)} bağı kaldırıldı.`, (d) => bagSil(d, bag.kimlik), (d) => bagEkle(d, eski));
            },
          }));
      })),
      h("div", { class: "bag-ekle" }, girdi, sonuclar));
  }

  const kartPaneli = (k) => [
    gorselBolumu(),
    ozellikBolumu(k),
    bagBolumu(k),
    takmaAdBolumu(k),
    h("footer", { class: "panel-son" },
      h("p", {}, `Son düzenleme ${neZaman(k.guncelleme)}`),
      h("button", { type: "button", class: "yazi-dugme tehlikeli", onclick: () => baglam.kartiSil(k.kimlik) }, "Kaydı sil")),
  ];

  /* Dünya */

  function dunyaPaneli() {
    const { dunya } = oturum;
    const ad = h("input", { class: "yalin panel-dunya-adi", value: dunya.ad, maxlength: SINIR.dunyaAdi, "aria-label": "Dünyanın adı", oninput: (e) => {
      if (adiDuzelt(e.target.value)) oturum.yaz("dunya", { ad: e.target.value });
    }, onblur: (e) => {
      e.target.value = oturum.dunya.ad;
    } });
    return [
      bolum({ anahtar: "ad", yazi: "Ad" }, ad),
      bolum({ anahtar: "aciklama", yazi: "Açıklama" }, yaziAlani({ value: dunya.aciklama, placeholder: "Nasıl bir yer?", "aria-label": "Açıklama", maxlength: SINIR.aciklama, dataset: { odak: "aciklama" }, onyaz: (v) => oturum.yaz("dunya", { aciklama: v }) })),
      bolum({ anahtar: "tur", yazi: "Tür" }, h("div", { class: "tur-secimi", onchange: (e) => oturum.yaz("dunya", { tur: e.target.value }) },
        Object.entries(DUNYA_TURLERI).map(([anahtar, tur]) => h("label", {}, h("input", { type: "radio", name: "panel-tur", value: anahtar, checked: dunya.tur === anahtar }), h("span", {}, tur.ad))))),
      bolum({ anahtar: "renk", yazi: "Renk" }, h("div", { class: "renk-secimi", onchange: (e) => oturum.yaz("dunya", { renk: e.target.value }) },
        Object.entries(RENKLER).map(([anahtar, renk]) => h("label", { title: renk.ad, style: { "--ornek": renk.hex } }, h("input", { type: "radio", name: "panel-renk", value: anahtar, checked: dunya.renk === anahtar, "aria-label": renk.ad }), h("span", {}))))),
      gorselBolumu(),
      !dunya.kapak && bolum({ anahtar: "arazi", yazi: "Arazi" }, h("button", { type: "button", class: "yazi-dugme", onclick: () => {
        const eski = oturum.dunya.arazi;
        const yeni = { tohum: crypto.getRandomValues(new Uint32Array(1))[0] };
        kaldir("Arazi yeniden şekillendi.", (d) => dunyaDuzenle(d, { arazi: yeni }), (d) => dunyaDuzenle(d, { arazi: eski }));
      } }, ikon("yenile"), "Yeniden şekillendir")),
      h("footer", { class: "panel-son" },
        h("p", {}, `Kuruluş ${neZaman(dunya.olusturma)}`),
        h("button", { type: "button", class: "yazi-dugme tehlikeli", onclick: () => onayIste({
          baslik: `“${oturum.dunya.ad}” silinsin mi?`,
          metin: "İçindeki her şeyle birlikte silinir. Bunu geri alamazsın.",
          eylem: "Dünyayı sil",
          islev: async () => {
            await oturum.bosalt();
            await dunyaSil(dunya.kimlik);
            location.replace("#/"); // Geri tuşu silinen dünyaya dönmesin.
          },
        }) }, "Dünyayı sil")),
    ].filter(Boolean);
  }

  /* Çizim */

  // Panelin yeniden kurulmasını gerektiren her şey. Yazılar buna dahil değil:
  // kullanıcı yazarken alanlar altından değişmez.
  function imzaAl() {
    if (!konu) return "";
    const { dunya } = oturum;
    if (konu.dunya) return JSON.stringify(["dunya", dunya.kapak]);
    const k = kart();
    if (!k) return "";
    return JSON.stringify([k.kimlik, k.gorsel, k.ozellikler.map((o) => o.kimlik), k.takmaAdlar, kartinBaglari(dunya, k.kimlik).map(({ bag, kart: x }) => [bag.kimlik, kartAdi(x)])]);
  }

  function ciz() {
    const yer = govde.scrollTop;
    const odak = govde.contains(document.activeElement) ? document.activeElement.dataset.odak : null;
    imza = imzaAl();
    if (!konu || (konu.kart && !kart())) {
      govde.replaceChildren();
      return;
    }
    baslik.textContent = konu.dunya ? "Dünya" : KART_TURLERI[kart().tur].ad;
    govde.replaceChildren(...(konu.dunya ? dunyaPaneli() : kartPaneli(kart())));
    govde.scrollTop = yer;
    if (odak) govde.querySelector(`[data-odak="${CSS.escape(odak)}"]`)?.focus({ preventScroll: true });
  }

  function git(yer) {
    if (!yer) return;
    const hedef = govde.querySelector(`[data-odak="${CSS.escape(yer)}"]`);
    (hedef?.closest(".panel-bolum") ?? govde.querySelector(`[data-bolum="${CSS.escape(yer.split(":")[0])}"]`))?.scrollIntoView({ block: "nearest" });
    hedef?.focus({ preventScroll: true });
  }

  return {
    oge,
    git,
    varMi: () => Boolean(konu),
    goster(yeni) {
      konu = yeni;
      govde.scrollTop = 0;
      ciz();
    },
    tazele() {
      if (imzaAl() !== imza) ciz();
    },
  };
}
