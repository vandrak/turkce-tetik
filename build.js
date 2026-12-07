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
        path: dosya.replace(/\\/g, "/"),
        triggers: tetikler[name] || [],
      });
    }
  }
  return [...kayitlar.values()];
}

if (require.main === module) {
  const klasorler = process.argv.length > 2
    ? process.argv.slice(2)
    : [path.join(os.homedir(), ".claude", "skills"), path.join(os.homedir(), ".agents", "skills")];
  const dosya = path.join(__dirname, "triggers.json");
  const tetikler = fs.existsSync(dosya) ? JSON.parse(fs.readFileSync(dosya, "utf8")) : {};
  const dizin = tara(klasorler, tetikler);
  fs.writeFileSync(path.join(__dirname, "index.json"), JSON.stringify(dizin, null, 1) + "\n");
  console.log(`index.json: ${dizin.length} skill`);
}

module.exports = { onbilgi, tara };
