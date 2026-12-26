// Bir addan takımyıldızın hesabını yapar, çizmez (çizim: js/ekran/takimyildiz.js).
// Aynı ad her zaman aynı şekli verir. Her harf bir yıldızdır, boşluk çizgiyi keser.
// Bir yıldızın yeri yalnızca kendinden önceki harflere bağlıdır; yazmaya devam
// edince eskiler kıpırdamaz.
//
// Koordinatlar: merkezi 0,0 olan 100 yarıçaplı bir daire.

const YARICAP = 86; // Yıldızlar kenara bu kadar yaklaşabilir.
const UNLULER = "aeıioöuüâîû";
const CIZGI_BOSLUGU = 2; // Çizgi yıldıza değmeden biter, eski gök atlaslarındaki gibi.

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

// [{ x, y, boy, bagli }]  bagli: bir önceki yıldıza çizgiyle bağlanır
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

    // Birkaç yer dener, diğer yıldızlara en uzak ve dairenin içinde olanı seçer.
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

// [{ x1, y1, x2, y2, yildiz }]  yildiz: çizginin ulaştığı yıldızın sırası
export function cizgiler(liste) {
  const sonuc = [];
  liste.forEach((y, i) => {
    if (!y.bagli) return;
    const o = liste[i - 1];
    const u = uzaklik(o, y) || 1;
    const dx = (y.x - o.x) / u;
    const dy = (y.y - o.y) / u;
    sonuc.push({
      x1: o.x + dx * (o.boy + CIZGI_BOSLUGU),
      y1: o.y + dy * (o.boy + CIZGI_BOSLUGU),
      x2: y.x - dx * (y.boy + CIZGI_BOSLUGU),
      y2: y.y - dy * (y.boy + CIZGI_BOSLUGU),
      yildiz: i,
    });
  });
  return sonuc;
}

// Arka plandaki küçük yıldızlar, her çağrıda aynı yerlerde: [{ x, y, boy }]
export function yildizTozu(adet = 110) {
  const r = rastgele(7);
  return Array.from({ length: adet }, () => {
    const aci = r() * Math.PI * 2;
    const uzak = Math.sqrt(r()) * 95;
    return { x: Math.cos(aci) * uzak, y: Math.sin(aci) * uzak, boy: 0.25 + r() * 0.4 };
  });
}
