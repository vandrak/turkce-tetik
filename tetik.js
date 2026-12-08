"use strict";
// Çekirdek eşleştirici: hiçbir ajan ortamına bağlı değildir. Girdi istem metni ve dizin, çıktı eşleşen kayıtlar.
const fs = require("fs");
const os = require("os");
const path = require("path");
const { sade } = require("./normalize");

const DOLGU = new Set(("skill agent this that with from when use using icin olan bunu simdi nasil neden " +
  "nedir bugun istiyorum yap yapar misin lutfen daha gibi sonra once bana benim bir hepsini bunlari " +
  "whenever should wants needs about their user").split(" "));

// Veri klasörü: index.json, triggers.json ve isteğe bağlı kaçan istem günlüğü burada durur.
// Öncelik: TURKCE_TETIK_HOME > CLAUDE_PLUGIN_DATA (Claude Code eklentisi) > ~/.turkce-tetik
function veriKlasoru() {
  const kl = process.env.TURKCE_TETIK_HOME || process.env.CLAUDE_PLUGIN_DATA || path.join(os.homedir(), ".turkce-tetik");
  fs.mkdirSync(kl, { recursive: true });
  return kl;
}

function sozcukler(metin) {
  const duz = " " + sade(metin).replace(/[^a-z0-9'-]+/g, " ").trim() + " ";
  return { duz, set: new Set(duz.split(" ").filter((s) => s.length > 2)) };
}

// Türkçe ek payı: sözcüğün son ~3 harfi atılarak kök aranır ("sadeleştir" -> "sadeleş" -> "sadelestirilmesi" tutar).
const kok = (s) => s.slice(0, Math.max(4, s.length - 3));

function puanla(istem, kayit, durdur = new Set()) {
  const { duz: metin, set } = typeof istem === "string" ? sozcukler(istem) : istem;
  const kokVar = (k) => [...set].some((s) => s.startsWith(k));
  const ad = sade(kayit.name);
  let puan = ad.length > 3 && metin.includes(" " + ad + " ") ? 8 : 0;

  for (const parca of ad.split(/[-_ ]/))
    if (parca.length > 2 && !DOLGU.has(parca) && set.has(parca)) puan += 2;

  for (const s of new Set(sade(kayit.description || "").split(/[^a-z0-9-]+/)))
    if (s.length > 4 && !DOLGU.has(s) && set.has(s)) puan += 1;

  for (const ifade of kayit.triggers || []) {
    const t = sade(ifade).replace(/[^a-z0-9'-]+/g, " ").trim();
    if (!t) continue;
    if (metin.includes(" " + t)) { puan += 7; continue; }
    const parcalar = t.split(" ").filter((p) => p.length > 2 && !DOLGU.has(p) && !durdur.has(p));
    if (parcalar.length === 1) {
      // Tek sözcüklü tetik: tam eşleşme 4, uzun kökte ekli hâl 3 puan.
      const p = parcalar[0];
      if (set.has(p)) puan += p.length >= 5 ? 4 : 2;
      else if (p.length >= 6 && kokVar(p)) puan += 3;
      continue;
    }
    if (parcalar.length < 2) continue;
    // Çok sözcüklü tetik: kökler sırasız aranır. Hepsi varsa 7, en az üçte ikisi varsa 4 puan.
    const bulunan = parcalar.filter((p) => kokVar(kok(p))).length;
    if (bulunan === parcalar.length) puan += 7;
    else if (bulunan >= 2 && bulunan * 3 >= parcalar.length * 2) puan += 4;
  }
  return puan;
}

// İstemde "skill: ad" ya da "skill ad" yazılırsa o kayıt doğrudan öne alınır.
function zorla(istem) {
  const m = sade(istem).match(/\bskill[:\s]+([a-z0-9][a-z0-9-]+)/);
  return m ? m[1] : null;
}

function esle(istem, dizin, { esik = 7, sinir = 3, durdur } = {}) {
  const girdi = sozcukler(istem);
  const zorunlu = zorla(istem);
  const dur = new Set(durdur || []);
  const sirali = dizin
    .map((kayit) => ({ puan: puanla(girdi, kayit, dur) + (zorunlu && sade(kayit.name) === zorunlu ? 100 : 0), kayit }))
    .filter((e) => e.puan >= esik)
    .sort((a, b) => b.puan - a.puan);
  if (!sirali.length) return [];
  return sirali.filter((e) => e.puan >= sirali[0].puan / 2).slice(0, sinir).map((e) => e.kayit);
}

// Eşleştirilmeyecek istemler: komutlar, araç/sistem metinleri, çok uzun yapıştırmalar.
function atla(istem) {
  return !istem || istem.startsWith("/") || istem.startsWith("<") || (istem.length > 600 && !zorla(istem));
}

// Ajan ortamına bağlı olmayan talimat metni. Her ortam kendi biçimine sarar.
function talimat(bulunan) {
  const satirlar = bulunan.map((k) => `- ${k.name} → ${k.path}` + (k.nasil ? ` (${k.nasil})` : "")).join("\n");
  return "Türkçe tetik eşleşmesi. İstek bu işe uyuyorsa ilgili skill'i kullan: ortamın skill aracıyla çağır " +
    "ya da SKILL.md dosyasını okuyup talimatını uygula. Uymuyorsa yok say.\n" + satirlar;
}

// Kaçan istem günlüğü: yalnız TURKCE_TETIK_KACAN=1 ise ve gizli bilgiye benzemeyen istemler için.
const GIZLI = /sk-|token|key=|password|parola|sifre|secret|bearer|[a-z0-9_-]{30,}|@[a-z0-9-]+\.[a-z]/;
function kacanYaz(istem, kl) {
  if (process.env.TURKCE_TETIK_KACAN !== "1") return;
  const duz = sade(istem).replace(/\s+/g, " ").trim();
  if (duz.length <= 15 || GIZLI.test(duz)) return;
  const dosya = path.join(kl, "kacan.log");
  let satirlar = [];
  try { satirlar = fs.readFileSync(dosya, "utf8").split("\n").filter(Boolean); } catch { /* ilk kayıt */ }
  satirlar.push(new Date().toISOString().slice(0, 10) + "\t" + duz.slice(0, 150));
  try { fs.writeFileSync(dosya, satirlar.slice(-300).join("\n") + "\n"); } catch { /* yazılamazsa sessiz geç */ }
}

function dizinOku(kl = veriKlasoru()) {
  const dizin = JSON.parse(fs.readFileSync(path.join(kl, "index.json"), "utf8"));
  // Eski (0.2) biçim düz dizi; 0.3 biçimi { kayitlar, durdur }.
  return Array.isArray(dizin) ? { kayitlar: dizin, durdur: [] } : dizin;
}

// Tek giriş noktası: istemi alır, eşleşmeleri ve talimat metnini döndürür (eşleşme yoksa null).
function calistir(istem, kl = veriKlasoru()) {
  istem = String(istem || "").trim();
  if (atla(istem)) return null;
  const { kayitlar, durdur } = dizinOku(kl);
  const bulunan = esle(istem, kayitlar, { durdur });
  if (!bulunan.length) { kacanYaz(istem, kl); return null; }
  return { bulunan, metin: talimat(bulunan) };
}

module.exports = { esle, puanla, zorla, atla, talimat, calistir, dizinOku, veriKlasoru, kacanYaz };
