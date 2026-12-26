// Dünyaların kabartma haritasını çizer. Aynı ayar her zaman aynı araziyi verir.
//
//   araziCiz(tuval, ayar)       Tek kare çizer. Bitince true, çizemezse false verir.
//   canliArazi(tuval, ayar)     Işığı imleci izleyen, ayar değişince yumuşakça
//                               başka araziye dönüşen harita.
//   karadaYer(ayar, { dolu })   Haritada suya denk gelmeyen, dolu yerlerden uzak bir nokta.
//
// ayar: { tohum, tur, renk, olcek, merkez: { x, y }, once }
//   olcek   Tuvalin yüksekliğine sığan arazi miktarı. Küçüldükçe yakınlaşır.
//   merkez  Haritanın ortasından uzaklık, arazi biriminde.
//   once    true ise sırada bekleyen ötekilerden önce çizilir.
//
// Bütün haritalar görünmeyen tek bir WebGL tuvalinde hesaplanıp kopyalanır:
// tarayıcılar aynı anda ancak birkaç WebGL tuvaline izin veriyor.

import { RENKLER } from "../sema.js";
import { ACIKLIK, BIRLESTIR, GOLGE, KOSE, yukseklikKodu } from "./arazi-golgelendirici.js";

// Mekânların durduğu alan, arazi biriminde. Ekran ne kadar enli ya da uzun olursa
// olsun bu alanın tamamı görünür, artan yerde arazi devam eder.
export const HARITA_ENI = 3;
export const HARITA_BOYU = 1.35;

// Haritanın gösterildiği kutuda bir piksele düşen arazi miktarı
export const haritaBirimi = (en, boy) => Math.max(HARITA_ENI / en, HARITA_BOYU / boy);

const ORTA = { x: 3.1, y: 1.7 };
const ISIK = [-0.62, 0.62, 0.62]; // Kuzeybatı: haritacıların alışılmış ışığı
const EN_COK_PIKSEL = 1_900_000;

const TURLER = {
  fantastik: { diklik: 1, su: [1, 0, 0] },
  bilimkurgu: { diklik: 1.25, su: [0, 0, 0] },
  modern: { diklik: 1.3, su: [0, 1, 0] },
  murim: { diklik: 1, su: [0, 0, 1] },
  bos: { diklik: 1.5, su: [0, 0, 0] },
};

const azHareket = matchMedia("(prefers-reduced-motion: reduce)");
// Ekran geçişi sırasında requestAnimationFrame durur, bu yüzden zamanlayıcı kullanılıyor.
const biraz = () => new Promise((tamam) => setTimeout(tamam, 12));

// Pigmentin rengi, parlaklığı değiştirmeden araziye karışır.
function boyaVektoru(renk) {
  const hex = (RENKLER[renk] ?? RENKLER.kemik).hex;
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const ort = r * 0.3 + g * 0.55 + b * 0.15;
  return [r / ort, g / ort, b / ort];
}

