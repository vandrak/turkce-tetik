"use strict";
const test = require("node:test");
const assert = require("node:assert");
const { execFileSync } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { esle } = require("./tetik");
const { tara, onbilgi, insaEt, dizinEski, eklentiSkillKlasorleri, durdurListesi, tetikOku } = require("./build");
const { istemBul } = require("./cli");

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
test("skill: ad yazımı o skill'i öne alır", () => assert.deepStrictEqual(adlar("skill: turkcelint şuna bak"), ["turkcelint"]));
test("çok sözcüklü tetiğin üçte ikisi kısmi puan verir", () => {
  const d = [{ name: "rapor", description: "", path: "r", triggers: ["satış raporu hazırla"] }];
  assert.strictEqual(esle("satış raporu çıkar", d, { esik: 4 }).length, 1);
  assert.strictEqual(esle("satış raporu çıkar", d).length, 0);
});
test("çok sık tetik sözcüğü durdur listesine girer", () => {
  const k = Array.from({ length: 10 }, (_, i) => ({ triggers: [`metin ${i}abc`] }));
  assert.deepStrictEqual(durdurListesi(k), ["metin"]);
});
test("tetik girdisinin nesne biçimi okunur", () =>
  assert.deepStrictEqual(tetikOku({ tetik: ["a b"], nasil: "x" }), { triggers: ["a b"], nasil: "x" }));
test("çok satırlı önbilgi okunur", () =>
  assert.strictEqual(onbilgi("---\nname: x\ndescription: >\n  bir\n  iki\n---\n").description, "bir iki"));

test("istem her ortamın alanından bulunur", () => {
  assert.strictEqual(istemBul({ prompt: "a" }), "a");
  assert.strictEqual(istemBul({ submitted_prompt: "b" }), "b");
  assert.strictEqual(istemBul({ lastUserInput: "c" }), "c");
  assert.strictEqual(istemBul({ extra: { user_message: "d" } }), "d");
  assert.strictEqual(istemBul("e"), "e");
});

function kurulum() {
  const gecici = fs.mkdtempSync(path.join(os.tmpdir(), "tt-"));
  fs.mkdirSync(path.join(gecici, "skills", "ornek"), { recursive: true });
  fs.writeFileSync(path.join(gecici, "skills", "ornek", "SKILL.md"), "---\nname: ornek\ndescription: deneme\n---\n");
  const veri = path.join(gecici, "veri");
  fs.mkdirSync(veri);
  fs.writeFileSync(path.join(veri, "triggers.json"), JSON.stringify({ ornek: ["rapor hazırla"] }));
  insaEt([path.join(gecici, "skills")], veri);
  const env = { ...process.env, TURKCE_TETIK_HOME: veri };
  const calistir = (betik, girdi, argv = []) =>
    execFileSync(process.execPath, [path.join(__dirname, betik), ...argv], { input: girdi, env }).toString();
  return { gecici, veri, calistir };
}

test("hook.js (Claude Code) eşleşmede additionalContext yazar, komutta susar", () => {
  const { gecici, calistir } = kurulum();
  const cikti = JSON.parse(calistir("hook.js", JSON.stringify({ prompt: "rapor hazırla" })));
  assert.strictEqual(cikti.hookSpecificOutput.hookEventName, "UserPromptSubmit");
  assert.match(cikti.hookSpecificOutput.additionalContext, /ornek/);
  assert.strictEqual(calistir("hook.js", JSON.stringify({ prompt: "/rapor hazırla" })), "");
  assert.strictEqual(calistir("hook.js", JSON.stringify({ prompt: "hava nasıl" })), "");
  fs.rmSync(gecici, { recursive: true, force: true });
});

test("cli.js her ortam için doğru biçimi yazar", () => {
  const { gecici, calistir } = kurulum();
  const j = (ortam, girdi) => JSON.parse(calistir("cli.js", JSON.stringify(girdi), ["--ortam", ortam]));
  assert.strictEqual(j("gemini", { prompt: "rapor hazırla" }).hookSpecificOutput.hookEventName, "BeforeAgent");
  assert.strictEqual(j("codex", { prompt: "rapor hazırla" }).hookSpecificOutput.hookEventName, "UserPromptSubmit");
  assert.strictEqual(j("qwen", { submitted_prompt: "rapor hazırla" }).hookSpecificOutput.hookEventName, "UserPromptSubmit");
  assert.match(j("hermes", { hook_event_name: "pre_llm_call", extra: { user_message: "rapor hazırla" } }).context, /ornek/);
  const ag = { lastUserInput: "rapor hazırla", conversationId: "k1", invocationNum: 0 };
  assert.match(j("antigravity", ag).injectSteps[0].systemMessage.systemMessage, /ornek/);
  // Aynı istem için ikinci model çağrısında tekrar eklenmez.
  assert.strictEqual(calistir("cli.js", JSON.stringify({ ...ag, invocationNum: 1 }), ["--ortam", "antigravity"]), "");
  assert.match(calistir("cli.js", "", ["rapor", "hazırla"]), /ornek/);
  fs.rmSync(gecici, { recursive: true, force: true });
});

