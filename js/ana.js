import { DUNYA_TURLERI, adiDuzelt, yeniDunya } from "./sema.js";
import { dunyaGetir, dunyaKaydet, dunyalariListele } from "./depo.js";
import { takimyildizCiz, yildizlar } from "./takimyildiz.js";

const ana = document.getElementById("ana");
const ORNEK_AD = "evrenisty";

const sablon = (ad) => document.getElementById(`sablon-${ad}`).content.cloneNode(true);

function dunyaSatiri(dunya) {
  const li = document.createElement("li");
  const a = document.createElement("a");
  a.href = `#/dunya/${dunya.kimlik}`;
  a.dataset.tur = dunya.tur;

  const ad = document.createElement("span");
  ad.className = "satir-ad";
  ad.textContent = dunya.ad;
  const tur = document.createElement("span");
  tur.className = "satir-tur";
  tur.textContent = DUNYA_TURLERI[dunya.tur].ad;

  a.append(takimyildizCiz(dunya.ad, { arkaplan: false }), ad, tur);
  li.append(a);
  return li;
}

async function girisEkrani() {
  const dunyalar = await dunyalariListele();
  const parca = sablon("giris");
  const form = parca.querySelector("form");
  const levha = parca.querySelector(".levha");
  const hata = parca.querySelector("#ad-hata");
  const turler = parca.querySelector(".turler");

  Object.entries(DUNYA_TURLERI).forEach(([anahtar, tur], i) => {
    const etiket = document.createElement("label");
    etiket.dataset.tur = anahtar;
    const girdi = document.createElement("input");
    girdi.type = "radio";
    girdi.name = "tur";
    girdi.value = anahtar;
    girdi.checked = i === 0;
    const ad = document.createElement("span");
    ad.className = "tur-ad";
    ad.textContent = tur.ad;
    const ipucu = document.createElement("span");
    ipucu.className = "tur-ipucu";
    ipucu.textContent = tur.ipucu;
    etiket.append(girdi, ad, ipucu);
    turler.append(etiket);
  });

  let oncekiAd = "";
  const ciz = () => {
    const ad = adiDuzelt(form.elements.ad.value);
    const uzatildi = ad.startsWith(oncekiAd);
    levha.replaceChildren(takimyildizCiz(ad || ORNEK_AD, {
      yeniBaslangic: ad && uzatildi ? yildizlar(oncekiAd).length : Infinity,
    }));
    levha.classList.toggle("ornek", !ad);
    levha.dataset.tur = form.elements.tur.value;
    oncekiAd = ad;
  };

  form.elements.ad.addEventListener("input", () => {
    if (adiDuzelt(form.elements.ad.value)) {
      hata.textContent = "";
      form.elements.ad.removeAttribute("aria-invalid");
    }
    ciz();
  });
  turler.addEventListener("change", () => {
    levha.dataset.tur = form.elements.tur.value;
  });

  form.addEventListener("submit", async (olay) => {
    olay.preventDefault();
    if (!adiDuzelt(form.elements.ad.value)) {
      hata.textContent = "Dünyana bir ad yaz.";
      form.elements.ad.setAttribute("aria-invalid", "true");
      form.elements.ad.focus();
      return;
    }
    const dunya = yeniDunya({
      ad: form.elements.ad.value,
      tur: form.elements.tur.value,
      aciklama: form.elements.aciklama.value,
    });
    await dunyaKaydet(dunya);
    location.hash = `#/dunya/${dunya.kimlik}`;
  });

  ciz();
  if (dunyalar.length) {
    parca.querySelector(".dunyalar").hidden = false;
    parca.querySelector(".dunya-listesi").append(...dunyalar.map(dunyaSatiri));
  }
  document.title = "evrenisty";
  return parca;
}

async function dunyaEkrani(kimlik) {
  const dunya = await dunyaGetir(kimlik);
  if (!dunya) {
    document.title = "Bulunamadı - evrenisty";
    return sablon("yok");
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
  document.title = `${dunya.ad} - evrenisty`;
  return parca;
}

let sira = 0;
async function goster({ ilk = false } = {}) {
  const benim = ++sira;
  const eslesme = location.hash.match(/^#\/dunya\/([\w-]+)$/);
  const ekran = eslesme ? await dunyaEkrani(eslesme[1]) : await girisEkrani();
  if (benim !== sira) return; // bu arada başka bir ekrana geçildi
  ana.replaceChildren(ekran);
  if (!ilk) {
    window.scrollTo(0, 0);
    ana.querySelector("h1[tabindex]")?.focus();
  }
}

window.addEventListener("hashchange", () => goster());
goster({ ilk: true });
