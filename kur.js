#!/usr/bin/env node
// Ajan ortamlarına kanca kurar. Varsayılan kuru çalışmadır: ne yapacağını yazar, dosyaya dokunmaz.
//
//   node kur.js                          kurulu ortamları bulur, her biri için yapılacak işi gösterir
//   node kur.js --ortam codex,gemini     yalnız bu ortamlar
//   node kur.js --ortam codex --yaz      yapılandırmaya yazar (önce .bak-turkce-tetik yedeği alır)
//   node kur.js --agents-md              kancası olmayan ortamlar için AGENTS.md bloğunu basar
//
// Aynı kanca zaten varsa ikinci kez eklenmez. JSON olmayan (yorumlu) dosyalara yazmaz, parçayı basar.
"use strict";
const fs = require("fs");
const os = require("os");
const path = require("path");

const EV = os.homedir();
const CLI = path.join(__dirname, "cli.js").replace(/\\/g, "/");
const komut = (ortam) => `node "${CLI}" --ortam ${ortam}`;

// Kullanıcı düzeyi yapılandırma dosyaları. Kaynaklar README'deki uyumluluk tablosunda.
const ORTAMLAR = {
  claude: { kok: ".claude", dosya: ".claude/settings.json", olay: "UserPromptSubmit", sn: 5,
    not: "Tercih edilen yol eklenti. Eklenti kuruluysa bunu ekleme, kanca ikilenir." },
  codex: { kok: ".codex", dosya: ".codex/hooks.json", olay: "UserPromptSubmit", sn: 5,
    not: "Codex ilk çalıştırmada kancayı /hooks ile onaylatır." },
  gemini: { kok: ".gemini", dosya: ".gemini/settings.json", olay: "BeforeAgent", ms: 5000 },
  qwen: { kok: ".qwen", dosya: ".qwen/settings.json", olay: "UserPromptSubmit", sn: 5 },
  droid: { kok: ".factory", dosya: ".factory/settings.json", olay: "UserPromptSubmit", sn: 5 },
  devin: { kok: process.platform === "win32" ? "AppData/Roaming/devin" : ".config/devin",
    dosya: process.platform === "win32" ? "AppData/Roaming/devin/config.json" : ".config/devin/config.json",
    olay: "UserPromptSubmit", sn: 5 },
  antigravity: { kok: ".gemini", dosya: ".gemini/config/hooks.json", grup: true },
  hermes: { kok: ".hermes", dosya: ".hermes/config.yaml", yaml: true,
    not: "Hermes ilk çalıştırmada kancayı onaylatır (~/.hermes/shell-hooks-allowlist.json)." },
};

// Kancası bağlam ekleyemeyen ya da TypeScript eklentisi isteyen ortamlar: AGENTS.md / kural dosyası yolu.
const KANCASIZ = "opencode, amp, cline, cursor, copilot, goose, kilo, roo, kiro";

function kancaGirdisi(ad, o) {
  const h = { type: "command", command: komut(ad) };
  if (o.sn) h.timeout = o.sn;
  if (o.ms) h.timeout = o.ms;
  return { hooks: [h] };
}

function zatenVar(dugum) {
  return JSON.stringify(dugum || {}).includes("turkce-tetik");
}

function birlestir(ad, o, veri) {
  if (o.grup) {
    if (veri["turkce-tetik"]) return false;
    veri["turkce-tetik"] = { PreInvocation: [{ type: "command", command: komut(ad) }] };
    return true;
  }
  veri.hooks = veri.hooks || {};
  const liste = (veri.hooks[o.olay] = veri.hooks[o.olay] || []);
  if (zatenVar(liste)) return false;
  liste.push(kancaGirdisi(ad, o));
  return true;
}

function yamlParcasi(ad) {
  return `hooks:\n  pre_llm_call:\n    - command: '${komut(ad)}'\n      timeout: 10\n`;
}

