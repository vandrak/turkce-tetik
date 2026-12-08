#!/usr/bin/env node
// Kurulum yapmadan dener: yalnız examples/skills altındaki iki örnek skill'i geçici bir klasörde dizinler.
// Gerçek skill dizininize ve tetik dosyanıza dokunmaz.
//   node examples/dene.js "şu metni sadeleştirir misin"
"use strict";
const fs = require("fs");
const os = require("os");
const path = require("path");
const gecici = fs.mkdtempSync(path.join(os.tmpdir(), "turkce-tetik-dene-"));
process.env.TURKCE_TETIK_HOME = gecici;
const { insaEt } = require("../build");
const { calistir } = require("../tetik");
const istem = process.argv.slice(2).join(" ") || "şu metni sadeleştirir misin";
const dizin = insaEt([path.join(__dirname, "skills")], gecici);
console.log(`İstem: ${istem}`);
console.log(`Dizindeki örnek skill'ler: ${dizin.kayitlar.map((k) => k.name).join(", ")}\n`);
const sonuc = calistir(istem, gecici);
console.log(sonuc ? sonuc.metin : "(eşleşme yok: kanca hiçbir şey eklemez)");
fs.rmSync(gecici, { recursive: true, force: true });