test("bozuk dizin istemi engellemez (çıkış 0, çıktı yok)", () => {
  const veri = fs.mkdtempSync(path.join(os.tmpdir(), "tt-bozuk-"));
  fs.writeFileSync(path.join(veri, "index.json"), "{bozuk");
  const cikti = execFileSync(process.execPath, [path.join(__dirname, "cli.js"), "--ortam", "codex"],
    { input: JSON.stringify({ prompt: "rapor hazırla" }), env: { ...process.env, TURKCE_TETIK_HOME: veri }, stdio: ["pipe", "pipe", "ignore"] });
  assert.strictEqual(cikti.toString(), "");
  fs.rmSync(veri, { recursive: true, force: true });
});

test("kaçan istem günlüğü yalnız açıkça istenirse yazılır ve gizli bilgiyi atlar", () => {
  const { gecici, veri, calistir } = kurulum();
  calistir("cli.js", JSON.stringify({ prompt: "bambaşka uzun bir istem yazıyorum burada" }), ["--ortam", "codex"]);
  assert.ok(!fs.existsSync(path.join(veri, "kacan.log")));
  const env = { ...process.env, TURKCE_TETIK_HOME: veri, TURKCE_TETIK_KACAN: "1" };
  const yaz = (p) => execFileSync(process.execPath, [path.join(__dirname, "cli.js"), "--ortam", "codex"], { input: JSON.stringify({ prompt: p }), env });
  yaz("bambaşka uzun bir istem yazıyorum burada");
  const sahteAnahtar = ["s", "k"].join("") + "-" + "x".repeat(32);
  yaz("şu anahtarı kullan " + sahteAnahtar);
  const log = fs.readFileSync(path.join(veri, "kacan.log"), "utf8");
  assert.match(log, /bambaska/);
  assert.ok(!log.includes("anahtari kullan"));
  fs.rmSync(gecici, { recursive: true, force: true });
});

test("Hermes tarzı kategori alt klasörü taranır", () => {
  const kok = fs.mkdtempSync(path.join(os.tmpdir(), "tt-kat-"));
  fs.mkdirSync(path.join(kok, "yazim", "ozet"), { recursive: true });
  fs.writeFileSync(path.join(kok, "yazim", "ozet", "SKILL.md"), "---\nname: ozet\ndescription: x\n---\n");
  assert.deepStrictEqual(tara([kok], {}).map((k) => k.name), ["ozet"]);
  fs.rmSync(kok, { recursive: true, force: true });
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
  const { gecici, veri } = kurulum();
  const d = JSON.parse(fs.readFileSync(path.join(veri, "index.json"), "utf8"));
  assert.deepStrictEqual(d.kayitlar[0].triggers, ["rapor hazırla"]);
  assert.ok(path.isAbsolute(d.kayitlar[0].path));
  fs.rmSync(gecici, { recursive: true, force: true });
});

test("triggers.json yoksa örnek dosyadaki tetikler kullanılır", () => {
  const gecici = fs.mkdtempSync(path.join(os.tmpdir(), "tt-ornek-"));
  const skill = path.join(gecici, "skills", "commit");
  fs.mkdirSync(skill, { recursive: true });
  fs.writeFileSync(path.join(skill, "SKILL.md"), "---\nname: commit\ndescription: x\n---\n");
  const veri = path.join(gecici, "veri");
  fs.mkdirSync(veri);
  const d = insaEt([path.join(gecici, "skills")], veri);
  assert.ok(d.kayitlar[0].triggers.length > 0);
  fs.rmSync(gecici, { recursive: true, force: true });
});

