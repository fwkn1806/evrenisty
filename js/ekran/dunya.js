// Tek bir dünyanın ekranı.

import { dunyaGetir, dunyaSil } from "../depo.js";
import { hataMesaji } from "../hata.js";
import { DUNYA_TURLERI } from "../sema.js";
import { sablon } from "./ortak.js";
import { takimyildizCiz } from "./takimyildiz.js";

function silmeyiKur(parca, dunya) {
  const onay = parca.querySelector(".onay");
  const silDugmesi = onay.querySelector(".sil");
  const hataYeri = onay.querySelector(".hata");
  let siliniyor = false;

  onay.querySelector("h2").textContent = `“${dunya.ad}” silinsin mi?`;
  parca.querySelector(".sil-ac").addEventListener("click", () => {
    hataYeri.textContent = "";
    onay.showModal();
  });
  onay.querySelector(".vazgec").addEventListener("click", () => onay.close());

  silDugmesi.addEventListener("click", async () => {
    if (siliniyor) return;
    siliniyor = true;
    silDugmesi.setAttribute("aria-disabled", "true");
    hataYeri.textContent = "";
    try {
      await dunyaSil(dunya.kimlik);
      onay.close();
      location.replace("#/"); // Geri tuşu silinen dünyaya dönmesin.
    } catch (hata) {
      console.error(hata);
      hataYeri.textContent = `Dünya silinemedi. ${hataMesaji(hata)}`;
      siliniyor = false;
      silDugmesi.removeAttribute("aria-disabled");
    }
  });
}

export async function dunyaEkrani(kimlik) {
  const dunya = await dunyaGetir(kimlik);
  if (!dunya) {
    return { parca: sablon("yok"), baslik: "Bulunamadı - evrenisty" };
  }
  const parca = sablon("dunya");
  const levha = parca.querySelector(".levha");
  parca.querySelector(".dunya").dataset.tur = dunya.tur;
  parca.querySelector(".dunya-tur").textContent = DUNYA_TURLERI[dunya.tur].ad;
  parca.querySelector("h1").textContent = dunya.ad;
  const aciklama = parca.querySelector(".dunya-aciklama");
  if (dunya.aciklama) aciklama.textContent = dunya.aciklama;
  else aciklama.remove();
  levha.append(takimyildizCiz(dunya.ad));
  silmeyiKur(parca, dunya);
  return { parca, baslik: `${dunya.ad} - evrenisty` };
}
