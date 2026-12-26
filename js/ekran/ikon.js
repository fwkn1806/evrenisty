// Sitenin kendi ikonları: 20x20 ızgara, 1.25 çizgi, düz uçlar.

const CIZIMLER = {
  kutuphane: '<path d="M2.5 3.5h7v13h-7zM12.5 3.5v13M15 3.5v13M17.5 3.5v13"/>',
  dunya: '<path d="m2.500 5 5-2 5 2 5-2v12l-5 2-5-2-5 2zM7.500 3v12M12.500 5v12"/>',
  karakter: '<circle cx="10" cy="6.5" r="3.5"/><path d="M3 17.5c.4-3.9 3.1-5.8 7-5.8s6.600 1.900 7 5.800"/>',
  mekan: '<path d="M2 17.500h16M4.500 17.500V8.700a5.500 5.500 0 0 1 11 0v8.800M8 17.500V9.200a2 2 0 0 1 4 0v8.300"/>',
  grup: '<path d="M3.500 2.500h13v9.800L10 17.500l-6.500-5.200z"/><circle cx="10" cy="8.500" r="2.600"/>',
  esya: '<path d="M7 2.500h6M8 2.500v3.300c-2.600 1-4 2.900-4 5.500 0 3.700 2.300 6.200 6 6.200s6-2.500 6-6.200c0-2.600-1.400-4.500-4-5.500V2.500M4.300 9.500h11.400"/>',
  teknik: '<path d="M2 14.500c4.200 0 3.800-9 8-9 3.400 0 3.600 5.500.6 5.500-2.700 0-1.900-3.200 1-3.200 3.900 0 3 6.700 6.400 6.700"/>',
  ara: '<circle cx="8.800" cy="8.800" r="5.300"/><path d="m12.700 12.700 4.800 4.800"/>',
  arti: '<path d="M10 3.500v13M3.500 10h13"/>',
  kapat: '<path d="m4.500 4.500 11 11M15.500 4.500l-11 11"/>',
  geri: '<path d="M17 10H3.500M9 4.500 3.500 10 9 15.500"/>',
  ileri: '<path d="M3 10h13.500M11 4.500l5.500 5.500-5.500 5.500"/>',
  asagi: '<path d="m5 7.500 5 5 5-5"/>',
  menu: '<path d="M2.500 6h15M2.500 14h15"/>',
  sol: '<path d="M2.500 3.500h15v13h-15zM7.500 3.500v13"/>',
  sag: '<path d="M2.500 3.500h15v13h-15zM12.500 3.500v13"/>',
  odak: '<path d="M7 3H3v4M13 3h4v4M17 13v4h-4M7 17H3v-4"/>',
  gorsel: '<path d="M2.500 3.500h15v13h-15z"/><path d="m2.500 14 4.500-4.500 3.500 3.500 2.500-2.500 4.500 4.500"/><circle cx="13" cy="7" r="1.100"/>',
  sil: '<path d="M3 5.500h14M7.500 5.500v-2h5v2M5 5.500l.8 11.500h8.400L15 5.500M8.500 8.500v5.500M11.500 8.500v5.500"/>',
  yenile: '<path d="M16.500 10a6.500 6.500 0 1 1-2.300-5M16.500 2v4h-4"/>',
  bag: '<path d="M8.300 11.700a3 3 0 0 0 4.200 0l3.300-3.300a3 3 0 0 0-4.200-4.200L10 5.800M11.700 8.300a3 3 0 0 0-4.200 0l-3.300 3.300a3 3 0 0 0 4.200 4.200L10 14.200"/>',
  tasi: '<path d="M10 2.500v15M2.500 10h15M7.800 4.700 10 2.500l2.200 2.200M7.800 15.300l2.200 2.200 2.200-2.200M4.700 7.800 2.500 10l2.200 2.200M15.300 7.800l2.200 2.200-2.200 2.200"/>',
  dugum: '<path d="M10 2.500v15"/>',
};

const kalip = document.createElement("template");

export function ikon(ad) {
  if (!CIZIMLER[ad]) throw new Error(`Böyle bir ikon yok: ${ad}`);
  kalip.innerHTML = `<svg class="ikon" viewBox="0 0 20 20" aria-hidden="true">${CIZIMLER[ad]}</svg>`;
  return kalip.content.firstChild.cloneNode(true);
}

// Marka işareti: bir tepenin eşyükselti eğrileri.
export function markaIsareti() {
  kalip.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12.300 1.600c5.900 0 10 3.400 10 9.400 0 6.500-4.200 11.400-10.600 11.400C5.600 22.400 1.700 18.200 1.700 12c0-6.300 4.400-10.400 10.600-10.400Z"/><path d="M12.600 5.200c3.900 0 6.200 2.300 6.200 6 0 4.300-2.600 7.500-6.700 7.500-4 0-6.700-2.600-6.700-6.500 0-4.200 2.900-7 7.200-7Z"/><path d="M12.900 9c2 0 3 1.100 3 2.900 0 2.100-1.300 3.600-3.300 3.600-2 0-3.300-1.200-3.300-3.100C9.300 10.300 10.700 9 12.900 9Z"/></svg>';
  return kalip.content.firstChild.cloneNode(true);
}
