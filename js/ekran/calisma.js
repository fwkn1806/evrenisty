// Bir dünyanın çalışma alanı: sol menü, ortada sayfa, sağda özellik paneli.
// Dünyanın içinde gezerken bu iskelet yerinde kalır, yalnızca sayfa değişir.

import { hataMesaji } from "../hata.js";
import { dunyaDuzenle, geriKoy, kartAdi, kartBos, kartBul, kartDegistir, kartEkle, kartSil, silmePaketi, turdekiler } from "../islem.js";
import { KART_TURLERI, yeniKart } from "../sema.js";
import { araAc } from "./ara.js";
import { karadaYer } from "./arazi.js";
import { gorselAl } from "./gorsel-al.js";
import { ikon } from "./ikon.js";
import { dunyaAyari, gorselTanit } from "./kapak-gorseli.js";
import { kapakSayfasi } from "./kapak.js";
import { listeSayfasi } from "./liste.js";
import { bildir, h, hataBildir, ikonDugme, kisayol, kisayolMu, pigment } from "./ortak.js";
import { oturumAc } from "./oturum.js";
import { panelKur } from "./panel.js";
import { kartSayfasi } from "./sayfa.js";
import { hatirla, hatirlanan } from "./tercih.js";

const dar = matchMedia("(max-width: 62rem)");

