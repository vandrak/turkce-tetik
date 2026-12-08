"use strict";
const test = require("node:test");
const assert = require("node:assert");
const { execFileSync } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { esle } = require("./hook");
const { tara, onbilgi, insaEt, eklentiSkillKlasorleri } = require("./build");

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

test("eklenti önbelleğinde yalnız en yeni sürümün skills klasörü alınır", () => {
  const kok = fs.mkdtempSync(path.join(os.tmpdir(), "tt-cache-"));
  for (const surum of ["0.9.0", "0.10.0"]) fs.mkdirSync(path.join(kok, "pazar", "ek", surum, "skills"), { recursive: true });
  fs.mkdirSync(path.join(kok, "pazar", "skillsiz", "1.0.0"), { recursive: true });
  const bulunan = eklentiSkillKlasorleri(kok).map((k) => path.relative(kok, k).split(path.sep).join("/"));
  assert.deepStrictEqual(bulunan, ["pazar/ek/0.10.0/skills"]);
  fs.rmSync(kok, { recursive: true, force: true });
});

test("insaEt veri klasörüne yazar ve oradaki triggers.json'u okur", () => {
  const gecici = fs.mkdtempSync(path.join(os.tmpdir(), "tt-veri-"));
  const skills = path.join(gecici, "skills", "ornek");
  fs.mkdirSync(skills, { recursive: true });
  fs.writeFileSync(path.join(skills, "SKILL.md"), "---\nname: ornek\ndescription: deneme\n---\n");
  const veri = path.join(gecici, "veri");
  fs.mkdirSync(veri);
  fs.writeFileSync(path.join(veri, "triggers.json"), JSON.stringify({ ornek: ["rapor hazırla"] }));
  insaEt([path.join(gecici, "skills")], veri);
  const dizin = JSON.parse(fs.readFileSync(path.join(veri, "index.json"), "utf8"));
  assert.deepStrictEqual(dizin[0].triggers, ["rapor hazırla"]);
  assert.ok(path.isAbsolute(dizin[0].path));
  fs.rmSync(gecici, { recursive: true, force: true });
});

test("triggers.json yoksa örnek dosyadaki tetikler kullanılır", () => {
  const gecici = fs.mkdtempSync(path.join(os.tmpdir(), "tt-ornek-"));
  const skill = path.join(gecici, "skills", "turkcelint");
  fs.mkdirSync(skill, { recursive: true });
  fs.writeFileSync(path.join(skill, "SKILL.md"), "---\nname: turkcelint\ndescription: x\n---\n");
  const veri = path.join(gecici, "veri");
  fs.mkdirSync(veri);
  const dizin = insaEt([path.join(gecici, "skills")], veri);
  assert.ok(dizin[0].triggers.length > 0);
  fs.rmSync(gecici, { recursive: true, force: true });
});
