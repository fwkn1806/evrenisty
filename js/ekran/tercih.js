// Bu tarayıcıya özel küçük tercihler: menü açık mı, en son hangi dünyadaydın.
// Kaybolmaları sorun değildir, dünyaların kendisi depo.js'de durur.

const ONEK = "evrenisty:";

export function hatirla(ad, deger) {
  try {
    localStorage.setItem(ONEK + ad, JSON.stringify(deger));
  } catch {
    // Kayıt kapalıysa tercih bu oturumla sınırlı kalır.
  }
}

export function hatirlanan(ad, yoksa = null) {
  try {
    return JSON.parse(localStorage.getItem(ONEK + ad)) ?? yoksa;
  } catch {
    return yoksa;
  }
}
