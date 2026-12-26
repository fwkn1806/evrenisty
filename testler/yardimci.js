// Hem Node'da hem tarayıcıda çalışan küçük doğrulama işlevleri.

export function dogru(kosul, aciklama = "Beklenen koşul sağlanmadı") {
  if (!kosul) throw new Error(aciklama);
}

// Alanların sırası önemli olmasın diye nesneleri alfabetik yazar.
const sirali = (_, deger) => (deger && typeof deger === "object" && !Array.isArray(deger)
  ? Object.fromEntries(Object.entries(deger).sort(([a], [b]) => (a < b ? -1 : 1)))
  : deger);

export function esit(gelen, beklenen, aciklama = "Değerler farklı") {
  const a = JSON.stringify(gelen, sirali);
  const b = JSON.stringify(beklenen, sirali);
  if (a !== b) throw new Error(`${aciklama}\n  gelen:    ${a}\n  beklenen: ${b}`);
}

// Söz verilen işin hata vermesini bekler ve hatayı döndürür.
export async function hataBekle(soz, kod) {
  let hata;
  try {
    await soz;
  } catch (e) {
    hata = e;
  }
  dogru(hata, `Hata bekleniyordu: ${kod ?? "herhangi biri"}`);
  if (kod) esit(hata.kod, kod, `Yanlış hata: ${hata}`);
  return hata;
}
