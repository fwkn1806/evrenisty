// Bir addan takımyıldız çizer. Aynı ad her zaman aynı şekli verir.
// Her harf bir yıldızdır, boşluk çizgiyi keser. Bir yıldızın yeri yalnızca
// kendinden önceki harflere bağlıdır; yazmaya devam edince eskiler kıpırdamaz.

const SVG = "http://www.w3.org/2000/svg";
const YARICAP = 86; // levha 200x200, merkez 0,0
const UNLULER = "aeıioöuüâîû";

function karma(metin) {
  let h = 2166136261;
  for (let i = 0; i < metin.length; i++) {
    h = Math.imul(h ^ metin.charCodeAt(i), 16777619);
  }
  return h >>> 0;
}

function rastgele(tohum) {
  let t = tohum;
  return () => {
    t = (t + 0x6d2b79f5) | 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

const uzaklik = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export function yildizlar(ad) {
  const harfler = Array.from(ad.replace(/\s+/g, " ").trim().toLocaleLowerCase("tr"));
  const sonuc = [];
  let onek = "";
  let yeniKelime = true;

  for (const harf of harfler) {
    onek += harf;
    if (harf === " ") {
      yeniKelime = true;
      continue;
    }
    const r = rastgele(karma(onek));
    const onceki = sonuc.at(-1);
    let enIyi = null;
    let enIyiPuan = -Infinity;

    for (let i = 0; i < 40; i++) {
      let aday;
      if (onceki && !yeniKelime) {
        const aci = r() * Math.PI * 2;
        const boy = 24 + r() * 20;
        aday = { x: onceki.x + Math.cos(aci) * boy, y: onceki.y + Math.sin(aci) * boy };
      } else {
        const aci = r() * Math.PI * 2;
        const boy = Math.sqrt(r()) * (onceki ? YARICAP : 50);
        aday = { x: Math.cos(aci) * boy, y: Math.sin(aci) * boy };
      }
      const kenar = YARICAP - Math.hypot(aday.x, aday.y);
      const enYakin = Math.min(40, ...sonuc.map((y) => uzaklik(y, aday)));
      const puan = enYakin + (kenar < 0 ? kenar * 10 : 0);
      if (puan > enIyiPuan) {
        enIyiPuan = puan;
        enIyi = aday;
      }
    }
    sonuc.push({
      ...enIyi,
      boy: (UNLULER.includes(harf) ? 2.6 : 1.7) + r() * 0.7,
      bagli: Boolean(onceki) && !yeniKelime,
    });
    yeniKelime = false;
  }
  return sonuc;
}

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
    const r = rastgele(7);
    for (let i = 0; i < 110; i++) {
      const aci = r() * Math.PI * 2;
      const boy = Math.sqrt(r()) * 95;
      svg.append(oge("circle", {
        cx: (Math.cos(aci) * boy).toFixed(1),
        cy: (Math.sin(aci) * boy).toFixed(1),
        r: (0.25 + r() * 0.4).toFixed(2),
        class: "toz",
      }));
    }
  }

  const liste = yildizlar(ad);
  liste.forEach((y, i) => {
    if (!y.bagli) return;
    const o = liste[i - 1];
    const u = uzaklik(o, y) || 1;
    // Çizgi yıldıza değmeden biter, eski gök atlaslarındaki gibi.
    const dx = (y.x - o.x) / u;
    const dy = (y.y - o.y) / u;
    svg.append(oge("line", {
      x1: (o.x + dx * (o.boy + 2)).toFixed(1),
      y1: (o.y + dy * (o.boy + 2)).toFixed(1),
      x2: (y.x - dx * (y.boy + 2)).toFixed(1),
      y2: (y.y - dy * (y.boy + 2)).toFixed(1),
      class: i >= yeniBaslangic ? "cizgi yeni" : "cizgi",
    }));
  });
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