class Motor {
  constructor() {
    this.tuval = document.createElement("canvas");
    this.gl = this.tuval.getContext("webgl2", { alpha: false, antialias: false, depth: false });
    if (!this.gl) throw new Error("WebGL2 yok");
    this.programlar = new Map();
    this.paralel = this.gl.getExtension("KHR_parallel_shader_compile");
    this.tuval.addEventListener("webglcontextlost", () => {
      if (motor === this) motor = null; // Sonraki çizim yeni bir tane açar.
      this.kayip = true;
    });
    const tampon = this.gl.createBuffer();
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, tampon);
    this.gl.bufferData(this.gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), this.gl.STATIC_DRAW);
    this.gl.enableVertexAttribArray(0);
    this.gl.vertexAttribPointer(0, 2, this.gl.FLOAT, false, 0, 0);
  }

  // Derleme uzun sürebilir; tarayıcı izin veriyorsa arka planda biter.
  program(ad, kod) {
    if (!this.programlar.has(ad)) this.programlar.set(ad, this.derle(ad, kod()));
    return this.programlar.get(ad);
  }

  async derle(ad, kod) {
    const { gl } = this;
    const p = gl.createProgram();
    const parcalar = [[gl.VERTEX_SHADER, KOSE], [gl.FRAGMENT_SHADER, kod]].map(([tur, metin]) => {
      const s = gl.createShader(tur);
      gl.shaderSource(s, metin);
      gl.compileShader(s);
      gl.attachShader(p, s);
      return s;
    });
    gl.bindAttribLocation(p, 0, "a");
    gl.linkProgram(p);
    if (this.paralel) {
      while (!this.kayip && !gl.getProgramParameter(p, this.paralel.COMPLETION_STATUS_KHR)) await biraz();
    }
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      throw new Error(`Arazi programı (${ad}) derlenemedi: ${gl.getShaderInfoLog(parcalar[1]) || gl.getProgramInfoLog(p)}`);
    }
    parcalar.forEach((s) => gl.deleteShader(s));
    const yerler = new Map();
    const yer = (n) => {
      if (!yerler.has(n)) yerler.set(n, gl.getUniformLocation(p, n));
      return yerler.get(n);
    };
    return { p, yer };
  }

  yukseklik(tur) {
    return this.program(tur, () => yukseklikKodu(tur));
  }

  async ortaklar() {
    const [aciklik, birlestir, golge] = await Promise.all([
      this.program("aciklik", () => ACIKLIK),
      this.program("birlestir", () => BIRLESTIR),
      this.program("golge", () => GOLGE),
    ]);
    return { aciklik, birlestir, golge };
  }

  doku(en, boy) {
    const { gl } = this;
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, en, boy);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    const f = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return { t, f };
  }
}

let motor = null;
function motorAl() {
  motor ??= new Motor();
  return motor;
}

// Belli boyuttaki bir harita: iki arazi tutar, birinden ötekine geçebilir.
class Sahne {
  constructor(m, ortak, en, boy) {
    Object.assign(this, { m, ortak, en, boy });
    this.eski = { y: m.doku(en, boy), a: m.doku(en, boy) };
    this.yeni = { y: m.doku(en, boy), a: m.doku(en, boy) };
    this.gecis = 1;
  }

  kos({ p, yer }, hedef, degerler, dokular = []) {
    const { gl } = this.m;
    gl.useProgram(p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, hedef);
    gl.viewport(0, 0, this.en, this.boy);
    gl.uniform2f(yer("uBoyut"), this.en, this.boy);
    gl.uniform1f(yer("uOlcek"), this.olcek);
    gl.uniform1i(yer("uDokuz"), 9);
    gl.uniform1i(yer("uAlti"), 6);
    gl.uniform1i(yer("uSekiz"), 8);
    gl.uniform1i(yer("uBes"), 5);
    dokular.forEach(([ad, d], i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, d.t);
      gl.uniform1i(yer(ad), i);
    });
    degerler(gl, yer);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  oku(gl, yer) {
    gl.uniform1f(yer("uGecis"), this.gecis);
    gl.uniform1f(yer("uDiklik"), this.diklik);
  }

