// Dünya kütüphanesi: dünyalar bir rafta yan yana durur, üstüne gelinen açılır.

import { dunyalariListele, kayitKalici } from "../depo.js";
import { DUNYA_TURLERI } from "../sema.js";
import { ikon } from "./ikon.js";
import { dunyaKapagi } from "./kapak-gorseli.js";
import { h, marka, neZaman, pigment, satirHarfi } from "./ortak.js";
import { hatirla, hatirlanan } from "./tercih.js";

const kayitYazisi = (n) => (n ? `${n} kayıt` : "Henüz boş");

function dilim(dunya) {
  const tur = DUNYA_TURLERI[dunya.tur].ad;
  const kapak = dunyaKapagi(dunya, (t) => ({ olcek: 1.5, once: Boolean(t.closest(".acik")) }));
  return h("li", { class: "dilim", style: pigment(dunya.renk), dataset: { kimlik: dunya.kimlik } },
    h("a", { href: `#/dunya/${dunya.kimlik}`, draggable: "false" },
      h("span", { class: "dilim-kapak" },
        kapak,
        h("span", { class: `dilim-sirt harf harf-${dunya.tur}`, "aria-hidden": "true" }, dunya.ad),
        h("span", { class: `dilim-ad harf harf-${dunya.tur}`, style: { "--harf": satirHarfi(dunya.ad) } }, dunya.ad)),
      h("span", { class: "dilim-kunye" },
        h("span", { class: "soz" }, dunya.aciklama || tur),
        h("span", { class: "bilgi" },
          h("span", {}, dunya.aciklama ? `${tur}, ${kayitYazisi(dunya.kartlar.length).toLocaleLowerCase("tr")}` : kayitYazisi(dunya.kartlar.length)),
          h("span", {}, `Son düzenleme ${neZaman(dunya.guncelleme)}`)),
        h("span", { class: "ac" }, "Aç", ikon("ileri")))));
}

export async function kutuphaneEkrani() {
  const dunyalar = await dunyalariListele();
  if (!dunyalar.length) {
    const { kurulumEkrani } = await import("./kurulum.js");
    return kurulumEkrani({ ilk: true });
  }

  const dilimler = dunyalar.map(dilim);
  const raf = h("ol", { class: "raf", style: { "--kapali": dilimler.length }, "aria-label": "Dünyaların" },
    dilimler,
    h("li", { class: "dilim yeni" }, h("a", { href: "#/yeni" }, ikon("arti"), h("span", {}, "Yeni dünya"))));

  function ac(secilen) {
    for (const d of dilimler) d.classList.toggle("acik", d === secilen);
  }
  const son = hatirlanan("son-dunya");
  ac(dilimler.find((d) => d.dataset.kimlik === son) ?? dilimler[0]);

  let bekleyen = 0;
  for (const d of dilimler) {
    d.addEventListener("pointerenter", (olay) => {
      if (olay.pointerType !== "mouse") return;
      clearTimeout(bekleyen);
      bekleyen = setTimeout(ac, 90, d); // Üstünden geçerken hepsi açılıp kapanmasın.
    });
    d.addEventListener("pointerleave", () => clearTimeout(bekleyen));
    const a = d.firstElementChild;
    a.addEventListener("focus", () => {
      if (a.matches(":focus-visible")) ac(d);
    });
    let dokunma = false;
    a.addEventListener("pointerdown", (olay) => {
      dokunma = olay.pointerType !== "mouse";
    });
    a.addEventListener("click", (olay) => {
      if (dokunma && !d.classList.contains("acik")) {
        olay.preventDefault(); // Parmakla ilk dokunuş açar, ikincisi içeri girer.
        ac(d);
        return;
      }
      hatirla("son-dunya", d.dataset.kimlik);
      d.querySelector(".dilim-kapak > :is(canvas, img)").style.viewTransitionName = "kapak";
    });
  }
  raf.addEventListener("keydown", (olay) => {
    const yon = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[olay.key];
    if (!yon) return;
    const baglar = [...raf.querySelectorAll("a")];
    const sonraki = baglar[baglar.indexOf(document.activeElement) + yon];
    if (sonraki) {
      olay.preventDefault();
      sonraki.focus();
    }
  });

  const saklama = h("p", { class: "saklama" });
  kayitKalici().then((kalici) => {
    saklama.textContent = kalici
      ? "Dünyaların yalnızca bu tarayıcıda saklanır."
      : "Tarayıcın kayda izin vermiyor: sayfayı kapatınca dünyaların silinir.";
    saklama.classList.toggle("hata-yazisi", !kalici);
  }).catch(() => {});

  return {
    baslik: "evrenisty",
    parca: h("main", { class: "kutuphane" },
      h("header", { class: "ust-serit" }, marka(), saklama),
      h("h1", { class: "gizli-metin", tabindex: "-1" }, "Dünyaların"),
      raf),
  };
}
