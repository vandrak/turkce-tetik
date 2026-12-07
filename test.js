"use strict";
const test = require("node:test");
const assert = require("node:assert");
const { execFileSync } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { esle } = require("./hook");
const { tara, onbilgi } = require("./build");

const dizin = [
  { name: "code-review", description: "Review the diff", path: "a/SKILL.md", triggers: ["kodu gözden geçir"] },
  { name: "turkcelint", description: "Türkçe metni sadeleştirir", path: "b/SKILL.md", triggers: ["metni sadeleştir"] },
];
const adlar = (istem) => esle(istem, dizin).map((k) => k.name);

test("tetik ifadesi eşleşir", () => assert.deepStrictEqual(adlar("şu kodu gözden geçir"), ["code-review"]));
test("Türkçe karaktersiz yazım eşleşir", () => assert.deepStrictEqual(adlar("metni sadelestir"), ["turkcelint"]));
test("ek almış sözcük eşleşir", () => assert.deepStrictEqual(adlar("bu metnin sadeleştirilmesi lazım, metni düzelt"), ["turkcelint"]));
test("ilgisiz istem eşleşmez", () => assert.deepStrictEqual(adlar("yarın hava nasıl olacak"), []));
test("boş dizin hata vermez", () => assert.deepStrictEqual(esle("kodu gözden geçir", []), []));
test("çok satırlı önbilgi okunur", () =>
  assert.strictEqual(onbilgi("---\nname: x\ndescription: >\n  bir\n  iki\n---\n").description, "bir iki"));

test("build skill klasörünü okur, hook çıktı verir", () => {
  const gecici = fs.mkdtempSync(path.join(os.tmpdir(), "tt-"));
  fs.mkdirSync(path.join(gecici, "ornek"));
  fs.writeFileSync(path.join(gecici, "ornek", "SKILL.md"), "---\nname: ornek\ndescription: deneme\n---\n");
  const kayit = tara([gecici], { ornek: ["rapor hazırla"] });
  assert.strictEqual(kayit.length, 1);

  const kopya = path.join(gecici, "kur");
  fs.mkdirSync(kopya);
  for (const d of ["hook.js", "normalize.js"]) fs.copyFileSync(path.join(__dirname, d), path.join(kopya, d));
  fs.writeFileSync(path.join(kopya, "index.json"), JSON.stringify(kayit));
  const calistir = (prompt) =>
    execFileSync(process.execPath, [path.join(kopya, "hook.js")], { input: JSON.stringify({ prompt }) }).toString();
  assert.match(calistir("rapor hazırla"), /ornek/);
  assert.strictEqual(calistir("/rapor hazırla"), "");
  fs.rmSync(gecici, { recursive: true, force: true });
});
