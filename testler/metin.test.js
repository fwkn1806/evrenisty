import assert from "node:assert/strict";
import test from "node:test";
import { katla, sansUret, sozcukSay, tohumla } from "../js/metin.js";

test("arama için sadeleştirme", () => {
  assert.equal(katla("IŞIĞIN ŞEHRİ"), "isigin sehri");
  assert.equal(katla("Çığlık Geçidi"), "ciglik gecidi");
  assert.equal(katla("Café Mekân"), "cafe mekan");
  assert.equal(katla(null), "");
});

test("tohum kararlı ve dağılmış", () => {
  assert.equal(tohumla("Kuzey"), tohumla("Kuzey"));
  const tohumlar = new Set(Array.from({ length: 2000 }, (_, i) => tohumla(`Dünya ${i}`)));
  assert.equal(tohumlar.size, 2000);
  assert.ok([...tohumlar].every((t) => Number.isInteger(t) && t >= 0 && t < 2 ** 32));
});

test("aynı tohum aynı sayıları veriyor", () => {
  const [a, b] = [sansUret(9), sansUret(9)];
  const seri = Array.from({ length: 100 }, () => a());
  assert.deepEqual(seri, Array.from({ length: 100 }, () => b()));
  assert.ok(seri.every((s) => s >= 0 && s < 1));
});

test("sözcük sayısı", () => {
  assert.equal(sozcukSay(""), 0);
  assert.equal(sozcukSay("Ahmet'in atı, 3 gün\nsonra döndü."), 6);
  assert.equal(sozcukSay("yarı-saydam … — !"), 1);
});