export async function calismaEkrani(kimlik, ilkAlt) {
  const oturum = await oturumAc(kimlik);
  if (!oturum) return null;
  hatirla("son-dunya", kimlik);

  const kok = `#/dunya/${kimlik}`;
  let alt = ilkAlt;
  let sayfa = null;

  const baglam = {
    oturum,
    oncekiKart: null, // Az önce çıkılan kayıt: listeye dönünce geçiş ondan başlar.
    turAdresi: (tur) => `${kok}/${tur}`,
    kartAdresi: (kart) => `${kok}/kart/${kart.kimlik}`,
    paneliAc: (bolum) => {
      panelDurumu(true);
      panel.git(bolum);
    },
    async yeniKart(tur, ad = "") {
      const kart = yeniKart({ tur, ad });
      if (tur === "mekan") {
        const dolu = turdekiler(oturum.dunya, "mekan").map((k) => k.konum).filter(Boolean);
        kart.konum = await karadaYer(dunyaAyari(oturum.dunya), { dolu });
      }
      try {
        await oturum.degistir((d) => kartEkle(d, kart));
        location.hash = baglam.kartAdresi(kart);
      } catch (hata) {
        hataBildir(hata);
      }
      return kart;
    },
    // kimlik: görselin konacağı kart, null ise dünyanın kapağı
    async gorselKoy(kart, dosya) {
      if (!dosya) return;
      try {
        const gorsel = await gorselAl(dosya);
        gorselTanit(gorsel);
        await oturum.degistir((d) => (kart
          ? kartDegistir(d, kart, { gorsel: gorsel.kimlik, odak: { x: 0.5, y: 0.5 } })
          : dunyaDuzenle(d, { kapak: gorsel.kimlik })), [gorsel]);
      } catch (hata) {
        hataBildir(hata);
      }
    },
    async kartiSil(silinen) {
      const paket = silmePaketi(oturum.dunya, silinen);
      if (!paket.kart) return;
      const { tur } = paket.kart;
      try {
        await oturum.degistir((d) => kartSil(d, silinen));
      } catch (hata) {
        hataBildir(hata);
        return;
      }
      if (alt[0] === "kart" && alt[1] === silinen) location.hash = baglam.turAdresi(tur);
      bildir(`${kartAdi(paket.kart)} silindi.`, {
        eylem: "Geri al",
        sure: 10000,
        islev: () => oturum.degistir((d) => geriKoy(d, paket)).then(() => {
          location.hash = baglam.kartAdresi(paket.kart);
        }, hataBildir),
      });
    },
  };

  /* Sol menü */

  const kapali = new Set(hatirlanan(`menu-kapali:${kimlik}`, []));
  const dunyaAdi = h("a", { href: kok });
  const kapakBagi = h("a", { class: "menu-satir", href: kok, title: "Dünyanın kapağı" }, ikon("dunya"), h("span", {}, "Kapak"));
  const menuGovde = h("div", { class: "menu-govde" });
  const menu = h("nav", { class: "menu", "aria-label": "Dünyanın içindekiler" },
    h("div", { class: "menu-bas" },
      h("a", { class: "ikon-dugme", href: "#/", "aria-label": "Dünyaların", title: "Dünyaların" }, ikon("kutuphane")),
      dunyaAdi),
    h("button", { type: "button", class: "menu-satir menu-ara", title: `Ara ya da ekle (${kisayol("K")})`, onclick: () => araAc(baglam) },
      ikon("ara"), h("span", {}, "Ara ya da ekle"), h("kbd", {}, kisayol("K"))),
    kapakBagi,
    menuGovde,
    h("button", { type: "button", class: "menu-satir menu-dugmesi", onclick: () => menuDurumu(dar.matches ? false : undefined) }, ikon("sol"), h("span", {}, "Menüyü daralt"), h("kbd", {}, kisayol("B"))));

  function menuCiz() {
    const { dunya } = oturum;
    dunyaAdi.textContent = dunya.ad;
    dunyaAdi.className = `menu-dunya harf harf-${dunya.tur}`;
    const odakli = menuGovde.contains(document.activeElement) ? document.activeElement.getAttribute("href") : null;
    const kaydirma = menuGovde.scrollTop;
    menuGovde.replaceChildren(...Object.entries(KART_TURLERI).map(([tur, bilgi]) => {
      const kartlar = turdekiler(dunya, tur);
      const acik = !kapali.has(tur);
      const liste = h("ul", { id: `menu-${tur}`, hidden: !acik }, kartlar.map((kart) => (
        h("li", {}, h("a", { href: baglam.kartAdresi(kart), dataset: { kart: kart.kimlik } }, kartAdi(kart))))));
      return h("section", { class: "menu-bolum", dataset: { tur } },
        h("div", { class: "menu-baslik" },
          h("a", { class: "menu-satir", href: baglam.turAdresi(tur), title: bilgi.cogul },
            ikon(tur), h("span", {}, bilgi.cogul), kartlar.length > 0 && h("small", {}, String(kartlar.length))),
          kartlar.length > 0 && ikonDugme("asagi", acik ? `${bilgi.cogul} listesini kapat` : `${bilgi.cogul} listesini aç`, {
            class: "menu-ac",
            "aria-expanded": String(acik),
            "aria-controls": `menu-${tur}`,
            onclick: () => {
              if (kapali.has(tur)) kapali.delete(tur);
              else kapali.add(tur);
              hatirla(`menu-kapali:${kimlik}`, [...kapali]);
              menuCiz();
            },
          }),
          ikonDugme("arti", `Yeni ${bilgi.ad.toLocaleLowerCase("tr")}`, { onclick: () => baglam.yeniKart(tur) })),
        liste);
    }));
    menuGovde.scrollTop = kaydirma;
    menuyuIsaretle();
    if (odakli) menuGovde.querySelector(`[href="${CSS.escape(odakli)}"]`)?.focus();
  }

  function menuyuIsaretle() {
    const burasi = [kok, ...alt].join("/");
    for (const a of menu.querySelectorAll("a[href]")) {
      const secili = a !== dunyaAdi && a.getAttribute("href") === burasi;
      if (secili) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    }
  }

  /* Üst şerit */

  const konum = h("div", { class: "konum" });
  const durum = h("div", { class: "durum" });
  const odakDugmesi = ikonDugme("odak", "Tam ekran yaz", { title: `Tam ekran yaz (${kisayol("E")})`, onclick: () => odakModu(true) });
  const panelDugmesi = ikonDugme("sag", "Özellikler", { title: `Özellikler (${kisayol("I")})`, "aria-expanded": "false", onclick: () => panelDurumu() });
  const serit = h("header", { class: "serit" },
    ikonDugme("menu", "Menüyü aç", { class: "menu-ac-mobil", onclick: () => menuDurumu(true) }),
    konum, durum, odakDugmesi, panelDugmesi);

  // Dünyanın adı yalnızca menü daraltılmışken görünür, açıkken menüde zaten yazıyor.
  const konumDunya = h("a", { class: "konum-dunya", href: kok });
  function konumYaz(kart) {
    konumDunya.textContent = oturum.dunya.ad;
    konum.replaceChildren(...(alt.length ? [konumDunya] : []),
      ...(kart ? [h("a", { href: baglam.turAdresi(kart.tur) }, KART_TURLERI[kart.tur].cogul)] : []));
  }

  let durumSaati = 0;
  let sonHata = null;
  function durumYaz() {
    clearTimeout(durumSaati);
    durum.classList.remove("soluyor");
    if (oturum.durum === "hata") {
      const silinmis = oturum.hata.kod === "YOK"; // Dünya bellekte hâlâ duruyor.
      durum.replaceChildren(h("span", { class: "hata-yazisi", role: "alert", title: hataMesaji(oturum.hata) }, "Kaydedilemedi"),
        h("button", { type: "button", class: "yazi-dugme", onclick: () => (silinmis ? oturum.geriGetir().catch(hataBildir) : oturum.bosalt()) }, silinmis ? "Dünyayı geri getir" : "Yeniden dene"));
      if (sonHata !== oturum.hata.kod) bildir(`Yazdıkların kaydedilemedi, ekranda duruyor. ${hataMesaji(oturum.hata)}`, { sure: 12000 });
      sonHata = oturum.hata.kod;
      return;
    }
    if (oturum.durum === "kayitli") {
      sonHata = null;
      durum.replaceChildren("Kaydedildi");
      durumSaati = setTimeout(() => durum.classList.add("soluyor"), 1400);
    } else {
      durumSaati = setTimeout(() => durum.replaceChildren("Kaydediliyor"), durum.textContent ? 0 : 250);
    }
  }

  /* Açılıp kapanan parçalar */

  const sayfaYeri = h("div", { class: "sayfa-yeri", tabindex: "-1" });
  const panel = panelKur(baglam, { kapat: () => panelDurumu(false) });
  const govde = h("div", { class: "calisma" },
    menu,
    h("div", { class: "perde", onclick: () => {
      menuDurumu(false);
      panelDurumu(false);
    } }),
    h("main", { class: "orta" }, serit, sayfaYeri),
    panel.oge,
    h("div", { class: "odak-cikis" },
      h("span", { class: "odak-sayac" }),
      h("button", { type: "button", class: "yazi-dugme", onclick: () => odakModu(false) }, "Çık", h("kbd", { class: "fareyle" }, "Esc"))));

  function menuDurumu(acik = !govde.classList.contains(dar.matches ? "menu-ustte" : "menu-acik")) {
    if (dar.matches) {
      govde.classList.toggle("menu-ustte", acik);
      if (acik) menu.querySelector("a, button")?.focus();
      return;
    }
    govde.classList.toggle("menu-acik", acik);
    hatirla("menu", acik);
    const dugme = menu.querySelector(".menu-dugmesi");
    dugme.setAttribute("aria-label", acik ? "Menüyü daralt" : "Menüyü genişlet");
    dugme.title = acik ? "" : `Menüyü genişlet (${kisayol("B")})`;
  }

  // kendiliginden: panel sayfa değiştiği için açılıp kapanıyor, kullanıcının tercihi sayılmaz.
  function panelDurumu(acik = !govde.classList.contains("panel-acik"), kendiliginden = false) {
    if (acik && !panel.varMi()) return;
    if (govde.classList.contains("panel-acik") === acik) return;
    if (!acik && panel.oge.contains(document.activeElement)) panelDugmesi.focus();
    govde.classList.toggle("panel-acik", acik);
    panelDugmesi.setAttribute("aria-expanded", String(acik));
    if (!dar.matches && !kendiliginden) hatirla("panel", acik);
  }

  const sayac = govde.querySelector(".odak-sayac");
  function odakModu(acik) {
    if (acik && !sayfa.odaklan) return;
    if (govde.classList.contains("odak") === acik) return;
    govde.classList.toggle("odak", acik);
    if (acik) {
      document.documentElement.requestFullscreen?.().catch(() => {}); // İzin yoksa pencere içinde sürer.
      sayac.textContent = sayfa.sayac();
      sayfa.odaklan();
    } else if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }
  const tamEkranDegisti = () => {
    if (!document.fullscreenElement) odakModu(false);
  };

  /* Sayfalar */

  function sayfaKur() {
    const { dunya } = oturum;
    if (alt[0] === "kart") {
      const kart = kartBul(dunya, alt[1]);
      if (kart) return kartSayfasi(baglam, kart);
      return {
        baslik: "Bulunamadı",
        oge: h("div", { class: "durum-ekrani" }, h("h1", {}, "Bu kayıt bulunamadı"), h("p", {}, "Silinmiş olabilir."),
          h("div", {}, h("a", { class: "dugme sade", href: kok }, "Dünyanın kapağına dön"))),
      };
    }
    if (Object.hasOwn(KART_TURLERI, alt[0] ?? "")) return listeSayfasi(baglam, alt[0]);
    return kapakSayfasi(baglam);
  }

  function sayfayiYerlestir() {
    sayfa?.birak?.();
    sayfa = sayfaKur();
    sayfaYeri.replaceChildren(sayfa.oge);
    sayfaYeri.scrollTop = 0;
    const kart = alt[0] === "kart" ? kartBul(oturum.dunya, alt[1]) : null;
    konumYaz(kart);
    odakDugmesi.hidden = !sayfa.odaklan;
    panel.goster(kart ? { kart: kart.kimlik } : alt.length ? null : { dunya: true });
    panelDugmesi.hidden = !panel.varMi();
    panelDurumu(panel.varMi() && !dar.matches && hatirlanan("panel", false), true);
    govde.classList.remove("menu-ustte");
    menuyuIsaretle();
  }

  const baslik = () => `${sayfa.baslik ? `${sayfa.baslik} - ` : ""}${oturum.dunya.ad} - evrenisty`;

  async function git(yeniAlt) {
    const onceki = alt;
    baglam.oncekiKart = onceki[0] === "kart" ? onceki[1] : null;
    odakModu(false);
    alt = yeniAlt;
    // Hiç dokunulmadan bırakılan yeni kayıt geride kalmasın.
    if (onceki[0] === "kart" && kartBos(oturum.dunya, kartBul(oturum.dunya, onceki[1]))) {
      oturum.degistir((d) => (kartBos(d, kartBul(d, onceki[1])) ? kartSil(d, onceki[1]) : d)).catch(() => {});
    } else oturum.bosalt();
    const degis = async () => {
      sayfayiYerlestir();
      await Promise.race([sayfa.acilinca?.(), new Promise((tamam) => setTimeout(tamam, 250))]);
    };
    if (document.startViewTransition && !document.hidden) await document.startViewTransition(degis).updateCallbackDone.catch(() => {});
    else await degis();
    if (!sayfaYeri.contains(document.activeElement) && !menu.contains(document.activeElement)) sayfaYeri.focus({ preventScroll: true });
    return baslik();
  }

  oturum.dinle((olay) => {
    if (olay.tur === "durum") {
      durumYaz();
      return;
    }
    const { dunya } = oturum;
    if (olay.tur === "yazi" && olay.kimlik !== "dunya") {
      if (olay.alanlar.includes("ad")) {
        // Yazarken satır yerinden oynamasın; sıralama kayıttan sonra yapılır.
        const satir = menuGovde.querySelector(`[data-kart="${olay.kimlik}"]`);
        const kart = kartBul(dunya, olay.kimlik);
        if (satir && kart) satir.textContent = kartAdi(kart);
      }
    } else {
      renkVer();
      if (olay.tur !== "kayit" || !sayfaYeri.contains(document.activeElement)) menuCiz();
      konumDunya.textContent = dunya.ad;
    }
    sayfa?.tazele?.(olay);
    panel.tazele(olay);
    if (govde.classList.contains("odak")) sayac.textContent = sayfa.sayac();
    document.title = baslik();
  });

  // Sayfanın kökünde durur ki pencereler ve bildirimler de dünyanın rengini alsın.
  function renkVer() {
    document.documentElement.style.setProperty("--pigment", pigment(oturum.dunya.renk)["--pigment"]);
  }

  /* Klavye ve pencere */

  function tus(olay) {
    if (olay.defaultPrevented) return;
    const isler = { k: () => araAc(baglam), b: () => menuDurumu(), i: () => panelDurumu(), e: () => odakModu(!govde.classList.contains("odak")) };
    for (const [harf, is] of Object.entries(isler)) {
      if (kisayolMu(olay, harf)) {
        olay.preventDefault();
        is();
        return;
      }
    }
    if (olay.key === "Escape" && !document.querySelector("dialog[open]")) {
      if (govde.classList.contains("odak")) odakModu(false);
      else if (govde.classList.contains("menu-ustte")) menuDurumu(false);
      else if (dar.matches) panelDurumu(false);
    }
  }
  const gizlendi = () => {
    if (document.hidden) oturum.bosalt();
  };
  const cikiliyor = (olay) => {
    if (!oturum.kaydedilmemis) return;
    oturum.bosalt();
    if (oturum.durum === "hata") olay.preventDefault(); // Yazılanlar kaydedilemedi, tarayıcı sorsun.
  };

  menuCiz();
  sayfayiYerlestir();
  govde.classList.toggle("menu-acik", hatirlanan("menu", true));

  return {
    parca: govde,
    get baslik() {
      return baslik();
    },
    git,
    acilinca() {
      renkVer();
      document.addEventListener("keydown", tus);
      document.addEventListener("visibilitychange", gizlendi);
      document.addEventListener("fullscreenchange", tamEkranDegisti);
      window.addEventListener("beforeunload", cikiliyor);
      window.addEventListener("pagehide", gizlendi);
      return sayfa.acilinca?.();
    },
    birak() {
      sayfa?.birak?.();
      oturum.bosalt();
      document.documentElement.style.removeProperty("--pigment");
      document.removeEventListener("keydown", tus);
      document.removeEventListener("visibilitychange", gizlendi);
      document.removeEventListener("fullscreenchange", tamEkranDegisti);
      window.removeEventListener("beforeunload", cikiliyor);
      window.removeEventListener("pagehide", gizlendi);
    },
  };
}