  yukle(program, ayar) {
    if (this.hazir) {
      // Görünen hali "eski"ye topla, yeni araziyi ötekine yaz.
      if (this.gecis < 1) {
        const ara = { y: this.m.doku(this.en, this.boy), a: this.eski.a };
        this.kos(this.ortak.birlestir, ara.y.f, (gl, yer) => this.oku(gl, yer), [["uY0", this.eski.y], ["uY1", this.yeni.y]]);
        this.sil(this.eski.y);
        this.eski = ara;
        this.gecis = 0;
        this.aciklikYaz(this.eski, true);
      } else {
        [this.eski, this.yeni] = [this.yeni, this.eski];
      }
      this.gecis = 0;
    }
    const tur = TURLER[ayar.tur] ?? TURLER.bos;
    this.olcek = ayar.olcek ?? 1.5;
    this.diklik = tur.diklik;
    this.su = this.hazir ? this.hedefSu : tur.su;
    this.hedefSu = tur.su;
    this.kos(program, this.yeni.y.f, (gl, yer) => {
      gl.uniform1ui(yer("uTohum"), ayar.tohum >>> 0);
      gl.uniform2f(yer("uMerkez"), ORTA.x + (ayar.merkez?.x ?? 0), ORTA.y + (ayar.merkez?.y ?? 0));
    });
    this.aciklikYaz(this.yeni);
    this.hazir = true;
  }

  aciklikYaz(takim) {
    this.kos(this.ortak.aciklik, takim.a.f, (gl, yer) => {
      gl.uniform1f(yer("uGecis"), 1);
      gl.uniform1f(yer("uDiklik"), this.diklik);
    }, [["uY0", takim.y], ["uY1", takim.y]]);
  }

  boya(isik, boya, su = this.hedefSu) {
    const { tuval } = this.m;
    if (tuval.width !== this.en || tuval.height !== this.boy) {
      tuval.width = this.en;
      tuval.height = this.boy;
    }
    this.kos(this.ortak.golge, null, (gl, yer) => {
      this.oku(gl, yer);
      gl.uniform3fv(yer("uIsik"), isik);
      gl.uniform3fv(yer("uBoya"), boya);
      gl.uniform3fv(yer("uSu"), su);
      gl.uniform1i(yer("uGolgeAdim"), 44);
    }, [["uY0", this.eski.y], ["uY1", this.yeni.y], ["uA0", this.eski.a], ["uA1", this.yeni.a]]);
    return tuval;
  }

  sil({ t, f }) {
    this.m.gl.deleteTexture(t);
    this.m.gl.deleteFramebuffer(f);
  }

  birak() {
    if (this.m.kayip) return;
    for (const d of [this.eski.y, this.eski.a, this.yeni.y, this.yeni.a]) this.sil(d);
  }
}

// Tuvali ekranda kapladığı yere göre boyutlandırır.
function boyutla(tuval, netlik) {
  const { clientWidth: w, clientHeight: h } = tuval;
  if (!w || !h) return false;
  const k = Math.min(netlik, Math.sqrt(EN_COK_PIKSEL / (w * h)));
  const [en, boy] = [Math.round(w * k), Math.round(h * k)];
  if (tuval.width !== en || tuval.height !== boy) {
    tuval.width = en;
    tuval.height = boy;
  }
  return true;
}

const arsiv = new Map(); // Son çizilenler: ekranlar arasında gidip gelirken yeniden hesaplama.
const sira = []; // Çizilmeyi bekleyenler: { tuval, ayar, tamam }
let calisan = false;

async function tekKare(tuval, ayar) {
  if (!boyutla(tuval, Math.min(devicePixelRatio || 1, 1.5))) return false;
  const { width: en, height: boy } = tuval;
  const anahtar = JSON.stringify([ayar.tohum, ayar.tur, ayar.renk, ayar.olcek, ayar.merkez, en, boy]);
  const ctx = tuval.getContext("2d", { alpha: false });
  const kayitli = arsiv.get(anahtar);
  if (kayitli) {
    arsiv.delete(anahtar);
    arsiv.set(anahtar, kayitli);
    ctx.drawImage(kayitli, 0, 0);
    return true;
  }
  const m = motorAl();
  const [program, ortak] = await Promise.all([m.yukseklik(ayar.tur), m.ortaklar()]);
  if (m.kayip) return false;
  const sahne = new Sahne(m, ortak, en, boy);
  sahne.yukle(program, ayar);
  const resim = sahne.boya(ISIK, boyaVektoru(ayar.renk));
  ctx.drawImage(resim, 0, 0);
  const kopya = document.createElement("canvas");
  kopya.width = en;
  kopya.height = boy;
  kopya.getContext("2d", { alpha: false }).drawImage(resim, 0, 0);
  sahne.birak();
  arsiv.set(anahtar, kopya);
  if (arsiv.size > 14) arsiv.delete(arsiv.keys().next().value);
  return true;
}

