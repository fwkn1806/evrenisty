// Görseli olmayan kayıtların kendine özgü işaretleri. Kaydın kimliğinden
// türetilirler: aynı kayıt hep aynı işareti taşır.
//
//   muhur(kimlik)   Organizasyonlar için dönel simetrili bir mühür
//   iz(kimlik)      Teknikler için tek nefeste atılmış bir fırça izi

import { sansUret, tohumla } from "../metin.js";

const SVG = "http://www.w3.org/2000/svg";
function cizim(ad, ozellikler, ...cocuklar) {
  const e = document.createElementNS(SVG, ad);
  for (const [k, v] of Object.entries(ozellikler)) e.setAttribute(k, v);
  e.append(...cocuklar);
  return e;
}
const s = (n) => n.toFixed(2);

/* Mühür */

const kutup = (r, a) => [r * Math.sin(a), -r * Math.cos(a)];
const nokta = (r, a) => kutup(r, a).map(s).join(" ");
const DAIRE = Math.PI * 2;

const cember = (r, dolu) => cizim("circle", { r: s(r), ...(dolu ? { class: "dolu" } : {}) });
const cokgen = (n, r, donus = 0, dolu = false) => cizim("path", {
  d: `M${Array.from({ length: n }, (_, i) => nokta(r, donus + (i / n) * DAIRE)).join("L")}Z`,
  ...(dolu ? { class: "dolu" } : {}),
});
const tekrar = (n, donus, ciz) => cizim("path", { d: Array.from({ length: n }, (_, i) => ciz(donus + (i / n) * DAIRE)).join("") });

export function muhur(kimlik) {
  const r = sansUret(tohumla(kimlik));
  const sec = (...x) => x[Math.floor(r() * x.length)];
  const n = sec(3, 4, 4, 5, 6, 6, 8);
  const yarim = Math.PI / n;
  const parcalar = [];

  // Çerçeve
  const cerceve = sec("cember", "cift", "cokgen", "cokgen", "kare");
  let ic = 40;
  if (cerceve === "cember") parcalar.push(cember(46));
  else if (cerceve === "cift") parcalar.push(cember(46), cember(41.5));
  else if (cerceve === "kare") {
    parcalar.push(cizim("path", { d: "M-43-43H43V43H-43Z" }), cizim("path", { d: "M-38.500-38.500H38.500V38.500H-38.500Z" }));
    ic = 34;
  } else {
    const k = Math.max(n, 4);
    const donus = k % 2 ? 0 : sec(0, Math.PI / k);
    // Her çokgen, döndürülmüş hali de dahil, aynı kareyi doldursun.
    const uzanan = Math.max(...Array.from({ length: k }, (_, i) => kutup(1, donus + (i / k) * DAIRE)).flat().map(Math.abs));
    const R = 47 / uzanan;
    parcalar.push(cokgen(k, R, donus));
    ic = Math.min(R * Math.cos(Math.PI / k) - 6, 41);
  }

  // Gövde: dönerek tekrarlanan tek bir motif
  // Üç, beş ve altı köşeli yıldızlar gerçek simgeleri andırıyor; yıldız yalnızca
  // dörtlü ve sekizli mühürlerde çıkar.
  const govde = sec("yaprak", "isin", "yay", n % 4 ? "yaprak" : "yildiz", "hilal");
  const b = ic * (0.84 + 0.12 * r());
  const a = b * (0.34 + 0.14 * r());
  if (govde === "yaprak") {
    const g = yarim * (0.55 + 0.35 * r());
    parcalar.push(tekrar(n, 0, (t) => `M${nokta(a * 0.6, t)}Q${nokta((a + b) / 1.7, t - g)} ${nokta(b, t)}Q${nokta((a + b) / 1.7, t + g)} ${nokta(a * 0.6, t)}Z`));
    if (r() < 0.6) parcalar.push(tekrar(n, yarim, (t) => `M${nokta(a * 1.1, t)}L${nokta(b * 0.92, t)}`));
  } else if (govde === "isin") {
    const m = n * sec(2, 3);
    parcalar.push(tekrar(m, 0, (t) => `M${nokta(a * 1.35, t)}L${nokta(b, t)}`), cember(a * 1.35));
  } else if (govde === "yay") {
    parcalar.push(tekrar(n, 0, (t) => `M${nokta(b, t)}Q${nokta(a * 0.35, t + yarim)} ${nokta(b, t + 2 * yarim)}`));
    parcalar.push(tekrar(n, yarim, (t) => `M${nokta(b * 0.66, t)}L${nokta(b, t)}`));
  } else if (govde === "yildiz") {
    const oran = 0.42 + 0.2 * r();
    parcalar.push(cizim("path", { d: `M${Array.from({ length: n * 2 }, (_, i) => nokta(i % 2 ? b * oran : b, i * yarim)).join("L")}Z` }));
    if (r() < 0.7) parcalar.push(tekrar(n, 0, (t) => `M0 0L${nokta(b, t)}`));
  } else {
    parcalar.push(tekrar(n, 0, (t) => `M${nokta(b, t - yarim * 0.9)}A${s(b)} ${s(b)} 0 0 1 ${nokta(b, t + yarim * 0.9)}A${s(b * 1.15)} ${s(b * 1.15)} 0 0 0 ${nokta(b, t - yarim * 0.9)}Z`));
    parcalar.push(cember(b * 0.62));
  }

  // Ağırlık merkezi: her mühürde tek bir dolu şekil
  const goz = a * (0.42 + 0.3 * r());
  parcalar.push(sec(
    () => cember(goz, true),
    () => cokgen(n === 8 ? 4 : n, goz * 1.25, 0, true),
    () => cokgen(4, goz * 1.3, 0, true),
  )());

  return cizim("svg", { viewBox: "-50 -50 100 100", class: "muhur", "aria-hidden": "true" }, ...parcalar);
}

