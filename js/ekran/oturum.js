// Açık dünyanın bellekteki hali ve otomatik kayıt.
//
//   oturum.dunya                  Ekranda görünen, en güncel hal
//   oturum.yaz(kimlik, degisim)   Yazarken: ekran hemen, kayıt kısa bir
//                                 duraklamada değişir. kimlik: kart ya da "dunya"
//   oturum.degistir(islev, gor)   Tek seferlik işler: ekleme, silme, bağ
//   oturum.bosalt()               Bekleyen yazıları hemen kaydeder
//   oturum.geriGetir()            Depodan silinmiş dünyayı ekrandaki haliyle yeniden kaydeder
//   oturum.dinle(islev)           Olaylar: { tur: "yazi" | "yapi" | "kayit" | "durum" }
//
// Kayıt başarısız olursa yazılanlar bekleyenlerde kalır ve yeniden denenir.

import { dunyaDegistir, dunyaEkle, dunyaGetir, gorselleriTemizle } from "../depo.js";
import { dunyaDuzenle, kartBul, kartDegistir, kartEkle } from "../islem.js";

const DURAKLAMA = 450;
const EN_UZUN = 2500;
const YENIDEN = 6000;

// Bekleyen değişiklikleri bir dünyaya uygular. Üstünde yazılan kart başka bir
// sekmede silinmişse yazılanlar kaybolmasın diye kart geri konur.
function uygula(dunya, bekleyen, yerel) {
  let sonuc = dunya;
  for (const [kimlik, degisim] of bekleyen) {
    if (kimlik === "dunya") sonuc = dunyaDuzenle(sonuc, degisim);
    else {
      if (!kartBul(sonuc, kimlik)) {
        const kart = yerel && kartBul(yerel, kimlik);
        if (!kart) continue;
        sonuc = kartEkle(sonuc, kart);
      }
      sonuc = kartDegistir(sonuc, kimlik, degisim);
    }
  }
  return sonuc;
}

class Oturum {
  #dinleyenler = new Set();
  #bekleyen = new Map();
  #sira = Promise.resolve();
  #saat = 0;
  #ilkYazi = 0;

  constructor(dunya) {
    this.dunya = dunya;
    this.durum = "kayitli"; // kayitli, bekliyor, kaydediliyor, hata
    this.hata = null;
  }

  dinle(islev) {
    this.#dinleyenler.add(islev);
    return () => this.#dinleyenler.delete(islev);
  }

  #haber(olay) {
    for (const islev of [...this.#dinleyenler]) islev(olay);
  }

  #durumYaz(durum, hata = null) {
    this.durum = durum;
    this.hata = hata;
    this.#haber({ tur: "durum" });
  }

  get kaydedilmemis() {
    return this.#bekleyen.size > 0 || this.durum === "kaydediliyor";
  }

  yaz(kimlik, degisim) {
    this.dunya = uygula(this.dunya, new Map([[kimlik, degisim]]));
    this.#bekleyen.set(kimlik, { ...this.#bekleyen.get(kimlik), ...degisim });
    this.#haber({ tur: "yazi", kimlik, alanlar: Object.keys(degisim) });
    if (this.durum !== "bekliyor") this.#durumYaz("bekliyor");
    const an = Date.now();
    this.#ilkYazi ||= an;
    this.#kur(Math.max(0, Math.min(DURAKLAMA, this.#ilkYazi + EN_UZUN - an)));
  }

  #kur(ms) {
    clearTimeout(this.#saat);
    this.#saat = setTimeout(() => this.bosalt(), ms);
  }

  #yerlestir(kayit) {
    this.dunya = uygula(kayit, this.#bekleyen, this.dunya);
  }

  bosalt() {
    clearTimeout(this.#saat);
    this.#ilkYazi = 0;
    if (!this.#bekleyen.size) return this.#sira;
    const paket = this.#bekleyen;
    this.#bekleyen = new Map();
    this.#durumYaz("kaydediliyor");
    this.#sira = this.#sira.then(async () => {
      const yerel = this.dunya;
      try {
        this.#yerlestir(await dunyaDegistir(yerel.kimlik, (d) => uygula(d, paket, yerel)));
        this.#durumYaz(this.#bekleyen.size ? "bekliyor" : "kayitli");
        this.#haber({ tur: "kayit" });
      } catch (hata) {
        console.error(hata);
        for (const [k, v] of paket) this.#bekleyen.set(k, { ...v, ...this.#bekleyen.get(k) });
        this.#durumYaz("hata", hata);
        if (hata.kod !== "YOK") this.#kur(YENIDEN);
      }
    });
    return this.#sira;
  }

  async geriGetir() {
    await dunyaEkle(this.dunya);
    return this.bosalt();
  }

  async degistir(islev, gorseller) {
    await this.bosalt();
    const soz = this.#sira.then(() => dunyaDegistir(this.dunya.kimlik, islev, gorseller));
    this.#sira = soz.then(() => {}, () => {});
    this.#yerlestir(await soz);
    this.#haber({ tur: "yapi" });
    return this.dunya;
  }
}

export async function oturumAc(kimlik) {
  const dunya = await dunyaGetir(kimlik);
  if (!dunya) return null;
  gorselleriTemizle(kimlik).catch(() => {}); // Silinen kayıtlardan kalanlar
  return new Oturum(dunya);
}
