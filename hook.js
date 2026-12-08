#!/usr/bin/env node
// UserPromptSubmit hook: Türkçe isteme uyan skill'leri önerir. Eşleşme yoksa hiçbir şey yazmaz.
// Ağ çağrısı yapmaz, istemi hiçbir yere kaydetmez.
"use strict";
const fs = require("fs");
const path = require("path");
const { sade } = require("./normalize");

const DOLGU = new Set(("skill agent this that with from when use using icin olan bunu simdi nasil neden " +
  "nedir bugun istiyorum yap yapar misin lutfen daha gibi sonra once bana benim bir").split(" "));

function puanla(istem, kayit) {
  const metin = " " + sade(istem).replace(/[^a-z0-9'-]+/g, " ").trim() + " ";
  const sozcukler = new Set(metin.split(" ").filter((s) => s.length > 2));
  const kokVar = (kok) => [...sozcukler].some((s) => s.startsWith(kok));
  const ad = sade(kayit.name);
  let puan = ad.length > 3 && metin.includes(" " + ad + " ") ? 8 : 0;

  for (const parca of ad.split(/[-_ ]/))
    if (parca.length > 2 && !DOLGU.has(parca) && sozcukler.has(parca)) puan += 2;

  for (const s of new Set(sade(kayit.description || "").split(/[^a-z0-9-]+/)))
    if (s.length > 4 && !DOLGU.has(s) && sozcukler.has(s)) puan += 1;

  for (const ifade of kayit.triggers || []) {
    const duz = sade(ifade).replace(/[^a-z0-9'-]+/g, " ").trim();
    if (!duz) continue;
    if (metin.includes(" " + duz)) { puan += 7; continue; }
    // Türkçe ek payı: her anlamlı sözcüğün kökü, sıradan bağımsız aranır.
    const parcalar = duz.split(" ").filter((p) => p.length > 2 && !DOLGU.has(p));
    if (parcalar.length < 2) continue;
    const bulunan = parcalar.filter((p) => kokVar(p.slice(0, Math.max(4, p.length - 3)))).length;
    if (bulunan === parcalar.length) puan += 7;
  }
  return puan;
}

function esle(istem, dizin, { esik = 7, sinir = 3 } = {}) {
  const sirali = dizin
    .map((kayit) => ({ puan: puanla(istem, kayit), kayit }))
    .filter((e) => e.puan >= esik)
    .sort((a, b) => b.puan - a.puan);
  return sirali.filter((e) => e.puan >= sirali[0].puan / 2).slice(0, sinir).map((e) => e.kayit);
}

function main(ham) {
  let istem, dizin;
  try {
    istem = String(JSON.parse(ham).prompt || "").trim();
    const kl = process.env.CLAUDE_PLUGIN_DATA || __dirname;
    dizin = JSON.parse(fs.readFileSync(path.join(kl, "index.json"), "utf8"));
  } catch (hata) {
    process.stderr.write("turkce-tetik: " + hata.message + "\n");
    return;
  }
  // Komutlar, araç/sistem metinleri ve çok uzun yapıştırmalar eşleştirilmez.
  if (!istem || istem.startsWith("/") || istem.startsWith("<") || istem.length > 600) return;
  const bulunan = esle(istem, dizin);
  if (!bulunan.length) return;
  const satirlar = bulunan.map((k) => `- ${k.name} → ${k.path}`).join("\n");
  process.stdout.write(JSON.stringify({
    hookSpecificOutput: {
      hookEventName: "UserPromptSubmit",
      additionalContext: "Türkçe tetik eşleşmesi. İstek bu işe uyuyorsa SKILL.md dosyasını oku ve uygula, " +
        "uymuyorsa yok say:\n" + satirlar,
    },
  }));
}

if (require.main === module) {
  let ham = "";
  process.stdin.on("data", (parca) => (ham += parca));
  process.stdin.on("end", () => main(ham));
}

module.exports = { esle, puanla };
