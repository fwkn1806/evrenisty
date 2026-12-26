// Kullanıcıya gösterilebilecek hatalar.
// `message` arayüze olduğu gibi yazılabilecek Türkçe bir cümledir.
// `kod` ise kodun karar vermesi içindir, ekranda gösterilmez.

export class EvrenHatasi extends Error {
  constructor(kod, mesaj, neden) {
    super(mesaj, neden === undefined ? undefined : { cause: neden });
    this.name = "EvrenHatasi";
    this.kod = kod;
  }
}

// Ekranda hata gösterirken bunu kullan: beklenmeyen bir hatanın teknik metni
// kullanıcıya gitmez.
export function hataMesaji(hata) {
  if (hata instanceof EvrenHatasi) return hata.message;
  return "Beklenmeyen bir sorun çıktı. Sayfayı yenileyip yeniden dene.";
}
