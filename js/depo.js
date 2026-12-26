// Dünyaların durduğu yer. Şimdilik yalnızca bellekte.
// Görev 2 bu dosyanın içini IndexedDB'ye çevirecek; işlevlerin adı ve
// Promise döndürmesi aynı kalacak, böylece diğer dosyalar değişmeyecek.

const dunyalar = new Map();

export async function dunyaKaydet(dunya) {
  dunyalar.set(dunya.kimlik, structuredClone(dunya));
}

export async function dunyaGetir(kimlik) {
  const dunya = dunyalar.get(kimlik);
  return dunya ? structuredClone(dunya) : null;
}

// En yeni dünya başta.
export async function dunyalariListele() {
  return [...dunyalar.values()]
    .map((dunya) => structuredClone(dunya))
    .sort((a, b) => b.olusturma.localeCompare(a.olusturma));
}
