// Kabartma haritanın GLSL kodu. Hesap üç adımda yapılır:
//   1. YUKSEKLIK  Tohumdan araziyi üretir. Her dünya türünün kendi arazisi vardır.
//   2. ACIKLIK    Her noktanın gökyüzünü ne kadar gördüğünü bulur (vadiler koyulaşır).
//   3. GOLGE      Işığı, düşen gölgeleri, denizi ve sisi boyar.
//
// Rastgelelik tam sayılarla üretilir, bu yüzden aynı tohum her ekran kartında
// aynı araziyi verir. Döngü sınırları bilerek uniform olarak geliyor: sabit
// yazılınca Windows'taki derleyici döngüleri açıp dakikalarca uğraşabiliyor.

export const KOSE = `#version 300 es
in vec2 a;
void main() { gl_Position = vec4(a, 0.0, 1.0); }`;

const BAS = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
uniform vec2 uBoyut;
uniform float uOlcek;
`;

const GURULTU = `
uniform uint uTohum;
uniform vec2 uMerkez;
uniform int uDokuz;
uniform int uAlti;
out vec4 cikis;

uvec2 karistir(uvec2 v) {
  v = v * 1664525u + 1013904223u;
  v.x += v.y * 1664525u; v.y += v.x * 1664525u;
  v ^= v >> 16u;
  v.x += v.y * 1664525u; v.y += v.x * 1664525u;
  v ^= v >> 16u;
  return v;
}
vec2 sans(ivec2 p, uint k) {
  uvec2 q = karistir(uvec2(p + ivec2(32768)) ^ uvec2(uTohum + k * 7919u, (uTohum ^ k) * 2654435761u));
  return vec2(q >> 8u) / 16777215.0;
}
mat2 dondur(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
vec2 yon(ivec2 p, uint k) { float a = sans(p, k).x * 6.2831853; return vec2(cos(a), sin(a)); }

// Gürültü ve türevi: (değer, d/dx, d/dy)
vec3 gurultu(vec2 p, uint k) {
  ivec2 i = ivec2(floor(p));
  vec2 f = fract(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  vec2 du = 30.0 * f * f * (f * (f - 2.0) + 1.0);
  vec2 ga = yon(i, k), gb = yon(i + ivec2(1, 0), k), gc = yon(i + ivec2(0, 1), k), gd = yon(i + ivec2(1, 1), k);
  float a = dot(ga, f), b = dot(gb, f - vec2(1, 0)), c = dot(gc, f - vec2(0, 1)), d = dot(gd, f - vec2(1, 1));
  float m = a - b - c + d;
  vec2 t = ga + u.x * (gb - ga) + u.y * (gc - ga) + u.x * u.y * (ga - gb - gc + gd) + du * (u.yx * m + vec2(b, c) - a);
  return 1.45 * vec3(a + u.x * (b - a) + u.y * (c - a) + u.x * u.y * m, t);
}
vec3 yigin(vec2 p, int n, uint k) {
  vec3 t = vec3(0.0);
  float a = 0.5, f = 1.0;
  for (int i = 0; i < n; i++) {
    vec3 g = gurultu(p * f, k + uint(i));
    t += a * vec3(g.x, f * g.yz);
    a *= 0.5; f *= 2.03;
  }
  return t;
}
`;

// Akarsuların yamaçta açtığı oluklar ve sıradağlar.
const DAGLAR = `
vec3 oluk(vec2 p, vec2 d, uint k) {
  ivec2 i = ivec2(floor(p));
  vec2 f = fract(p);
  vec3 t = vec3(0.0);
  float w = 0.0;
  for (int n = 0; n < uDokuz; n++) {
    ivec2 o = ivec2(n % 3 - 1, n / 3 - 1);
    vec2 r = f - vec2(o) - sans(i + o, k);
    float q = exp(-dot(r, r) * 2.4), z = dot(r, d) * 6.2831853;
    t += q * vec3(cos(z), -sin(z) * d * 6.2831853);
    w += q;
  }
  return t / w;
}
// Gürültünün sıfır çizgisi boyunca uzanan sırt: (0..1, türev)
vec3 sirt(vec2 p, uint k, float en) {
  vec3 n = gurultu(p, k);
  float q = sqrt(n.x * n.x + 0.0016), v = max(1.0 - en * q, 0.0);
  return vec3(v * v, 2.0 * v * (-en * n.x / q * n.yz));
}
// Eğim yönünde, gittikçe küçülen vadiler açar.
float asindir(vec2 p, vec3 b, float f, float a, float guc) {
  float h = b.x;
  vec2 e = b.yz;
  for (int i = 0; i < uAlti; i++) {
    float L = length(e);
    vec2 d = vec2(e.y, -e.x) / max(L, 1e-4) * min(L * 0.75, 1.0) * guc;
    vec3 g = oluk(p * f, d, 31u + uint(i));
    float k = a * smoothstep(0.02, 0.75, L);
    h += (g.x - 0.15) * k;
    e += g.yz * f * k * 0.7;
    a *= 0.5; f *= 1.95;
  }
  return h;
}
float siradag(vec2 p, vec2 w) {
  vec3 r1 = sirt(p * 1.45 + w * 1.5, 41u, 1.55), r2 = sirt(p * 3.1 + w, 43u, 1.5), r3 = sirt(p * 6.3 + w, 44u, 1.4);
  float k2 = 0.16 + 0.32 * r1.x, k3 = 0.03 + 0.12 * r1.x;
  vec3 b = vec3(r1.x * 0.62 + r2.x * k2 + r3.x * k3, r1.yz * 1.45 * 0.62 + r2.yz * 3.1 * k2 + r3.yz * 6.3 * k3);
  return asindir(p, b, 9.0, 0.13, 1.05);
}
`;

// Her arazi "float yer(vec2 p, float px, out float su)" tanımlar.
// su: suyun derinliği ya da varlığı, karada 0.
const ARAZILER = {
  // Kıyılar, sıradağlar, engebeli ovalar
  fantastik: `${DAGLAR}
float yer(vec2 p, float px, out float su) {
  vec2 w = vec2(gurultu(p * 0.8, 3u).x, gurultu(p * 0.8 + 9.7, 4u).x) * 0.30;
  float kita = yigin(p * 0.80 + w, 6, 1u).x + 0.09;
  if (kita < 0.0) {
    float yumusak = yigin(p * 0.80 + w, 2, 1u).x + 0.09;
    su = max(mix(-kita, max(-yumusak, -kita * 0.5), smoothstep(0.0, 0.10, -kita)), 0.0005);
    return -0.004;
  }
  su = 0.0;
  float ic = smoothstep(0.0, 0.26, kita);
  float bolge = smoothstep(-0.30, 0.34, yigin(p * 0.85 + w + 4.1, 3, 21u).x) * ic;
  float h = max(siradag(p * 1.12 + w * 0.3, w) - (1.0 - bolge) * 0.78, 0.0);
  h = h * h / (h + 0.05);
  vec3 t = yigin(p * 2.6 + w, 3, 61u);
  float ova = asindir(p * 1.3 + 2.0, vec3(0.5 + 0.9 * t.x, t.yz * 1.8), 7.0, 0.17, 0.9);
  return 0.002 + min(kita * 0.06, 0.02) + h * 0.215 + ova * 0.026 * ic;
}`,

  // Kraterli, havasız bir yüzey ve tek bir yarık
  bilimkurgu: `
float krater(vec2 p, uint k, float yogun) {
  ivec2 i = ivec2(floor(p));
  vec2 f = fract(p);
  float t = 0.0;
  for (int n = 0; n < uDokuz; n++) {
    ivec2 o = ivec2(n % 3 - 1, n / 3 - 1);
    vec2 c = sans(i + o, k), q = sans(i + o, k + 50u);
    float r = mix(0.10, 0.46, q.y * q.y);
    float d = length(f - vec2(o) - 0.2 - 0.6 * c) / r;
    float yas = 0.35 + 0.65 * sans(i + o, k + 90u).x;
    float h = d < 1.0 ? (max(d * d, 0.10 + 0.10 * q.x) - 1.0) * 0.55 : 0.0;
    h += 0.32 * exp(-pow((d - 1.0) / 0.16, 2.0));
    h += 0.10 * exp(-max(d - 1.0, 0.0) * 2.6) * step(1.0, d);
    h += r > 0.3 ? 0.30 * exp(-d * d * 45.0) : 0.0;
    t += q.x > yogun ? 0.0 : h * r * yas;
  }
  return t;
}
float yer(vec2 p, float px, out float su) {
  su = 0.0;
  vec2 w = vec2(gurultu(p * 1.3, 3u).x, gurultu(p * 1.3 + 5.0, 4u).x) * 0.12, q = p + w * 0.25;
  float h = yigin(p * 1.1, 6, 1u).x * 0.22;
  vec3 y = gurultu(p * 0.55 + w * 1.6, 8u);
  float c = abs(y.x + 0.22 * gurultu(p * 2.3 + w, 9u).x + 0.05 * gurultu(p * 9.0, 10u).x) / max(length(y.yz), 0.5);
  float gen = 0.012 + 0.055 * smoothstep(-0.1, 0.6, gurultu(p * 0.9 + 3.3, 12u).x);
  h -= 0.075 * (1.0 - smoothstep(gen * 0.35, gen, c));
  h += krater(q * 1.05, 101u, 0.66) * 0.50 + krater(q * 2.5, 102u, 0.60) * 0.27 + krater(q * 5.6, 103u, 0.55) * 0.125;
  h += krater(q * 12.5, 104u, 0.5) * 0.056 + krater(q * 27.0, 105u, 0.5) * 0.025;
  return h * 0.9 + yigin(p * 22.0, 3, 60u).x * 0.005;
}`,

  // Mahallelere bölünmüş bir şehir: sokaklar, avlular, kuleler, nehir
  modern: `
float yer(vec2 p, float px, out float su) {
  vec2 w = vec2(gurultu(p * 0.6, 3u).x, gurultu(p * 0.6 + 7.0, 4u).x);
  float nehir = gurultu(p * 0.55 + w * 0.45 + 2.3, 5u).x + 0.10 * gurultu(p * 1.7, 6u).x;
  float ng = 0.045 + 0.02 * w.x;
  su = smoothstep(ng + 0.006, ng, abs(nehir));
  float taban = yigin(p * 0.7, 3, 1u).x * 0.10;

  vec2 v = p * 1.35 + w * 0.5;
  ivec2 i = ivec2(floor(v)), id = ivec2(0);
  vec2 f = fract(v);
  float d1 = 9.0, d2 = 9.0;
  for (int n = 0; n < uDokuz; n++) {
    ivec2 o = ivec2(n % 3 - 1, n / 3 - 1);
    vec2 r = vec2(o) + 0.15 + 0.7 * sans(i + o, 7u) - f;
    float d = dot(r, r);
    if (d < d1) { d2 = d1; d1 = d; id = i + o; } else if (d < d2) d2 = d;
  }
  float cadde = (sqrt(d2) - sqrt(d1)) / 1.35;
  vec2 ka = sans(id, 8u);
  vec2 q = dondur((ka.x - 0.5) * 1.5) * p;
  vec2 B = mix(vec2(0.085, 0.055), vec2(0.05, 0.12), ka.y);
  vec2 bi = floor(q / B), l = q - bi * B;
  ivec2 bid = ivec2(bi) + id * 131;
  vec2 mn = vec2(0.00425), mx = B - 0.00425;
  uint s = 0u;
  for (int k = 0; k < uAlti - 2; k++) {
    vec2 g = mx - mn, r = sans(bid * 3 + ivec2(int(s) * 17, k), 200u + uint(k));
    if (max(g.x, g.y) < 0.017 + 0.016 * r.y) break;
    float t = 0.34 + 0.32 * r.x;
    if (g.x > g.y) {
      float c = mn.x + g.x * t;
      if (l.x < c) mx.x = c; else { mn.x = c; s = s * 2u + 1u; }
    } else {
      float c = mn.y + g.y * t;
      if (l.y < c) mx.y = c; else { mn.y = c; s = s * 2u + 2u; }
    }
    s = s * 3u + 1u;
  }
  vec2 hs = sans(bid * 5 + ivec2(int(s) * 29, int(s)), 300u), pay = min(l - mn, mx - l);
  float ic = min(pay.x, pay.y) - 0.0012;
  float bina = smoothstep(-px * 0.7, px * 0.7, ic);
  float merkez = smoothstep(0.55, -0.35, length((p - uMerkez - (sans(ivec2(5), 9u) - 0.5) * 0.9) * 1.1) + 0.35 * w.y);
  float H = 0.012 + 0.030 * hs.x + (hs.y > 0.80 ? 0.22 * hs.x * merkez : 0.0) + 0.05 * merkez * hs.y;
  if (hs.x > 0.93) H *= 0.15;
  H *= 1.0 - 0.8 * smoothstep(0.0, px * 1.5, ic - 0.009) * step(0.45, hs.x) * step(hs.y, 0.55);
  float park = step(0.86, sans(id * 7 + ivec2(bi / 3.0), 400u).x);
  H = mix(H, 0.004 + 0.010 * max(gurultu(p * 60.0, 70u).x, 0.0), park);
  bina *= smoothstep(0.010, 0.010 + px * 1.5, cadde) * smoothstep(ng + 0.018, ng + 0.022, abs(nehir));
  return su > 0.5 ? taban - 0.012 : taban + bina * H;
}`,

  // Sisin içinden yükselen zirveler
  murim: `${DAGLAR}
float yer(vec2 p, float px, out float su) {
  su = 0.0;
  vec2 w = vec2(gurultu(p * 1.1, 3u).x, gurultu(p * 1.1 + 4.0, 4u).x) * 0.20;
  return siradag(p, w) * 0.24;
}`,

  // Henüz şekillenmemiş kum
  bos: `
float yer(vec2 p, float px, out float su) {
  su = 0.0;
  vec2 q = dondur(0.5 + (sans(ivec2(3), 2u).x - 0.5) * 1.4) * p;
  float w = gurultu(q * vec2(0.7, 1.1), 3u).x + 0.35 * gurultu(q * 2.3, 4u).x;
  float t = q.x * 2.6 + w * 1.35 + 0.25 * gurultu(q * vec2(1.0, 3.0), 6u).x, f = fract(t);
  float s = f < 0.74 ? smoothstep(0.0, 0.74, f) * 0.98 : 1.0 - smoothstep(0.74, 1.0, f);
  s = mix(s, 0.5 - 0.5 * cos(f * 6.2831), 0.25);
  float g = 0.55 + 0.6 * gurultu(vec2(floor(t) * 3.7, q.y * 1.3), 7u).x;
  float h = s * 0.085 * clamp(g, 0.12, 1.2) + yigin(p * 0.9, 3, 1u).x * 0.16;
  return h + 0.0014 * sin((q.x + w * 0.25 + 0.02 * gurultu(q * 9.0, 8u).x) * 260.0) * (0.3 + s);
}`,
};

// Yükseklik 24 bit olarak üç renk kanalına, su dördüncüye yazılır. Böylece
// kayan noktalı doku desteklemeyen telefonlarda da çalışır.
export const yukseklikKodu = (tur) => `${BAS}${GURULTU}${ARAZILER[tur]}
void main() {
  vec2 p = (gl_FragCoord.xy - 0.5 * uBoyut) / uBoyut.y * uOlcek + uMerkez;
  float su;
  float h = yer(p, uOlcek / uBoyut.y, su);
  uint v = uint(clamp(h * 0.25 + 0.5, 0.0, 1.0) * 16777215.0);
  cikis = vec4(float(v >> 16u), float((v >> 8u) & 255u), float(v & 255u), 0.0) / 255.0;
  cikis.a = clamp(su * ${tur === "fantastik" ? "2.2" : "1.0"}, 0.0, 1.0);
}`;

const OKU = `
uniform sampler2D uY0;
uniform sampler2D uY1;
uniform float uGecis;
uniform float uDiklik;
out vec4 cikis;
float coz(vec4 c) { c *= 255.0; return ((c.r * 65536.0 + c.g * 256.0 + c.b) / 16777215.0 - 0.5) * 4.0; }
vec2 oku(ivec2 p) {
  p = clamp(p, ivec2(0), ivec2(uBoyut) - 1);
  vec4 b = texelFetch(uY1, p, 0);
  if (uGecis >= 1.0) return vec2(coz(b), b.a);
  vec4 a = texelFetch(uY0, p, 0);
  return mix(vec2(coz(a), a.a), vec2(coz(b), b.a), uGecis);
}
float Y(ivec2 p) { return oku(p).x; }
`;

export const ACIKLIK = `${BAS}${OKU}
uniform int uSekiz;
uniform int uBes;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  float px = uOlcek / uBoyut.y, h = Y(p), t = 0.0;
  for (int a = 0; a < uSekiz; a++) {
    float A = float(a) * 0.7853982 + 0.3, engel = 0.0;
    vec2 d = vec2(cos(A), sin(A));
    for (int s = 1; s <= uBes; s++) {
      float r = float(s * s) * uBoyut.y * 0.0032 + 1.0;
      engel = max(engel, (Y(p + ivec2(d * r)) - h) * uDiklik / (r * px));
    }
    t += 1.0 / (1.0 + engel * engel * 1.6 + engel * 0.6);
  }
  cikis = vec4(t / 8.0, 0.0, 0.0, 1.0);
}`;

// İki araziyi tek dokuda birleştirir: geçiş yarıdayken yeni geçiş başlarsa lazım.
export const BIRLESTIR = `${BAS}${OKU}
void main() {
  vec2 o = oku(ivec2(gl_FragCoord.xy));
  uint v = uint(clamp(o.x * 0.25 + 0.5, 0.0, 1.0) * 16777215.0);
  cikis = vec4(float(v >> 16u), float((v >> 8u) & 255u), float(v & 255u), 0.0) / 255.0;
  cikis.a = o.y;
}`;

export const GOLGE = `${BAS}${OKU}
uniform sampler2D uA0;
uniform sampler2D uA1;
uniform vec3 uIsik;
uniform vec3 uBoya;
uniform vec3 uSu;    // deniz, nehir, sis: hangisi varsa 1
uniform int uGolgeAdim;
float tane(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  float px = uOlcek / uBoyut.y;
  vec2 o = oku(p);
  float h = o.x, su = o.y;
  vec2 g = vec2(Y(p + ivec2(1, 0)) - Y(p - ivec2(1, 0)), Y(p + ivec2(0, 1)) - Y(p - ivec2(0, 1))) / (2.0 * px) * uDiklik;
  vec3 n = normalize(vec3(-g, 1.0)), L = normalize(uIsik);
  float acik = texelFetch(uA1, p, 0).r;
  if (uGecis < 1.0) acik = mix(texelFetch(uA0, p, 0).r, acik, uGecis);

  // Işığa doğru yürü, arada daha yüksek bir yer varsa burası gölgede.
  vec2 yol = normalize(uIsik.xy);
  float egim = uIsik.z / length(uIsik.xy), golge = 1.0, r = 1.2 + 0.6 * tane(gl_FragCoord.xy);
  for (int s = 0; s < uGolgeAdim; s++) {
    float fark = (Y(p + ivec2(yol * r + 0.5)) - h) * uDiklik - r * px * egim;
    golge = min(golge, 1.0 - clamp(fark / (r * px * 0.30 + 0.003), 0.0, 1.0));
    r = r * 1.115 + 0.55;
  }

  float duz = max(dot(n, L), 0.0) * golge, yan = max(dot(n, normalize(vec3(-L.y, L.x, 0.9))), 0.0);
  float isik = 0.12 * acik + 0.80 * duz * mix(0.55, 1.0, acik) + 0.10 * yan * acik;
  vec3 c = mix(vec3(0.080, 0.080, 0.078), vec3(0.655, 0.648, 0.628), pow(clamp(isik, 0.0, 1.0), 1.30));
  c = mix(c, c * uBoya, 0.40) * 0.80;

  if (uSu.x > 0.0 && su > 0.0) {
    float k = su / 2.2, cz = k * 30.0, fw = fwidth(cz);
    float cizgi = 1.0 - smoothstep(0.4, 1.5, abs(fract(cz - 0.5) - 0.5) / max(fw, 1e-4));
    vec3 deniz = vec3(0.068, 0.069, 0.069) + 0.026 * exp(-k * 5.5) + 0.085 * cizgi * exp(-k * 7.0) * (1.0 - smoothstep(0.35, 0.8, fw));
    c = mix(c, mix(deniz, deniz * uBoya, 0.3) * mix(0.72, 1.0, golge), smoothstep(0.0, 0.0012, su));
  }
  if (uSu.y > 0.0) c = mix(c, vec3(0.060, 0.061, 0.061) * mix(0.6, 1.0, golge), smoothstep(0.35, 0.65, su));
  if (uSu.z > 0.0) {
    vec3 sis = mix(vec3(0.205, 0.204, 0.200), vec3(0.205, 0.204, 0.200) * uBoya, 0.35);
    c = mix(c, sis, (1.0 - smoothstep(0.035, 0.105, h)) * 0.97 * uSu.z);
  }
  c += (tane(gl_FragCoord.xy + 0.7) - 0.5) / 255.0 * 1.6; // Koyu tonlarda basamak oluşmasın.
  cikis = vec4(c, 1.0);
}`;
