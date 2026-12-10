#!/usr/bin/env node
// Tek giriş noktası. Ajan ortamının kancası istemi stdin'den JSON olarak verir; bu betik istemi bulur,
// eşleştirir ve sonucu o ortamın beklediği biçimde yazar. Eşleşme yoksa hiçbir şey yazmaz (0 token).
//
//   node cli.js --ortam claude|codex|gemini|antigravity|hermes|devin|qwen|droid   (kanca olarak, stdin JSON)
//   node cli.js "istem metni"                                                     (elle deneme, düz metin)
//   echo "istem" | node cli.js --ortam metin
//   node cli.js --acikla "istem"                 (neden bu skill: puanın kaynağını yazar)
//   node cli.js --yanlis skill-adi "istem"       (bu istemde o skill önerilmesin; yanlis.json'a yazar)
//
// Ağ çağrısı yapmaz. İstemi kaydetmez (TURKCE_TETIK_KACAN=1 ile açılan kaçan istem günlüğü hariç).
"use strict";
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const { calistir, veriKlasoru, acikla, dizinOku, olumsuzOku, yanlisKaydet } = require("./tetik");

// Ortam -> stdin'deki istem alanı ve çıktı biçimi. Kaynaklar README'deki uyumluluk tablosunda.
const ORTAMLAR = {
  claude: { olay: "UserPromptSubmit" },
  codex: { olay: "UserPromptSubmit" },
  gemini: { olay: "BeforeAgent" },
  devin: { olay: "UserPromptSubmit" },
  qwen: { olay: "UserPromptSubmit" },
  droid: { olay: "UserPromptSubmit" },
  antigravity: {},
  hermes: {},
  metin: {},
};

function istemBul(veri) {
  if (typeof veri === "string") return veri;
  return veri.prompt ?? veri.submitted_prompt ?? veri.lastUserInput ?? veri.extra?.user_message ??
    veri.user_message ?? "";
}

// Antigravity PreInvocation her model çağrısından önce çalışır; aynı istem için bir kez eklenir.
function antigravityYeniMi(veri, kl) {
  const dosya = path.join(kl, "antigravity-son.json");
  let son = {};
  try { son = JSON.parse(fs.readFileSync(dosya, "utf8")); } catch { /* ilk çalışma */ }
  const anahtar = String(veri.conversationId || "-");
  const ozet = crypto.createHash("sha256").update(String(veri.lastUserInput || "")).digest("hex").slice(0, 16);
  if (son[anahtar] === ozet) return false;
  son[anahtar] = ozet;
  const kalan = Object.fromEntries(Object.entries(son).slice(-50));
  try { fs.writeFileSync(dosya, JSON.stringify(kalan)); } catch { /* yazılamazsa yine de ekle */ }
  return true;
}

function bicimle(ortam, metin) {
  if (ortam === "metin") return metin;
  if (ortam === "hermes") return JSON.stringify({ context: metin });
  if (ortam === "antigravity") return JSON.stringify({ injectSteps: [{ systemMessage: { systemMessage: metin } }] });
  return JSON.stringify({ hookSpecificOutput: { hookEventName: ORTAMLAR[ortam].olay, additionalContext: metin } });
}

// Dizini gerekirse yeniler, sonra bu iki yardımcı kipten birini çalıştırır. Eşleşmeyi değiştirmez.
function yardimci(argv, kl) {
  const build = require("./build");
  if (build.dizinEski(kl)) build.insaEt(undefined, kl);
  const serbest = argv.filter((a) => !a.startsWith("--"));
  if (argv.includes("--yanlis")) {
    const [skill, ...istem] = serbest;
    if (!skill || !istem.length) { process.stderr.write("kullanım: node cli.js --yanlis skill-adi \"istem\"\n"); return 2; }
    const ifade = yanlisKaydet(istem.join(" "), skill, kl);
    process.stdout.write(`${skill} için olumsuz tetik eklendi: "${ifade}"\n`);
    return 0;
  }
  const { kayitlar, durdur } = dizinOku(kl);
  process.stdout.write(acikla(serbest.join(" "), kayitlar, { durdur, olumsuz: olumsuzOku(kl) }) + "\n");
  return 0;
}

function main(argv, ham) {
  if (argv.includes("--acikla") || argv.includes("--yanlis")) {
    try { return yardimci(argv, veriKlasoru()); } catch (hata) { process.stderr.write("turkce-tetik: " + hata.message + "\n"); return 1; }
  }
  const i = argv.indexOf("--ortam");
  const ortam = i >= 0 ? argv[i + 1] : null;
  const serbest = argv.filter((a, j) => !a.startsWith("--") && argv[j - 1] !== "--ortam").join(" ");
  if (ortam && !ORTAMLAR[ortam]) {
    process.stderr.write(`turkce-tetik: bilinmeyen ortam "${ortam}". Seçenekler: ${Object.keys(ORTAMLAR).join(", ")}\n`);
    return 2;
  }
  let veri = serbest || ham;
  if (!serbest) { try { veri = JSON.parse(ham); } catch { veri = ham; } }
  const kl = veriKlasoru();
  let sonuc;
  try {
    if (ortam === "antigravity" && typeof veri === "object" && !antigravityYeniMi(veri, kl)) return 0;
    // Dizin yoksa ya da bir skill klasörü dizinden yeniyse (skill eklendi/silindi) yeniden kurulur.
    const build = require("./build");
    if (build.dizinEski(kl)) build.insaEt(undefined, kl);
    sonuc = calistir(istemBul(veri), kl);
  } catch (hata) {
    // Kanca hiçbir zaman istemi engellemesin: hata stderr'e, çıkış 0.
    process.stderr.write("turkce-tetik: " + hata.message + "\n");
    return 0;
  }
  if (sonuc) process.stdout.write(bicimle(ortam || "metin", sonuc.metin) + (ortam && ortam !== "metin" ? "" : "\n"));
  return 0;
}

if (require.main === module) {
  const argv = process.argv.slice(2);
  if (argv.some((a) => !a.startsWith("--") && argv[argv.indexOf(a) - 1] !== "--ortam")) {
    process.exitCode = main(argv, "");
  } else {
    let ham = "";
    process.stdin.on("data", (p) => (ham += p));
    process.stdin.on("end", () => { process.exitCode = main(argv, ham); });
  }
}

module.exports = { main, istemBul, bicimle, ORTAMLAR };
