// Ekranların ortak parçaları.

import { hataMesaji } from "../hata.js";
import { RENKLER } from "../sema.js";
import { ikon, markaIsareti } from "./ikon.js";

// Öğe kurar: h("a", { class: "x", href: "#/", onclick: islev }, "yazı", oge, [liste])
// Yazılar her zaman metin olarak eklenir, HTML olarak yorumlanmaz.
export function h(etiket, ozellikler, ...cocuklar) {
  const oge = document.createElement(etiket);
  for (const [ad, deger] of Object.entries(ozellikler ?? {})) {
    if (deger === null || deger === undefined || deger === false) continue;
    if (ad.startsWith("on")) oge.addEventListener(ad.slice(2), deger);
    else if (ad === "style") for (const [k, v] of Object.entries(deger)) oge.style.setProperty(k, v);
    else if (ad === "dataset") Object.assign(oge.dataset, deger);
    else if (ad === "value") oge.value = deger;
    else oge.setAttribute(ad, deger === true ? "" : deger);
  }
  oge.append(...cocuklar.flat(Infinity).filter((c) => c !== null && c !== undefined && c !== false));
  return oge;
}

export const marka = () => h("a", { class: "marka", href: "#/" }, markaIsareti(), "evrenisty");

export const pigment = (renk) => ({ "--pigment": (RENKLER[renk] ?? RENKLER.kemik).hex });

export function ikonDugme(ad, etiket, ozellikler = {}) {
  return h("button", { type: "button", "aria-label": etiket, title: etiket, ...ozellikler, class: `ikon-dugme ${ozellikler.class ?? ""}` }, ikon(ad));
}

const elma = /Mac|iPhone|iPad/.test(navigator.platform);
export const kisayol = (tus) => (elma ? `⌘${tus}` : `Ctrl ${tus}`);
// Türkçe klavyede I ve İ ayrı tuşlar, ikisi de "i" kısayolu sayılır.
const tusHarfi = (olay) => olay.key.toLocaleLowerCase("tr").replace("ı", "i");
export const kisayolMu = (olay, tus) => (elma ? olay.metaKey : olay.ctrlKey) && !olay.altKey && !olay.shiftKey && tusHarfi(olay) === tus;

// Bir ad iki satıra bölünürse satır başına düşen harf sayısı. Büyük başlıklar
// yazı boyunu buna göre seçer.
export const satirHarfi = (ad) => Math.max(...ad.split(" ").map((s) => s.length), Math.ceil(ad.length / 2));

/* Zaman */

const goreli = new Intl.RelativeTimeFormat("tr", { numeric: "auto" });
const tarih = new Intl.DateTimeFormat("tr", { day: "numeric", month: "long" });
const uzunTarih = new Intl.DateTimeFormat("tr", { day: "numeric", month: "long", year: "numeric" });

export function neZaman(iso) {
  const an = new Date(iso);
  const sn = (Date.now() - an) / 1000;
  if (sn < 60) return "az önce";
  if (sn < 3600) return goreli.format(-Math.floor(sn / 60), "minute");
  if (sn < 86400) return goreli.format(-Math.floor(sn / 3600), "hour");
  if (sn < 604800) return goreli.format(-Math.floor(sn / 86400), "day");
  return (an.getFullYear() === new Date().getFullYear() ? tarih : uzunTarih).format(an);
}

/* Kendi boyuna uyan yazı alanı */

const kendiBuyur = CSS.supports("field-sizing", "content");
function boyunaUy(alan) {
  if (kendiBuyur) return;
  alan.style.height = "auto";
  alan.style.height = `${alan.scrollHeight}px`;
}
const boyIzle = kendiBuyur ? null : new ResizeObserver((kayitlar) => {
  for (const { target, contentRect } of kayitlar) {
    if (target.olculenEn === contentRect.width) continue; // Yalnızca en değişince
    target.olculenEn = contentRect.width;
    boyunaUy(target);
  }
});