/* Fırça izi */

// Tek nefeste çekilmiş bir hareket: dalgalanan bir yol, belki bir ilmek.
function hareket(r) {
  const yon = r() < 0.5 ? 1 : -1;
  const [f1, f2] = [0.8 + 0.9 * r(), 1.7 + 1.3 * r()];
  const [e1, e2] = [r() * 1.2, r() * 6];
  const [b1, b2] = [0.17 + 0.10 * r(), 0.03 + 0.05 * r()];
  const ilmekler = r() < 0.72 ? [{ bas: 0.18 + 0.40 * r(), en: 0.17 + 0.06 * r(), R: 0.17 + 0.08 * r(), y: r() < 0.5 ? 1 : -1 }] : [];
  const yol = (t) => {
    let x = 0.04 + 0.92 * t;
    let y = yon * (b1 * Math.sin(DAIRE * f1 * t + e1) * (1 - 0.55 * t) + b2 * Math.sin(DAIRE * f2 * t + e2));
    for (const { bas, en, R, y: d } of ilmekler) {
      const u = Math.min(Math.max((t - bas) / en, 0), 1);
      const aci = DAIRE * u * u * (3 - 2 * u);
      x += (R * Math.sin(aci)) / ORAN;
      y += d * R * (1 - Math.cos(aci));
    }
    return [x * ORAN, y];
  };
  // Dikeyde ortala ve taşmayacak kadar küçült.
  const ys = Array.from({ length: 101 }, (_, i) => yol(i / 100)[1]);
  const [ust, alt] = [Math.min(...ys), Math.max(...ys)];
  const k = Math.min(1, 0.72 / (alt - ust));
  return (t) => {
    const [x, y] = yol(t);
    return [x, 0.5 + (y - (ust + alt) / 2) * k];
  };
}
const ORAN = 4.2; // En / boy