// Haritalar birer birer çizilir ve aralarında tarayıcıya soluk aldırılır:
// kalabalık bir ekranda sayfa donmaz, haritalar sırayla belirir.
async function sirayiYurut() {
  while (sira.length) {
    const once = sira.findIndex((is) => is.ayar.once);
    const [{ tuval, ayar, tamam }] = sira.splice(Math.max(once, 0), 1);
    let oldu = false;
    if (tuval.isConnected) {
      try {
        oldu = await tekKare(tuval, ayar);
        if (oldu) tuval.classList.add("cizildi");
      } catch (hata) {
        console.warn("Arazi çizilemedi:", hata);
      }
    }
    tamam(oldu);
    await biraz();
  }
  calisan = false;
}

export function araziCiz(tuval, ayar) {
  return new Promise((tamam) => {
    const eski = sira.findIndex((is) => is.tuval === tuval);
    if (eski >= 0) sira.splice(eski, 1)[0].tamam(false); // Aynı tuvalin yalnızca son isteği çizilir.
    sira.push({ tuval, ayar, tamam });
    if (calisan) return;
    calisan = true;
    sirayiYurut();
  });
}

export function canliArazi(tuval, ilkAyar) {
  const ctx = tuval.getContext("2d", { alpha: false });
  const sakin = azHareket.matches;
  let ayar = ilkAyar;
  let boya = boyaVektoru(ayar.renk);
  let hedefBoya = boya;
  let isik = sakin ? [...ISIK] : [-0.9, 0.35, 0.1]; // Açılışta güneş ufuktan yükselir.
  let hedefIsik = [...ISIK];
  let su = null;
  let sahne = null;
  let ortak = null;
  let bitti = false;
  let calisiyor = false;
  let gecisBasi = 0;
  let istek = 0;

  const yaklas = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  const uzak = (a, b) => Math.max(...a.map((v, i) => Math.abs(v - b[i])));

  function kareCiz(an) {
    calisiyor = false;
    if (bitti || !sahne || sahne.m.kayip) return;
    if (sahne.gecis < 1) {
      const t = Math.min((an - gecisBasi) / (sakin ? 1 : 1100), 1);
      sahne.gecis = t < 1 ? t * t * (3 - 2 * t) : 1;
    }
    isik = sakin ? hedefIsik : yaklas(isik, hedefIsik, 0.055);
    boya = sakin ? hedefBoya : yaklas(boya, hedefBoya, 0.09);
    su = sakin || !su ? sahne.hedefSu : yaklas(su, sahne.hedefSu, 0.12);
    ctx.drawImage(sahne.boya(isik, boya, su), 0, 0, tuval.width, tuval.height);
    if (sahne.gecis < 1 || uzak(isik, hedefIsik) > 0.004 || uzak(boya, hedefBoya) > 0.004 || uzak(su, sahne.hedefSu) > 0.01) uyan();
  }
  function uyan() {
    if (calisiyor || bitti) return;
    calisiyor = true;
    requestAnimationFrame(kareCiz);
  }

  async function yukle() {
    const benim = ++istek;
    try {
      const m = motorAl();
      const [program, o] = await Promise.all([m.yukseklik(ayar.tur), m.ortaklar()]);
      if (bitti || benim !== istek) return;
      ortak = o;
      if (!sahne || sahne.m !== m || sahne.en !== tuval.width || sahne.boy !== tuval.height) {
        sahne?.birak();
        sahne = new Sahne(m, ortak, tuval.width, tuval.height);
        su = null;
      }
      const vardi = sahne.hazir;
      sahne.yukle(program, { ...ayar, olcek: ayar.olcek ?? (HARITA_ENI * 0.8 * tuval.height) / tuval.width });
      if (vardi) gecisBasi = performance.now();
      tuval.classList.add("cizildi");
      uyan();
    } catch (hata) {
      console.warn("Arazi çizilemedi:", hata);
    }
  }

  function imlec(olay) {
    if (olay.pointerType === "touch") return;
    const k = tuval.getBoundingClientRect();
    const x = ((olay.clientX - k.left) / k.width - 0.5) * 2;
    const y = (0.5 - (olay.clientY - k.top) / k.height) * 2;
    const r = Math.min(Math.hypot(x, y), 1);
    hedefIsik = [ISIK[0] * 0.5 + x * 0.8, ISIK[1] * 0.5 + y * 0.8, 0.44 + 0.3 * (1 - r)];
    uyan();
  }

  const boyutIzle = new ResizeObserver(() => {
    if (boyutla(tuval, 1)) yukle();
  });
  boyutIzle.observe(tuval);
  if (!sakin) window.addEventListener("pointermove", imlec, { passive: true });

  return {
    ayarla(degisen) {
      const once = ayar;
      ayar = { ...ayar, ...degisen };
      hedefBoya = boyaVektoru(ayar.renk);
      if (once.tohum !== ayar.tohum || once.tur !== ayar.tur) yukle();
      else uyan();
    },
    birak() {
      bitti = true;
      boyutIzle.disconnect();
      window.removeEventListener("pointermove", imlec);
      sahne?.birak();
    },
  };
}