function agentsMd() {
  return [
    "## Türkçe skill yönlendirme (turkce-tetik)",
    "",
    "Kullanıcı Türkçe bir iş istediğinde ve hangi skill'in uyduğu belli değilse şunu çalıştır:",
    "",
    "```",
    `node "${CLI}" "<kullanıcının istemi>"`,
    "```",
    "",
    "Çıktıda bir skill adı ve SKILL.md yolu varsa ve iş ona uyuyorsa o skill'i kullan. Çıktı boşsa normal devam et.",
    "",
  ].join("\n");
}

function main(argv) {
  if (argv.includes("--agents-md")) { process.stdout.write(agentsMd()); return 0; }
  const yaz = argv.includes("--yaz");
  const i = argv.indexOf("--ortam");
  // Claude Code kendiliğinden seçilmez: eklenti ya da başka bir yönlendirici zaten kuruluysa kanca ikilenir.
  const secili = i >= 0 ? argv[i + 1].split(",")
    : Object.keys(ORTAMLAR).filter((a) => a !== "claude" && fs.existsSync(path.join(EV, ORTAMLAR[a].kok)));
  const bilinmeyen = secili.filter((a) => !ORTAMLAR[a]);
  if (bilinmeyen.length) { console.error(`Bilinmeyen ortam: ${bilinmeyen.join(", ")}. Seçenekler: ${Object.keys(ORTAMLAR).join(", ")}`); return 2; }
  if (!secili.length) console.log("Kurulu ortam bulunamadı. --ortam ile adını verebilirsin.");

  for (const ad of secili) {
    const o = ORTAMLAR[ad];
    const dosya = path.join(EV, o.dosya);
    console.log(`\n[${ad}] ${dosya}`);
    if (o.not) console.log(`  not: ${o.not}`);
    if (o.yaml) {
      const mevcut = fs.existsSync(dosya) ? fs.readFileSync(dosya, "utf8") : "";
      if (mevcut.includes("turkce-tetik")) { console.log("  zaten kurulu."); continue; }
      console.log("  YAML dosyasına elle ekle (mevcut hooks: bloğu varsa içine):\n" + yamlParcasi(ad).replace(/^/gm, "    "));
      continue;
    }
    let veri = {};
    if (fs.existsSync(dosya)) {
      try { veri = JSON.parse(fs.readFileSync(dosya, "utf8")); }
      catch { console.log("  dosya düz JSON değil (yorum içeriyor olabilir); şu parçayı elle ekle:"); veri = null; }
    }
    if (veri === null) {
      console.log(JSON.stringify(birlestirOnizleme(ad, o), null, 2).replace(/^/gm, "    "));
      continue;
    }
    if (!birlestir(ad, o, veri)) { console.log("  zaten kurulu."); continue; }
    if (!yaz) { console.log("  eklenecek (yazmak için --yaz):\n" + JSON.stringify(birlestirOnizleme(ad, o), null, 2).replace(/^/gm, "    ")); continue; }
    fs.mkdirSync(path.dirname(dosya), { recursive: true });
    if (fs.existsSync(dosya)) fs.copyFileSync(dosya, dosya + ".bak-turkce-tetik");
    fs.writeFileSync(dosya, JSON.stringify(veri, null, 2) + "\n");
    console.log("  yazıldı." + (fs.existsSync(dosya + ".bak-turkce-tetik") ? ` Yedek: ${dosya}.bak-turkce-tetik` : ""));
  }
  console.log(`\nKancası bağlam ekleyemeyen ya da eklenti API'si isteyen ortamlar (${KANCASIZ}) için: node kur.js --agents-md`);
  console.log("Skill dizini: node build.js (yeni skill kurunca yeniden çalıştır).");
  return 0;
}

function birlestirOnizleme(ad, o) {
  const v = {};
  birlestir(ad, o, v);
  return v;
}

if (require.main === module) process.exitCode = main(process.argv.slice(2));

module.exports = { main, birlestir, ORTAMLAR, agentsMd, yamlParcasi };
