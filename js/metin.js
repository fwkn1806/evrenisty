// Metinle ilgili küçük işler.

const SADELER = { ı: "i", ş: "s", ğ: "g", ç: "c", ö: "o", ü: "u", â: "a", î: "i", û: "u" };

// Aramada "sehir" yazınca "Şehir" de bulunsun diye harfleri sadeleştirir.
export function katla(metin) {
  return String(metin ?? "")
    .toLocaleLowerCase("tr")
    .replace(/[ışğçöüâîû]/g, (h) => SADELER[h])
    .normalize("NFD")
    .replace(/\p{M}/gu, "");
}

// Metinden 32 bitlik sayı: aynı metin her zaman aynı sayıyı verir.
export function tohumla(metin) {
  let h = 2166136261;
  for (const harf of String(metin)) h = Math.imul(h ^ harf.codePointAt(0), 16777619);
  h ^= h >>> 16;
  h = Math.imul(h, 2246822507);
  h ^= h >>> 13;
  h = Math.imul(h, 3266489909);
  return (h ^ (h >>> 16)) >>> 0;
}

// Tohumdan 0-1 arası sayılar üreten işlev.
export function sansUret(tohum) {
  let t = tohum >>> 0;
  return () => {
    t = (t + 0x6d2b79f5) | 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export function sozcukSay(metin) {
  return (String(metin).match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu) ?? []).length;
}