// Haritada kara olan noktalardan birini seçer: { x, y }, haritanın ortasına göre.
// dolu: başka mekânların yerleri. sans: 0-1 arası sayı veren işlev.
export async function karadaYer(ayar, { dolu = [], sans = Math.random } = {}) {
  const [en, boy] = [120, 54];
  const nokta = (i, j) => ({ x: (i / en - 0.5) * HARITA_ENI, y: ((j / boy - 0.5) * HARITA_ENI * boy) / en });
  const rastgele = () => nokta((0.1 + 0.8 * sans()) * en, (0.36 + 0.5 * sans()) * boy);
  try {
    const m = motorAl();
    const [program, ortak] = await Promise.all([m.yukseklik(ayar.tur), m.ortaklar()]);
    const sahne = new Sahne(m, ortak, en, boy);
    sahne.yukle(program, { ...ayar, merkez: null, olcek: (HARITA_ENI * boy) / en });
    const { gl } = m;
    const veri = new Uint8Array(en * boy * 4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, sahne.yeni.y.f);
    gl.readPixels(0, 0, en, boy, gl.RGBA, gl.UNSIGNED_BYTE, veri);
    sahne.birak();
    const kara = [];
    for (let j = Math.round(boy * 0.36); j < boy * 0.88; j++) { // Altta dünyanın adı yazıyor.
      for (let i = Math.round(en * 0.08); i < en * 0.92; i++) {
        if (veri[(j * en + i) * 4 + 3] === 0) kara.push([i, j]);
      }
    }
    if (!kara.length) return rastgele();
    // Birkaç aday arasından ötekilere en uzak olanı seç. Adlar yana doğru yazıldığı
    // için alt alta uzaklık yan yana uzaklıktan daha değerli.
    const aday = () => nokta(...kara[Math.floor(sans() * kara.length)]);
    const acik = (n) => Math.min(...dolu.map((d) => Math.hypot((n.x - d.x) * 0.45, (n.y - d.y) * 1.4)));
    let sonuc = aday();
    for (let i = 0; dolu.length && i < 14; i++) {
      const n = aday();
      if (acik(n) > acik(sonuc)) sonuc = n;
    }
    return sonuc;
  } catch {
    return rastgele();
  }
}