// Satır başına izin vermeyen alanlar (ad, özet) için tekSatir: true.
export function yaziAlani({ tekSatir = false, onyaz, ...ozellikler }) {
  const alan = h("textarea", {
    rows: 1,
    spellcheck: "false",
    autocomplete: "off",
    ...ozellikler,
    class: `yalin ${ozellikler.class ?? ""}`,
  });
  alan.addEventListener("input", () => {
    if (tekSatir && /[\r\n]/.test(alan.value)) {
      const yer = alan.selectionStart;
      alan.value = alan.value.replace(/\s*[\r\n]+\s*/g, " ");
      alan.setSelectionRange(yer, yer);
    }
    onyaz?.(alan.value);
    boyunaUy(alan); // onyaz yazı boyunu değiştirebilir, ölçü ondan sonra alınır.
  });
  if (tekSatir) {
    alan.addEventListener("keydown", (olay) => {
      if (olay.key === "Enter" && !olay.isComposing) olay.preventDefault();
    });
  }
  alan.addEventListener("boy", () => boyunaUy(alan)); // Değeri dışarıdan değişince
  boyIzle?.observe(alan);
  return alan;
}

/* Ekran geçişi */

// Ekranı yumuşak bir geçişle değiştirir. Tarayıcı desteklemiyorsa değişiklik
// hemen yapılır. Geçiş bitmeden yenisi başlarsa eskisi yarıda kesilir, sorun değil.
export async function gecisle(degistir) {
  if (!document.startViewTransition || document.hidden) {
    await degistir();
    return;
  }
  const gecis = document.startViewTransition(degistir);
  gecis.ready.catch(() => {});
  gecis.finished.catch(() => {});
  await gecis.updateCallbackDone;
}

/* Görününce çizilenler */

// Öğe ekrana yaklaşınca, sonra da boyutu her değiştiğinde islev(oge) çağrılır.
// Uzun bir listenin aşağıda kalan çizimleri boşuna hesaplanmaz.
const cizimler = new WeakMap();
const boyutlananlar = new ResizeObserver((kayitlar) => {
  for (const { target } of kayitlar) if (target.isConnected && target.clientWidth) cizimler.get(target)(target);
});
const yaklasanlar = new IntersectionObserver((kayitlar) => {
  for (const { target, isIntersecting } of kayitlar) {
    if (!isIntersecting) continue;
    yaklasanlar.unobserve(target);
    boyutlananlar.observe(target);
  }
}, { rootMargin: "30%", scrollMargin: "30%" });
export function gorununce(oge, islev) {
  cizimler.set(oge, islev);
  yaklasanlar.observe(oge);
}

/* Bildirim ve onay */

let bildirimYeri = null;
export function bildir(metin, { eylem, islev, sure = 6000 } = {}) {
  bildirimYeri ??= document.body.appendChild(h("div", { class: "bildirimler", role: "status" }));
  const kapat = () => {
    clearTimeout(saat);
    kutu.remove();
  };
  const kutu = h("div", { class: "bildirim" }, h("span", {}, metin), eylem && h("button", {
    type: "button",
    onclick: () => {
      kapat();
      islev();
    },
  }, eylem));
  const saat = setTimeout(kapat, sure);
  bildirimYeri.replaceChildren(kutu); // Aynı anda tek bildirim
  return kapat;
}

export const hataBildir = (hata) => {
  console.error(hata);
  bildir(hataMesaji(hata), { sure: 9000 });
};

// islev hata verirse pencere açık kalır ve hatayı gösterir.
export function onayIste({ baslik, metin, eylem, islev }) {
  const hataYeri = h("p", { class: "hata-yazisi", role: "alert" });
  const evet = h("button", { type: "button", class: "dugme tehlikeli" }, eylem);
  const hayir = h("button", { type: "button", class: "dugme sade", autofocus: true, onclick: () => pencere.close() }, "Vazgeç");
  const pencere = h("dialog", { class: "onay", "aria-labelledby": "onay-baslik", onclose: () => pencere.remove() },
    h("h2", { id: "onay-baslik" }, baslik),
    h("p", {}, metin),
    hataYeri,
    h("div", { class: "onay-dugmeleri" }, hayir, evet));
  let suruyor = false;
  evet.addEventListener("click", async () => {
    if (suruyor) return;
    suruyor = true;
    evet.setAttribute("aria-disabled", "true");
    hataYeri.textContent = "";
    try {
      await islev();
      pencere.close();
    } catch (hata) {
      console.error(hata);
      hataYeri.textContent = hataMesaji(hata);
      suruyor = false;
      evet.removeAttribute("aria-disabled");
    }
  });
  document.body.append(pencere);
  pencere.showModal();
}
