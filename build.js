#!/usr/bin/env node
// Skill klasörlerini tarar, triggers.json ile birleştirip index.json üretir.
// Kullanım: node build.js [skill-klasoru ...] [--sessiz]
// Klasör verilmezse bilinen bütün ajan ortamlarının kullanıcı düzeyi skill klasörleri taranır.
"use strict";
const fs = require("fs");
const os = require("os");
const path = require("path");
const { sade } = require("./normalize");
const { veriKlasoru } = require("./tetik");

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
    } else if (anahtar === "metadata" && /^\s+[A-Za-z_-]+:/.test(satir)) {
      // metadata altındaki tek düzey anahtarlar: "metadata.turkce-tetik" gibi saklanır.
      const m = satir.match(/^\s+([A-Za-z_-]+):\s*(.*)$/);
      alan["metadata." + m[1]] = m[2].replace(/^["']|["']$/g, "");
    } else if (anahtar && /^\s+/.test(satir)) {
      alan[anahtar] = (alan[anahtar] + " " + satir.trim()).trim();
    }
  }
  return alan;
}

// triggers.json girdisi iki biçimde olabilir: ["ifade", ...] ya da { "tetik": [...], "nasil": "..." }.
function tetikOku(girdi) {
  if (Array.isArray(girdi)) return { triggers: girdi };
  if (girdi && typeof girdi === "object") {
    const sonuc = { triggers: girdi.tetik || [], nasil: girdi.nasil };
    if (girdi.olumsuz) sonuc.olumsuz = girdi.olumsuz; // bu ifadeler istemde varsa skill önerilmez
    return sonuc;
  }
  return { triggers: [] };
}

