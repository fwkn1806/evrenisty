// Kayıtlara ulaşılamadığında çıkan ekran.

import { hataMesaji } from "../hata.js";
import { sablon } from "./ortak.js";

export function hataEkrani(hata) {
  const parca = sablon("hata");
  parca.querySelector(".hata-mesaji").textContent = hataMesaji(hata);
  parca.querySelector("button").addEventListener("click", () => location.reload());
  return { parca, baslik: "Açılamadı - evrenisty" };
}
