"use strict";
// Çekirdek eşleştirici: hiçbir ajan ortamına bağlı değildir. Girdi istem metni ve dizin, çıktı eşleşen kayıtlar.
const fs = require("fs");
const os = require("os");
const path = require("path");
const { sade } = require("./normalize");
const { ekliEslesir } = require("./ek");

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

// Eşleşme eşiği: TURKCE_TETIK_ESIK ile değiştirilir (varsayılan 7; yükseltince daha az, ama daha emin öneri çıkar).
const varsayilanEsik = () => {
  const n = Number(process.env.TURKCE_TETIK_ESIK);
  return Number.isFinite(n) && n > 0 ? n : 7;
};

// Eski kök payı: uzun sözcüklerde son ~3 harf atılarak kök aranır ("sadeleştir" -> "sadeles").
const kok = (s) => s.slice(0, Math.max(4, s.length - 3));

// Güven düzeyi: puan 15 ve üstü yüksek, 10 ve üstü orta, altı düşük.
const guven = (puan) => (puan >= 15 ? "yüksek" : puan >= 10 ? "orta" : "düşük");

// Bir ifadenin bütün sözcükleri istemde (ekli de olsa) geçiyorsa doğru döner.
function ifadeVar(ifade, set) {
  const parcalar = sade(ifade).replace(/[^a-z0-9'-]+/g, " ").trim().split(" ").filter((p) => p.length > 2);
  if (!parcalar.length) return false;
  const kelimeler = [...set];
  return parcalar.every((p) => kelimeler.some((s) => ekliEslesir(s, p)));
}

// Olumsuz tetik: kayıtta ya da kullanıcının geri bildirim dosyasında bu ifade varsa skill önerilmez.
function engelli(istem, kayit, ekOlumsuz = []) {
  const { set } = typeof istem === "string" ? sozcukler(istem) : istem;
  return [...(kayit.olumsuz || []), ...ekOlumsuz].some((o) => ifadeVar(o, set));
}

// ayrinti dizisi verilirse puanın hangi kaynaktan geldiği oraya yazılır (--acikla kipi).
function puanla(istem, kayit, durdur = new Set(), ayrinti = null) {
  const { duz: metin, set } = typeof istem === "string" ? sozcukler(istem) : istem;
  let puan = 0;
  const ekle = (n, neden) => { puan += n; if (ayrinti) ayrinti.push({ puan: n, neden }); };
  const kelimeler = [...set];
  const ekVar = (p) => kelimeler.some((s) => ekliEslesir(s, p)) ||
    (p.length >= 7 && kelimeler.some((s) => s.startsWith(kok(p))));
  const ad = sade(kayit.name);
  if (ad.length > 3 && metin.includes(" " + ad + " ")) ekle(8, `skill adı istemde geçiyor: ${kayit.name}`);

  for (const parca of ad.split(/[-_ ]/))
    if (parca.length > 2 && !DOLGU.has(parca) && set.has(parca)) ekle(2, `ad parçası: ${parca}`);

  for (const s of new Set(sade(kayit.description || "").split(/[^a-z0-9-]+/)))
    if (s.length > 4 && !DOLGU.has(s) && set.has(s)) ekle(1, `açıklamada ortak sözcük: ${s}`);

  for (const ifade of kayit.triggers || []) {
    const t = sade(ifade).replace(/[^a-z0-9'-]+/g, " ").trim();
    if (!t) continue;
    if (metin.includes(" " + t)) { ekle(7, `tetik ifadesi tam geçiyor: "${ifade}"`); continue; }
    const parcalar = t.split(" ").filter((p) => p.length > 2 && !DOLGU.has(p) && !durdur.has(p));
    if (parcalar.length === 1) {
      // Tek sözcüklü tetik: tam eşleşme 4 (kısa sözcükte 2), ekli hâl 3 puan.
      const p = parcalar[0];
      if (set.has(p)) ekle(p.length >= 5 ? 4 : 2, `tek sözcüklü tetik: "${ifade}"`);
      else if (p.length >= 4 && ekVar(p)) ekle(3, `tek sözcüklü tetik, ekli hâl: "${ifade}"`);
      continue;
    }
    if (parcalar.length < 2) continue;
    // Çok sözcüklü tetik: sözcükler sırasız ve ekli hâlleriyle aranır. Hepsi varsa 7, en az üçte ikisi varsa 4 puan.
    const bulunan = parcalar.filter(ekVar).length;
    if (bulunan === parcalar.length) ekle(7, `tetik sözcüklerinin hepsi var: "${ifade}"`);
    else if (bulunan >= 2 && bulunan * 3 >= parcalar.length * 2)
      ekle(4, `tetik sözcüklerinin ${bulunan}/${parcalar.length} kadarı var: "${ifade}"`);
  }
  return puan;
}

// İstemde "skill: ad" ya da "skill ad" yazılırsa o kayıt doğrudan öne alınır.
function zorla(istem) {
  const m = sade(istem).match(/\bskill[:\s]+([a-z0-9][a-z0-9-]+)/);
  return m ? m[1] : null;
}

// Puanlı sıralama: [{ kayit, puan }]. Eşik altındakiler, olumsuz tetiği tutanlar ve lider puanın yarısından düşük olanlar elenir.
function eslePuanli(istem, dizin, { esik = varsayilanEsik(), sinir = 3, durdur, olumsuz = {} } = {}) {
  const girdi = sozcukler(istem);
  const zorunlu = zorla(istem);
  const dur = new Set(durdur || []);
  const sirali = dizin
    .filter((kayit) => !engelli(girdi, kayit, olumsuz[kayit.name]))
    .map((kayit) => ({ puan: puanla(girdi, kayit, dur) + (zorunlu && sade(kayit.name) === zorunlu ? 100 : 0), kayit }))
    .filter((e) => e.puan >= esik)
    .sort((a, b) => b.puan - a.puan);
  if (!sirali.length) return [];
  return sirali.filter((e) => e.puan >= sirali[0].puan / 2).slice(0, sinir);
}

function esle(istem, dizin, secenek = {}) {
  return eslePuanli(istem, dizin, secenek).map((e) => e.kayit);
}

// --acikla: her skill için puanın kaynağını gösterir. Eşiğin altındakiler de listelenir (en çok 5).
function acikla(istem, dizin, { esik = varsayilanEsik(), durdur, olumsuz = {} } = {}) {
  const girdi = sozcukler(istem);
  const dur = new Set(durdur || []);
  const satirlar = [`Eşik: ${esik}`];
  const hepsi = dizin.map((kayit) => {
    const ayrinti = [];
    const engel = engelli(girdi, kayit, olumsuz[kayit.name]);
    return { kayit, engel, ayrinti, puan: puanla(girdi, kayit, dur, ayrinti) };
  }).filter((e) => e.puan > 0 || e.engel).sort((a, b) => b.puan - a.puan).slice(0, 5);
  if (!hepsi.length) satirlar.push("Hiçbir skill'den puan gelmedi.");
  for (const e of hepsi) {
    const durum = e.engel ? "olumsuz tetik tuttu, önerilmez" : e.puan >= esik ? `önerilir, güven ${guven(e.puan)}` : "eşik altında, önerilmez";
    satirlar.push(`${e.kayit.name}: ${e.puan} puan (${durum})`);
    for (const a of e.ayrinti) satirlar.push(`  +${a.puan} ${a.neden}`);
  }
  return satirlar.join("\n");
}

// Eşleştirilmeyecek istemler: komutlar, araç/sistem metinleri, çok uzun yapıştırmalar.
function atla(istem) {
  return !istem || istem.startsWith("/") || istem.startsWith("<") || (istem.length > 600 && !zorla(istem));
}

// Ajan ortamına bağlı olmayan talimat metni. Her ortam kendi biçimine sarar.
function talimat(bulunan, puanlar = []) {
  const satirlar = bulunan.map((k, i) => `- ${k.name} → ${k.path}` + (puanlar[i] ? ` [güven: ${guven(puanlar[i])}]` : "") +
    (k.nasil ? ` (${k.nasil})` : "")).join("\n");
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

// Yanlış eşleşme geri bildirimi: { skill: [ifade, ...] } biçiminde veri klasöründeki yanlis.json'da durur.
function olumsuzOku(kl) {
  try { return JSON.parse(fs.readFileSync(path.join(kl, "yanlis.json"), "utf8")); } catch { return {}; }
}

// "Bu istemde bu skill önerilmesin": istemin ayırt edici sözcükleri o skill'in olumsuz listesine eklenir.
// Yalnız kullanıcı bu komutu açıkça çalıştırırsa yazılır; metin yerelde kalır.
function yanlisKaydet(istem, skill, kl = veriKlasoru()) {
  const dur = new Set(dizinOku(kl).durdur);
  const sozler = [...sozcukler(istem).set].filter((s) => !DOLGU.has(s) && !dur.has(s));
  if (!sozler.length) throw new Error("istemde kaydedilecek ayırt edici sözcük yok");
  const ifade = sozler.join(" ");
  const veri = olumsuzOku(kl);
  veri[skill] = [...new Set([...(veri[skill] || []), ifade])].slice(-50);
  fs.writeFileSync(path.join(kl, "yanlis.json"), JSON.stringify(veri, null, 1) + "\n");
  return ifade;
}

// Tek giriş noktası: istemi alır, eşleşmeleri ve talimat metnini döndürür (eşleşme yoksa null).
function calistir(istem, kl = veriKlasoru()) {
  istem = String(istem || "").trim();
  if (atla(istem)) return null;
  const { kayitlar, durdur } = dizinOku(kl);
  const eslesen = eslePuanli(istem, kayitlar, { durdur, olumsuz: olumsuzOku(kl) });
  if (!eslesen.length) { kacanYaz(istem, kl); return null; }
  const bulunan = eslesen.map((e) => e.kayit);
  return { bulunan, puanlar: eslesen.map((e) => e.puan), metin: talimat(bulunan, eslesen.map((e) => e.puan)) };
}

module.exports = { esle, eslePuanli, acikla, guven, olumsuzOku, yanlisKaydet, engelli, puanla, zorla, atla, talimat, calistir, dizinOku, veriKlasoru, kacanYaz };
