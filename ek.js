"use strict";
// Türkçe ek soyma: ünlü uyumuna ve ünsüz yumuşamasına bakan hafif gövde bulucu.
// Girdi, normalize.js ile katlanmış (ASCII) sözcüktür. Katlama ı/i ve ö/o, ü/u ayrımını sildiği için
// uyum denetimi yalnız kesin bilgi veren a ve e ünlüleriyle yapılır; i, o, u belirsiz sayılır.

const EKLER = [
  "lar", "ler", "i", "u", "yi", "yu", "si", "su", "ni", "nu",
  "a", "e", "ya", "ye", "na", "ne", "da", "de", "ta", "te", "nda", "nde",
  "dan", "den", "tan", "ten", "ndan", "nden", "in", "un", "nin", "nun",
  "la", "le", "yla", "yle", "im", "um", "imiz", "umuz", "iniz", "unuz",
  "miz", "muz", "niz", "nuz", "lik", "luk", "li", "lu", "siz", "suz",
  "mak", "mek", "ma", "me", "dir", "dur", "tir", "tur", "il", "ul", "ir", "ur", "ar", "er",
  "iyor", "uyor", "yor", "acak", "ecek", "yacak", "yecek", "mis", "mus",
  "di", "du", "ti", "tu", "sin", "sun", "siniz", "sunuz", "mali", "meli",
  "inca", "ince", "unca", "unce", "arak", "erek", "yarak", "yerek", "ip", "up", "yip", "yup", "ici", "ucu", "r", "yin", "abil", "ebil", "yabil", "yebil",
];

const UNLU = "aeiou";

function sonUnlu(s) {
  for (let i = s.length - 1; i >= 0; i--) if (UNLU.includes(s[i])) return s[i];
  return "";
}

// Ekin kesin ünlüsü (a ya da e) gövdenin son ünlüsüyle çelişiyorsa ek geçersizdir.
function uyumlu(govde, ek) {
  const ekUnlu = [...ek].find((h) => h === "a" || h === "e");
  if (!ekUnlu) return true;
  const son = sonUnlu(govde);
  if (son === "e") return ekUnlu === "e";
  if (son === "a") return ekUnlu === "a";
  return true;
}

const EKLER_UZUNDAN = [...EKLER].sort((a, b) => b.length - a.length);
const onbellek = new Map();

// Sözcüğün ek zincirinden soyulmuş olası gövdeleri (kendisi dahil). Tek harfli ek için gövde en az 4 harf.
function govdeler(sozcuk) {
  const var_ = onbellek.get(sozcuk);
  if (var_) return var_;
  const sonuc = new Set([sozcuk]);
  const kuyruk = [sozcuk];
  while (kuyruk.length) {
    const s = kuyruk.pop();
    for (const ek of EKLER_UZUNDAN) {
      const kalan = s.length - ek.length;
      if (kalan < (ek.length === 1 ? 4 : 3) || !s.endsWith(ek)) continue;
      const govde = s.slice(0, kalan);
      if (!uyumlu(govde, ek) || sonuc.has(govde)) continue;
      sonuc.add(govde);
      kuyruk.push(govde);
    }
  }
  if (onbellek.size > 5000) onbellek.clear();
  onbellek.set(sozcuk, sonuc);
  return sonuc;
}

// Ünsüz yumuşaması: kitap -> kitab-ı, ağaç -> ağac-ı, kanat -> kanad-ı, çocuk -> çocuğ-u (ğ katlanınca g).
function sertlestir(govde) {
  const son = govde[govde.length - 1];
  const sert = { b: "p", d: "t", g: "k" }[son];
  return sert ? govde.slice(0, -1) + sert : null;
}

// kelime, hedef sözcüğün ekli bir hâli mi? (hedefin kendi ekli hâli de kabul edilir: raporu ~ raporlar)
function ekliEslesir(kelime, hedef) {
  if (kelime === hedef) return true;
  const hedefGovde = govdeler(hedef);
  for (const g of govdeler(kelime)) {
    if (g.length < 3) continue;
    // Yumuşama yalnız ek soyulduktan sonra anlamlıdır (kod ~ kot sayılmaz).
    if (hedefGovde.has(g)) return true;
    const sert = g !== kelime ? sertlestir(g) : null;
    if (sert && hedefGovde.has(sert)) return true;
  }
  return false;
}

module.exports = { govdeler, ekliEslesir, uyumlu, sertlestir };
