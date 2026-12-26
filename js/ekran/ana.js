// Sitenin başladığı yer: adrese göre doğru ekranı gösterir.
//
//   #/                                kütüphane
//   #/yeni                            dünya kurma
//   #/dunya/<kimlik>                  dünyanın kapağı
//   #/dunya/<kimlik>/<tür>            o türün listesi
//   #/dunya/<kimlik>/kart/<kimlik>    tek bir kayıt
//
// Ekran işlevleri şunu verir:
//   { parca, baslik, acilinca?, birak?, git? }
//   acilinca  Sayfaya yerleşince çağrılır.
//   birak     Ekrandan çıkarken çağrılır.
//   git       Aynı dünyanın içinde başka sayfaya geçer (yalnızca çalışma alanı).

import { hataMesaji } from "../hata.js";
import { gecisle, h } from "./ortak.js";
import { kurulumEkrani } from "./kurulum.js";
import { kutuphaneEkrani } from "./kutuphane.js";
import { calismaEkrani } from "./calisma.js";

const ana = document.getElementById("ana");
const sure = (ms) => new Promise((tamam) => setTimeout(tamam, ms));

function durumEkrani({ baslik, metin, eylem }) {
  return {
    baslik: `${baslik} - evrenisty`,
    parca: h("main", { class: "durum-ekrani" }, h("h1", { tabindex: "-1" }, baslik), h("p", { role: "alert" }, metin), h("div", {}, eylem)),
  };
}
const bulunamadi = () => durumEkrani({
  baslik: "Bu dünya bulunamadı",
  metin: "Silinmiş ya da başka bir tarayıcıda kurulmuş olabilir.",
  eylem: h("a", { class: "dugme", href: "#/" }, "Dünyalarına dön"),
});
const acilamadi = (hata) => durumEkrani({
  baslik: "Dünyaların açılamadı",
  metin: hataMesaji(hata),
  eylem: h("button", { type: "button", class: "dugme", onclick: () => location.reload() }, "Sayfayı yenile"),
});

async function ekranKur({ ekran, kimlik, alt }) {
  if (ekran === "yeni") return kurulumEkrani();
  if (ekran === "dunya") return (await calismaEkrani(kimlik, alt)) ?? bulunamadi();
  return kutuphaneEkrani();
}

function adres() {
  const [, ekran, kimlik, ...alt] = location.hash.split("/");
  return { ekran: ekran ?? "", kimlik, alt };
}

let simdiki = null; // { ekran, kimlik, alt, birak, git, ... }
let sira = 0;

async function goster({ ilk = false } = {}) {
  const benim = ++sira;
  const hedef = adres();

  if (simdiki?.git && hedef.ekran === "dunya" && hedef.kimlik === simdiki.kimlik) {
    document.title = await simdiki.git(hedef.alt);
    return;
  }

  let ekran;
  try {
    ekran = await ekranKur(hedef);
  } catch (hata) {
    console.error(hata);
    ekran = acilamadi(hata);
  }
  if (benim !== sira) {
    ekran.birak?.();
    return; // Bu arada başka bir ekrana geçildi.
  }

  const yerlestir = async () => {
    simdiki?.birak?.();
    simdiki = { ...hedef, ...ekran };
    document.title = ekran.baslik;
    ana.replaceChildren(ekran.parca);
    window.scrollTo(0, 0);
    // Kapak çizimi yetişirse geçiş onunla başlar, yetişmezse beklemeyiz.
    await Promise.race([ekran.acilinca?.(), sure(300)]);
    if (!ilk && !ana.contains(document.activeElement)) ana.querySelector("[tabindex='-1']")?.focus({ preventScroll: true });
  };
  if (ilk) await yerlestir();
  else await gecisle(yerlestir);
}

// Dosya, bırakma alanının dışına düşerse tarayıcı siteden çıkıp onu açmasın.
for (const olayAdi of ["dragover", "drop"]) {
  window.addEventListener(olayAdi, (olay) => {
    if (olay.defaultPrevented || !olay.dataTransfer?.types.includes("Files")) return;
    olay.preventDefault();
    olay.dataTransfer.dropEffect = "none";
  });
}

window.addEventListener("hashchange", () => goster());
goster({ ilk: true });