// Tuvale fırça izini çizer. Kıllar tek tek hesaplanır: mürekkep bittikçe iz kurur.
export function izCiz(tuval, kimlik, renk, { kil = 54, kalinlik = 0.085 } = {}) {
  const { width: en, height: boy } = tuval;
  const ctx = tuval.getContext("2d");
  const r = sansUret(tohumla(kimlik) ^ 0x5bd1e995);
  const yol = hareket(r);
  const olcek = Math.min(en / ORAN, boy);
  const [sx, sy] = [(en - olcek * ORAN) / 2, (boy - olcek) / 2];
  const ADIM = 340;
  const n = Array.from({ length: ADIM + 1 }, (_, i) => yol(i / ADIM).map((v, k) => v * olcek + (k ? sy : sx)));
  const uc = 0.9 + 0.5 * r(); // Fırçanın tutuş açısı
  const [ux, uy] = [Math.cos(uc), Math.sin(uc)];
  const baski = [r() * 6, 4 + 4 * r()];

  // Her adımda fırçanın uzandığı yön ve genişliği
  const enler = n.map((p, i) => {
    const t = i / ADIM;
    const o = n[Math.max(i - 1, 0)];
    const q = n[Math.min(i + 1, ADIM)];
    const u = Math.hypot(q[0] - o[0], q[1] - o[1]) || 1;
    const [nx, ny] = [-(q[1] - o[1]) / u, (q[0] - o[0]) / u];
    const yassi = 0.58 + 0.42 * Math.abs(nx * ux + ny * uy); // Yassı uç: yöne göre incelir
    const g = Math.min(t / 0.045, 1) ** 0.5 * Math.min((1 - t) / 0.42, 1) ** 0.75 * (0.74 + 0.26 * Math.sin(baski[0] + t * baski[1]));
    return [nx, ny, g * yassi];
  });

  ctx.clearRect(0, 0, en, boy);
  ctx.strokeStyle = renk;
  ctx.lineCap = "round";
  const W = kalinlik * olcek;
  for (let j = 0; j < kil; j++) {
    const y = (j / (kil - 1)) * 2 - 1;
    const kenar = 1 - Math.abs(y) ** 3;
    const murekkep = 0.42 + 0.75 * r() * (0.45 + 0.55 * kenar);
    const [bas, titre, faz, sik] = [0.012 * r() + 0.02 * (1 - kenar) * r(), 0.05 * (r() - 0.5), r() * 50, 9 + 22 * r()];
    ctx.lineWidth = Math.max((W * 2.5) / kil, 0.55) * (0.7 + 0.7 * r());
    ctx.globalAlpha = 0.62 + 0.38 * r();
    ctx.beginPath();
    let acik = false;
    for (let i = Math.floor(bas * ADIM); i <= ADIM; i++) {
      const t = i / ADIM;
      const [nx, ny, g] = enler[i];
      // Mürekkep azaldıkça kıl kâğıda kesik kesik değer.
      const doku = 0.5 + 0.5 * Math.sin(faz + t * sik * 6) * Math.sin(faz * 1.7 + t * sik * 2.3);
      const degiyor = murekkep - t * 0.72 - (1 - g) * 0.12 > doku * (0.14 + 0.62 * t) - 0.06;
      const [px, py] = [n[i][0] + nx * W * g * (y + titre), n[i][1] + ny * W * g * (y + titre)];
      if (!degiyor) acik = false;
      else if (acik) ctx.lineTo(px, py);
      else {
        ctx.moveTo(px, py);
        acik = true;
      }
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // İzin üstünde eşit aralıklı duraklar, yazıları izin üstüne dizmek için (hepsi 0-1).
  // ust, alt: izin tam o noktadaki kenarları. bosUst, bosAlt: yazının eni boyunca
  // izin en çok uzandığı yer, yani yazının güvenle durabileceği sınır.
  const kenarlar = (x, yaricap) => {
    const yakin = n.filter((p) => Math.abs(p[0] - x) < yaricap).map((p) => p[1] / boy);
    return yakin.length ? [Math.min(...yakin), Math.max(...yakin)] : [0.5, 0.5];
  };
  return (adet) => Array.from({ length: adet }, (_, k) => {
    const x = en * ((k + 0.5) / adet);
    const [ust, alt] = kenarlar(x, en * 0.01);
    const [bosUst, bosAlt] = kenarlar(x, Math.min(en * 0.36 / adet, en * 0.09));
    return { x: x / en, ust, alt, bosUst, bosAlt };
  });
}
