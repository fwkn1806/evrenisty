// index.html'deki <template id="sablon-..."> içeriğinin yeni bir kopyasını verir.
export const sablon = (ad) => document.getElementById(`sablon-${ad}`).content.cloneNode(true);
