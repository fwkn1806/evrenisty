// Kullanıcının verdiği resmi alır, küçültür ve kayda hazır hale getirir.

import { EvrenHatasi } from "../hata.js";
import { h } from "./ortak.js";

const TURLER = ["image/png", "image/jpeg", "image/webp", "image/avif", "image/gif", "image/bmp"];
const EN_BUYUK_DOSYA = 40 * 1024 * 1024;
const EN_UZUN_KENAR = 2200;
const KUCUK_KENAR = 960;

const blobYap = (tuval, tur, nitelik) => new Promise((tamam) => tuval.toBlob(tamam, tur, nitelik));

function saydamMi(resim) {
  const t = h("canvas", { width: 48, height: 48 });
  const ctx = t.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(resim, 0, 0, 48, 48);
  const { data } = ctx.getImageData(0, 0, 48, 48);
  for (let i = 3; i < data.length; i += 4) if (data[i] < 250) return true;
  return false;
}

// Resmi en uzun kenarı bu kadar olacak şekilde küçültür: { blob, en, boy }
async function kucult(resim, kenar, saydam) {
  const k = Math.min(1, kenar / Math.max(resim.width, resim.height));
  const [en, boy] = [Math.max(1, Math.round(resim.width * k)), Math.max(1, Math.round(resim.height * k))];
  const tuval = h("canvas", { width: en, height: boy });
  const ctx = tuval.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(resim, 0, 0, en, boy);
  let blob = await blobYap(tuval, "image/webp", 0.86);
  // Safari WebP yazamaz, istenince PNG verir; saydam değilse JPEG çok daha küçüktür.
  if (blob?.type !== "image/webp") blob = saydam ? await blobYap(tuval, "image/png") : await blobYap(tuval, "image/jpeg", 0.88);
  if (!blob) throw new EvrenHatasi("GORSEL_BOZUK", "Bu resim işlenemedi.");
  return { blob, en, boy };
}

// { kimlik, blob, kucuk, en, boy }. kucuk: listeler için hafif kopya, resim zaten küçükse null.
export async function gorselAl(dosya) {
  if (!TURLER.includes(dosya.type)) {
    throw new EvrenHatasi("GORSEL_TUR", "Bu dosya bir resim değil. PNG, JPEG, WebP, AVIF ya da GIF seç.");
  }
  if (dosya.size > EN_BUYUK_DOSYA) throw new EvrenHatasi("GORSEL_BUYUK", "Bu resim çok büyük. 40 MB'tan küçük bir resim seç.");
  let resim;
  try {
    resim = await createImageBitmap(dosya);
  } catch (neden) {
    throw new EvrenHatasi("GORSEL_BOZUK", "Bu resim açılamadı. Dosya bozuk olabilir.", neden);
  }
  try {
    const saydam = dosya.type !== "image/jpeg" && saydamMi(resim);
    const buyuk = await kucult(resim, EN_UZUN_KENAR, saydam);
    const kucuk = Math.max(buyuk.en, buyuk.boy) > KUCUK_KENAR * 1.25 ? (await kucult(resim, KUCUK_KENAR, saydam)).blob : null;
    return { kimlik: crypto.randomUUID(), ...buyuk, kucuk };
  } finally {
    resim.close();
  }
}

export function dosyaSec() {
  return new Promise((tamam) => {
    const girdi = h("input", { type: "file", accept: TURLER.join(","), onchange: () => tamam(girdi.files[0] ?? null), oncancel: () => tamam(null) });
    girdi.click();
  });
}

// Üstüne resim bırakılınca islev(dosya) çağrılır.
export function birakmaAlani(oge, islev) {
  const dosyali = (olay) => [...(olay.dataTransfer?.types ?? [])].includes("Files");
  let derinlik = 0;
  oge.addEventListener("dragenter", (olay) => {
    if (!dosyali(olay)) return;
    derinlik += 1;
    oge.classList.add("birakiliyor");
  });
  oge.addEventListener("dragover", (olay) => {
    if (dosyali(olay)) olay.preventDefault();
  });
  oge.addEventListener("dragleave", (olay) => {
    if (dosyali(olay) && --derinlik <= 0) {
      derinlik = 0;
      oge.classList.remove("birakiliyor");
    }
  });
  oge.addEventListener("drop", (olay) => {
    if (!dosyali(olay)) return;
    olay.preventDefault();
    derinlik = 0;
    oge.classList.remove("birakiliyor");
    const dosya = olay.dataTransfer.files[0];
    if (dosya) islev(dosya);
  });
}