test("kur.js JSON yapılandırmasına bir kez ekler, ikinci kez eklemez", () => {
  const { birlestir, ORTAMLAR } = require("./kur");
  const v = { hooks: { Stop: [] } };
  assert.strictEqual(birlestir("codex", ORTAMLAR.codex, v), true);
  assert.strictEqual(birlestir("codex", ORTAMLAR.codex, v), false);
  assert.match(v.hooks.UserPromptSubmit[0].hooks[0].command, /cli\.js" --ortam codex$/);
  const g = {};
  birlestir("gemini", ORTAMLAR.gemini, g);
  assert.strictEqual(g.hooks.BeforeAgent[0].hooks[0].timeout, 5000);
  const a = {};
  birlestir("antigravity", ORTAMLAR.antigravity, a);
  assert.strictEqual(a["turkce-tetik"].PreInvocation[0].type, "command");
});

test("dizin yoksa ilk çalıştırmada kurulur", () => {
  const veri = fs.mkdtempSync(path.join(os.tmpdir(), "tt-ilk-"));
  execFileSync(process.execPath, [path.join(__dirname, "cli.js"), "--ortam", "codex"],
    { input: JSON.stringify({ prompt: "merhaba" }), env: { ...process.env, TURKCE_TETIK_HOME: veri } });
  assert.ok(fs.existsSync(path.join(veri, "index.json")));
  fs.rmSync(veri, { recursive: true, force: true });
});

test("skill kendi tetiklerini SKILL.md metadata alanında taşır, triggers.json ile birleşir", () => {
  const gecici = fs.mkdtempSync(path.join(os.tmpdir(), "tt-meta-"));
  const skill = path.join(gecici, "skills", "turkcelint");
  fs.mkdirSync(skill, { recursive: true });
  fs.writeFileSync(path.join(skill, "SKILL.md"),
    "---\nname: turkcelint\ndescription: Türkçe metni sadeleştirir.\nmetadata:\n  turkce-tetik: \"metni sadeleştir; çeviri kokuyor\"\n---\n");
  const d = tara([path.join(gecici, "skills")], { turkcelint: ["anlamı koru"] });
  assert.deepStrictEqual(d[0].triggers, ["metni sadeleştir", "çeviri kokuyor", "anlamı koru"]);
  assert.deepStrictEqual(esle("şu metni sadeleştir", d).map((k) => k.name), ["turkcelint"]);
  fs.rmSync(gecici, { recursive: true, force: true });
});

test("metadata satırları açıklamaya karışmaz", () => {
  const a = onbilgi("---\nname: x\ndescription: >\n  uzun açıklama\nmetadata:\n  turkce-tetik: a; b\n  version: 1\n---\n");
  assert.strictEqual(a.description, "uzun açıklama");
  assert.strictEqual(a["metadata.turkce-tetik"], "a; b");
});

test("yeni skill klasörü eklenince dizin eski sayılır", () => {
  const gecici = fs.mkdtempSync(path.join(os.tmpdir(), "tt-eski-"));
  const kok = path.join(gecici, "skills"), veri = path.join(gecici, "veri");
  fs.mkdirSync(kok); fs.mkdirSync(veri);
  assert.strictEqual(dizinEski(veri, [kok]), true); // dizin yok
  insaEt([kok], veri);
  const gecmis = new Date(Date.now() - 60000);
  fs.utimesSync(kok, gecmis, gecmis);
  assert.strictEqual(dizinEski(veri, [kok]), false);
  const gelecek = new Date(Date.now() + 60000);
  fs.utimesSync(kok, gelecek, gelecek);
  assert.strictEqual(dizinEski(veri, [kok]), true);
  fs.rmSync(gecici, { recursive: true, force: true });
});

// --- 0.5.0: ek soyma, olumsuz tetik, güven, açıklama, geri bildirim, ölçek ---
const { ekliEslesir } = require("./ek");
const { acikla, eslePuanli } = require("./tetik");

test("ünlü uyumu: yanlış ünlülü ek gövdeyi eşleştirmez", () => {
  assert.strictEqual(ekliEslesir("kalemler", "kalem"), true);
  assert.strictEqual(ekliEslesir("kalemlar", "kalem"), false);
  assert.strictEqual(ekliEslesir("kitaplarda", "kitap"), true);
});

test("ünsüz yumuşaması: kitabı ~ kitap, kanadı ~ kanat", () => {
  assert.strictEqual(ekliEslesir("kitabi", "kitap"), true);
  assert.strictEqual(ekliEslesir("kanadi", "kanat"), true);
  assert.strictEqual(ekliEslesir("kod", "kot"), false);
});

test("kısa kökte benzer sözcük eşleşmez (kodak ~ kod değil), ekli hâl eşleşir", () => {
  const d = [{ name: "kod-incele", description: "", path: "k", triggers: ["kod incele"] }];
  assert.strictEqual(esle("kodak incele", d, { esik: 7 }).length, 0);
  assert.strictEqual(esle("kodları inceler misin", d, { esik: 7 }).length, 1);
});

test("yumuşama ve fiil ekleri tetikte çalışır", () => {
  const d = [{ name: "ozet", description: "", path: "o", triggers: ["kitap özetle"] }];
  assert.strictEqual(esle("kitabı özetler misin", d).length, 1);
  assert.strictEqual(esle("kitapları özetleyebilir misin", d).length, 1);
});

test("olumsuz tetik skill'i eler", () => {
  const d = [{ name: "turkcelint", description: "", path: "b", triggers: ["metni sadeleştir"], olumsuz: ["python"] }];
  assert.strictEqual(esle("metni sadeleştir", d).length, 1);
  assert.strictEqual(esle("python metnini sadeleştir", d).length, 0);
});

test("olumsuz tetik SKILL.md metadata ve triggers.json'dan okunur", () => {
  const gecici = fs.mkdtempSync(path.join(os.tmpdir(), "tt-"));
  const a = path.join(gecici, "skills", "a"), b = path.join(gecici, "skills", "b");
  fs.mkdirSync(a, { recursive: true }); fs.mkdirSync(b, { recursive: true });
  fs.writeFileSync(path.join(a, "SKILL.md"), '---\nname: a\ndescription: x\nmetadata:\n  turkce-tetik: "rapor hazırla"\n  turkce-tetik-olumsuz: "taslak; deneme"\n---\n');
  fs.writeFileSync(path.join(b, "SKILL.md"), "---\nname: b\ndescription: y\n---\n");
  const kayit = tara([path.join(gecici, "skills")], { b: { tetik: ["not al"], olumsuz: ["sesli"] } });
  assert.deepStrictEqual(kayit.find((k) => k.name === "a").olumsuz, ["taslak", "deneme"]);
  assert.deepStrictEqual(kayit.find((k) => k.name === "b").olumsuz, ["sesli"]);
  fs.rmSync(gecici, { recursive: true, force: true });
});

test("eşik TURKCE_TETIK_ESIK ile yükseltilir, puan ve güven dönülür", () => {
  const e = eslePuanli("şu kodu gözden geçir", dizin);
  assert.strictEqual(e.length, 1);
  assert.ok(e[0].puan >= 7);
  process.env.TURKCE_TETIK_ESIK = "50";
  try { assert.strictEqual(esle("şu kodu gözden geçir", dizin).length, 0); }
  finally { delete process.env.TURKCE_TETIK_ESIK; }
});

test("açıkla kipi puanın kaynağını yazar", () => {
  const metin = acikla("şu kodu gözden geçir", dizin);
  assert.match(metin, /code-review: \d+ puan \(önerilir/);
  assert.match(metin, /\+7 tetik ifadesi tam geçiyor/);
  assert.match(acikla("hava nasıl", dizin), /Hiçbir skill/);
});

test("cli.js --acikla ve --yanlis: geri bildirimden sonra aynı istem önerilmez", () => {
  const { gecici, veri, calistir } = kurulum();
  assert.match(calistir("cli.js", "", ["--acikla", "rapor", "hazırla"]), /ornek: \d+ puan/);
  assert.match(calistir("cli.js", "", ["rapor", "hazırla"]), /ornek/);
  assert.match(calistir("cli.js", "", ["--yanlis", "ornek", "rapor hazırla"]), /olumsuz tetik eklendi/);
  assert.ok(fs.existsSync(path.join(veri, "yanlis.json")));
  assert.strictEqual(calistir("cli.js", "", ["rapor", "hazırla"]), "");
  assert.match(calistir("cli.js", "", ["--acikla", "rapor", "hazırla"]), /olumsuz tetik tuttu/);
  fs.rmSync(gecici, { recursive: true, force: true });
});

test("çıktı güven düzeyini taşır", () => {
  const { gecici, calistir } = kurulum();
  assert.match(calistir("cli.js", "", ["rapor", "hazırla"]), /\[güven: (düşük|orta|yüksek)\]/);
  fs.rmSync(gecici, { recursive: true, force: true });
});

test("1000 skill'de eşleştirme gecikmesi sınırın altında kalır", () => {
  const kelimeler = ["rapor", "metin", "görsel", "veri", "tablo", "çeviri", "özet", "kod", "mail", "plan", "bütçe", "sunum"];
  const buyuk = Array.from({ length: 1000 }, (_, i) => ({
    name: `skill-${i}`, description: `Örnek açıklama ${kelimeler[i % 12]} ${kelimeler[(i * 7) % 12]}`, path: `s${i}`,
    triggers: [0, 1, 2, 3, 4].map((j) => `${kelimeler[(i + j) % 12]} ${kelimeler[(i * j + 3) % 12]} yap${i}`),
  }));
  esle("bu raporu özetler misin", buyuk); // ısınma
  const t0 = process.hrtime.bigint();
  for (let n = 0; n < 5; n++) esle("bu raporu özetler misin, sonra tabloyu çevir", buyuk);
  const ms = Number(process.hrtime.bigint() - t0) / 1e6 / 5;
  // Kanca istem başına bir kez çalışır; CI makinesi yavaş olabileceğinden sınır cömert (ölçülen değer CHANGELOG'da).
  assert.ok(ms < 400, `istem başına ${ms.toFixed(1)} ms`);
  console.log(`# 1000 skill: istem başına ${ms.toFixed(1)} ms`);
});
