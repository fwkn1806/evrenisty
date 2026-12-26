// Takımyıldızı SVG olarak çizer. Yerleri js/takimyildiz.js hesaplar.

import { cizgiler, yildizTozu, yildizlar } from "../takimyildiz.js";

const SVG = "http://www.w3.org/2000/svg";

function oge(ad, ozellikler) {
  const e = document.createElementNS(SVG, ad);
  for (const [k, v] of Object.entries(ozellikler)) e.setAttribute(k, v);
  return e;
}

// yeniBaslangic: bu sıradan sonraki yıldızlar belirerek gelir.
export function takimyildizCiz(ad, { arkaplan = true, yeniBaslangic = Infinity } = {}) {
  const svg = oge("svg", { viewBox: "-100 -100 200 200", "aria-hidden": "true", class: "takimyildiz" });
  svg.append(oge("circle", { r: 98, class: "gok" }));

  if (arkaplan) {
    for (const t of yildizTozu()) {
      svg.append(oge("circle", { cx: t.x.toFixed(1), cy: t.y.toFixed(1), r: t.boy.toFixed(2), class: "toz" }));
    }
  }

  const liste = yildizlar(ad);
  for (const c of cizgiler(liste)) {
    svg.append(oge("line", {
      x1: c.x1.toFixed(1),
      y1: c.y1.toFixed(1),
      x2: c.x2.toFixed(1),
      y2: c.y2.toFixed(1),
      class: c.yildiz >= yeniBaslangic ? "cizgi yeni" : "cizgi",
    }));
  }
  liste.forEach((y, i) => {
    svg.append(oge("circle", {
      cx: y.x.toFixed(1),
      cy: y.y.toFixed(1),
      r: y.boy.toFixed(2),
      class: i >= yeniBaslangic ? "yildiz yeni" : "yildiz",
    }));
  });
  return svg;
}