// Bir klasördeki SKILL.md'leri bulur; Hermes gibi kategori alt klasörlerini (kok/kategori/skill) de tarar.
function skillDosyalari(kok) {
  const sonuc = [];
  const alt = (k) => { try { return fs.readdirSync(k, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort(); } catch { return []; } };
  for (const ad of alt(kok)) {
    const dosya = path.join(kok, ad, "SKILL.md");
    if (fs.existsSync(dosya)) { sonuc.push([ad, dosya]); continue; }
    for (const ic of alt(path.join(kok, ad))) {
      const d = path.join(kok, ad, ic, "SKILL.md");
      if (fs.existsSync(d)) sonuc.push([ic, d]);
    }
  }
  return sonuc;
}

function tara(klasorler, tetikler) {
  const kayitlar = new Map();
  for (const kok of klasorler) {
    if (!fs.existsSync(kok)) continue;
    for (const [ad, dosya] of skillDosyalari(kok)) {
      const alan = onbilgi(fs.readFileSync(dosya, "utf8"));
      const name = alan.name || ad;
      if (kayitlar.has(name)) continue; // ilk bulunan kazanır (liste sırası öncelik sırasıdır)
      const { triggers: kullanici, nasil, olumsuz } = tetikOku(tetikler[name]);
      // Skill kendi tetiklerini SKILL.md'de taşıyabilir: metadata: turkce-tetik: "ifade; ifade".
      const kendi = (alan["metadata.turkce-tetik"] || "").split(";").map((s) => s.trim()).filter(Boolean);
      const triggers = [...new Set([...kendi, ...kullanici])];
      // Olumsuz tetik: metadata: turkce-tetik-olumsuz: "ifade; ifade" ya da triggers.json'da "olumsuz".
      const kendiOlumsuz = (alan["metadata.turkce-tetik-olumsuz"] || "").split(";").map((x) => x.trim()).filter(Boolean);
      const olumsuzlar = [...new Set([...kendiOlumsuz, ...(olumsuz || [])])];
      const kayit = {
        name,
        description: (alan.description || "").slice(0, 300),
        path: path.resolve(dosya).replace(/\\/g, "/"),
        triggers,
      };
      if (nasil) kayit.nasil = nasil;
      if (olumsuzlar.length) kayit.olumsuz = olumsuzlar;
      kayitlar.set(name, kayit);
    }
  }
  return [...kayitlar.values()];
}

// Claude Code eklentileriyle gelen skill'ler: ~/.claude/plugins/cache/<pazar>/<eklenti>/<sürüm>/skills (yalnız en yeni sürüm).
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

// Kullanıcı düzeyi skill klasörleri. Ortak yol ~/.agents/skills önce gelir; ardından ortamlara özgü yollar.
const ORTAM_KLASORLERI = [
  ".agents/skills", ".claude/skills", ".codex/skills", ".gemini/skills", ".gemini/config/skills",
  ".gemini/antigravity/skills", ".gemini/antigravity-cli/skills", ".config/opencode/skills", ".hermes/skills",
  ".cursor/skills", ".copilot/skills", ".qwen/skills", ".factory/skills", ".kiro/skills", ".config/devin/skills",
  ".cline/skills", ".roo/skills", ".kilo/skills", ".config/agents/skills",
];

function varsayilanKlasorler(ev = os.homedir()) {
  const ek = (process.env.TURKCE_TETIK_DIZINLER || "").split(path.delimiter).filter(Boolean);
  return [...ek, ...ORTAM_KLASORLERI.map((k) => path.join(ev, k)), ...eklentiSkillKlasorleri()];
}

// Çok sayıda skill'in tetiğinde geçen sözcük ayırt edici değildir; kök eşleşmesinde yok sayılır.
function durdurListesi(kayitlar, esik = 10) {
  const sayac = {};
  for (const k of kayitlar) {
    const sozler = new Set(k.triggers.flatMap((t) => sade(t).split(/[^a-z0-9'-]+/)).filter((s) => s.length > 2));
    for (const s of sozler) sayac[s] = (sayac[s] || 0) + 1;
  }
  return Object.keys(sayac).filter((s) => sayac[s] >= esik).sort();
}

// Dizin, taranan bir skill klasöründen ya da triggers.json'dan eskiyse (skill eklendi/silindi) yeniden kurulmalıdır.
function dizinEski(hedef = veriKlasoru(), klasorler = varsayilanKlasorler()) {
  let dizinZamani;
  try { dizinZamani = fs.statSync(path.join(hedef, "index.json")).mtimeMs; } catch { return true; }
  for (const k of [...klasorler, path.join(hedef, "triggers.json")]) {
    try { if (fs.statSync(k).mtimeMs > dizinZamani) return true; } catch { /* klasör yok */ }
  }
  return false;
}

function insaEt(klasorler = varsayilanKlasorler(), hedef = veriKlasoru()) {
  // Kullanıcı tetik yazmadıysa örnek dosya kullanılır; kurulu olmayan skill'lerin girdileri yok sayılır.
  const dosya = [path.join(hedef, "triggers.json"), path.join(__dirname, "triggers.json"),
    path.join(__dirname, "triggers.example.json")].find((d) => fs.existsSync(d));
  const tetikler = dosya ? JSON.parse(fs.readFileSync(dosya, "utf8")) : {};
  const kayitlar = tara(klasorler, tetikler);
  const dizin = { surum: 3, kayitlar, durdur: durdurListesi(kayitlar) };
  fs.writeFileSync(path.join(hedef, "index.json"), JSON.stringify(dizin, null, 1) + "\n");
  return dizin;
}

if (require.main === module) {
  // --sessiz: oturum açılış kancası için; çıktı ve hata kodu vermez.
  const sessiz = process.argv.includes("--sessiz");
  const klasorler = process.argv.slice(2).filter((a) => !a.startsWith("--"));
  try {
    const dizin = insaEt(klasorler.length ? klasorler : undefined);
    if (!sessiz) console.log(`index.json: ${dizin.kayitlar.length} skill → ${veriKlasoru()}`);
  } catch (hata) {
    process.stderr.write("turkce-tetik build: " + hata.message + "\n");
    if (!sessiz) process.exitCode = 1;
  }
}

module.exports = { onbilgi, tara, insaEt, dizinEski, eklentiSkillKlasorleri, varsayilanKlasorler, durdurListesi, tetikOku, ORTAM_KLASORLERI };
