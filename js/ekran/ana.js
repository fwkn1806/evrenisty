// Sitenin başladığı yer: adrese göre doğru ekranı gösterir.
// Her ekran işlevi { parca, baslik } verir.

import { kayitKalici } from "../depo.js";
import { dunyaEkrani } from "./dunya.js";
import { girisEkrani } from "./giris.js";
import { hataEkrani } from "./hata.js";

const ana = document.getElementById("ana");

let sira = 0;
async function goster({ ilk = false } = {}) {
  const benim = ++sira;
  const eslesme = location.hash.match(/^#\/dunya\/([\w-]+)$/);
  let ekran;
  try {
    ekran = eslesme ? await dunyaEkrani(eslesme[1]) : await girisEkrani();
  } catch (hata) {
    console.error(hata);
    ekran = hataEkrani(hata);
  }
  if (benim !== sira) return; // Bu arada başka bir ekrana geçildi.
  document.title = ekran.baslik;
  ana.replaceChildren(ekran.parca);
  if (!ilk) {
    window.scrollTo(0, 0);
    ana.querySelector("h1[tabindex]")?.focus();
  }
}

async function kayitUyarisi() {
  try {
    if (await kayitKalici()) return;
  } catch {
    return; // Hata ekranı zaten durumu anlatıyor.
  }
  const uyari = document.querySelector(".uyari");
  uyari.textContent = "Tarayıcın kayıt tutulmasına izin vermiyor: sayfayı kapatınca dünyaların silinir.";
  uyari.classList.add("hata");
}

window.addEventListener("hashchange", () => goster());
goster({ ilk: true });
kayitUyarisi();
