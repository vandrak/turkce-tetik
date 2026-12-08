#!/usr/bin/env node
// Skill klasörlerini tarar, triggers.json ile birleştirip index.json üretir.
// Kullanım: node build.js [skill-klasoru ...]
"use strict";
const fs = require("fs");
const os = require("os");
const path = require("path");

function onbilgi(metin) {
  const blok = metin.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  const alan = {};
  if (!blok) return alan;
  let anahtar = null;
  for (const satir of blok[1].split(/\r?\n/)) {
    const yeni = satir.match(/^([A-Za-z_-]+):\s*(.*)$/);
    if (yeni) {
      anahtar = yeni[1];
      alan[anahtar] = /^[>|][+-]?$/.test(yeni[2]) ? "" : yeni[2].replace(/^["']|["']$/g, "");
    } else if (anahtar && /^\s+/.test(satir)) {
      alan[anahtar] = (alan[anahtar] + " " + satir.trim()).trim();
    }
  }
  return alan;
}

function tara(klasorler, tetikler) {
  const kayitlar = new Map();
  for (const kok of klasorler) {
    if (!fs.existsSync(kok)) continue;
    for (const ad of fs.readdirSync(kok).sort()) {
      const dosya = path.join(kok, ad, "SKILL.md");
      if (!fs.existsSync(dosya)) continue;
      const alan = onbilgi(fs.readFileSync(dosya, "utf8"));
      const name = alan.name || ad;
      if (kayitlar.has(name)) continue;
      kayitlar.set(name, {
        name,
        description: (alan.description || "").slice(0, 300),
        path: path.resolve(dosya).replace(/\\/g, "/"),
        triggers: tetikler[name] || [],
      });
    }
  }
  return [...kayitlar.values()];
}

// Eklenti olarak kurulunca index.json ve triggers.json güncellemede silinmeyen veri klasöründe tutulur.
function veriKlasoru() {
  const kl = process.env.CLAUDE_PLUGIN_DATA || __dirname;
  fs.mkdirSync(kl, { recursive: true });
  return kl;
}

// Eklentilerle gelen skill'ler: ~/.claude/plugins/cache/<pazar>/<eklenti>/<sürüm>/skills (yalnız en yeni sürüm).
function eklentiSkillKlasorleri(kok = path.join(os.homedir(), ".claude", "plugins", "cache")) {
  const alt = (k) => {
    try { return fs.readdirSync(k, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name); }
    catch { return []; }
  };
  const sonuc = [];
  for (const pazar of alt(kok))
    for (const eklenti of alt(path.join(kok, pazar))) {
      const surumler = alt(path.join(kok, pazar, eklenti)).sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
      for (const surum of surumler) {
        const k = path.join(kok, pazar, eklenti, surum, "skills");
        if (fs.existsSync(k)) { sonuc.push(k); break; }
      }
    }
  return sonuc;
}

function varsayilanKlasorler() {
  return [path.join(os.homedir(), ".claude", "skills"), path.join(os.homedir(), ".agents", "skills"),
    ...eklentiSkillKlasorleri()];
}

function insaEt(klasorler = varsayilanKlasorler(), hedef = veriKlasoru()) {
  // Kullanıcı tetik yazmadıysa örnek dosya kullanılır; kurulu olmayan skill'lerin girdileri yok sayılır.
  const dosya = [path.join(hedef, "triggers.json"), path.join(__dirname, "triggers.json"),
    path.join(__dirname, "triggers.example.json")].find((d) => fs.existsSync(d));
  const tetikler = dosya ? JSON.parse(fs.readFileSync(dosya, "utf8")) : {};
  const dizin = tara(klasorler, tetikler);
  fs.writeFileSync(path.join(hedef, "index.json"), JSON.stringify(dizin, null, 1) + "\n");
  return dizin;
}

if (require.main === module) {
  // --sessiz: SessionStart hook'u için; çıktı ve hata kodu vermez.
  const sessiz = process.argv.includes("--sessiz");
  const klasorler = process.argv.slice(2).filter((a) => !a.startsWith("--"));
  try {
    const dizin = insaEt(klasorler.length ? klasorler : undefined);
    if (!sessiz) console.log(`index.json: ${dizin.length} skill → ${veriKlasoru()}`);
  } catch (hata) {
    process.stderr.write("turkce-tetik build: " + hata.message + "\n");
    if (!sessiz) process.exitCode = 1;
  }
}

module.exports = { onbilgi, tara, insaEt, veriKlasoru, eklentiSkillKlasorleri };
