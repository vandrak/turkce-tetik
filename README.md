<img src="docs/img/logo.svg" width="96" alt="turkce-tetik logo">

# turkce-tetik

**Türkçe istemleri eşleşen `SKILL.md` dosyalarına yönlendiren, std-only Rust binary & zero-dependency Node.js hook. Claude Code, Codex, Gemini CLI, Antigravity, Hermes, Qwen Code, Factory Droid ve Windsurf/Devin ile çalışır.**
*A std-only Rust binary & zero-dependency Node.js hook that routes Turkish prompts to matching `SKILL.md` files, for Claude Code, Codex, Gemini CLI, Antigravity, Hermes and more.*

[![Sürüm](https://img.shields.io/github/v/release/vandrak/turkce-tetik?label=s%C3%BCr%C3%BCm)](https://github.com/vandrak/turkce-tetik/releases) [![Rust CI](https://github.com/vandrak/turkce-tetik/actions/workflows/rust.yml/badge.svg)](https://github.com/vandrak/turkce-tetik/actions/workflows/rust.yml) [![Lisans: MIT](https://img.shields.io/badge/lisans-MIT-blue)](LICENSE) ![Rust std-only](https://img.shields.io/badge/rust-std--only-DEA584) ![Node 18+](https://img.shields.io/badge/node-18%2B-339933) ![Bağımlılık yok](https://img.shields.io/badge/ba%C4%9F%C4%B1ml%C4%B1l%C4%B1k-0-brightgreen) ![Ağ çağrısı yok](https://img.shields.io/badge/a%C4%9F%20%C3%A7a%C4%9Fr%C4%B1s%C4%B1-yok-brightgreen)

[English](README.en.md)

Ajan skill açıklamaları çoğunlukla İngilizce olduğu için Türkçe istekte doğru skill seçilmeyebilir. `turkce-tetik`, tanımladığınız Türkçe tetik ifadelerini yerelde eşleştirir: Türkçe harfleri katlar, ünlü uyumuna ve ünsüz yumuşamasına bakarak ekleri soyar (kitabı ~ kitap, kalemler ~ kalem). Yalnız eşleşme olduğunda ilgili `SKILL.md` yolunu ajana bildirir. Eşleşme yoksa hiçbir çıktı üretmez; ağ veya model çağrısı yapmaz.

**Rust-first:** `turkce-tetik-rs` (`v0.6.0`) std-only, 0 bağımlılık, `159/159` Node paritesi; soğuk başlatma `68.96 -> 15.68 ms` (4.40x), tepe bellek `63.91 -> 3.17 MiB` (20.2x). Node.js hook eşdeğer alternatif olarak kalır.

![Akış: istem yerelde eşleşir, en çok 3 SKILL.md yolu döner](docs/img/overview.svg)

## 10 saniyede dene

Kurulum yapmadan, gerçek skill dizininize dokunmadan (Rust ≥ 1.85):

```bash
git clone https://github.com/vandrak/turkce-tetik && cd turkce-tetik
cargo run --quiet --manifest-path rust/Cargo.toml -- "şu metni sadeleştirir misin"
```

```text
Türkçe tetik eşleşmesi. İstek bu işe uyuyorsa ilgili skill'i kullan: ...
- ornek-sadelestir → .../examples/skills/ornek-sadelestir/SKILL.md
```

`cargo run --quiet --manifest-path rust/Cargo.toml -- "bugün hava nasıl"` eşleşme bulmaz ve hiçbir şey eklemez: kanca yalnız iş olduğunda konuşur.

<details>
<summary>Node.js alternatifi</summary>

```bash
node examples/dene.js "şu metni sadeleştirir misin"
```
</details>

## Kurulum (Rust-first)

### Rust binary (öncelikli, `turkce-tetik-rs` v0.6.0)

Harici crate yok, ağ çağrısı yok; Node hook ile `159/159` diferansiyel parite.

```bash
cd rust
cargo build --release --locked
# Windows: target\release\turkce-tetik-rs.exe
# Linux:   target/release/turkce-tetik-rs
echo '{"prompt":"metni sadeleştir"}' | ./target/release/turkce-tetik-rs --ortam claude
```

Hazır statik binary'ler `v0.6.0` [Releases](https://github.com/vandrak/turkce-tetik/releases) sayfasında (Windows `x86_64-pc-windows-msvc`, Linux `x86_64-unknown-linux-musl`, `SHA256SUMS.txt`).

Elle deneme:

```bash
./target/release/turkce-tetik-rs "şu metni anlamını bozmadan sadeleştir"
echo '{"prompt":"metni sadeleştir"}' | ./target/release/turkce-tetik-rs --ortam gemini
```

### Node.js hook (alternatif)

Node.js 18+ gerekir, başka bağımlılık yok.

```text
/plugin marketplace add vandrak/turkce-tetik
/plugin install turkce-tetik@turkce-tetik
```

Eklenti her oturum açılışında skill dizinini yeniler. Dizin ve tetik dosyası eklentinin veri klasöründe durur (`~/.claude/plugins/data/` altında), güncellemede silinmez.

Diğer ortamlar için `kur.js`:

```bash
git clone https://github.com/vandrak/turkce-tetik ~/.turkce-tetik-kod
cd ~/.turkce-tetik-kod
node kur.js                       # makinedeki ortamları bulur, ne ekleyeceğini gösterir (dosyaya dokunmaz)
node kur.js --ortam codex --yaz   # yapılandırmaya yazar, önce .bak-turkce-tetik yedeği alır
```

`kur.js` aynı kancayı ikinci kez eklemez. Yorum içeren (düz JSON olmayan) dosyalara ve YAML'a yazmaz; eklenecek parçayı basar.

| Ortam | Kanca | Yapılandırma | Durum |
|---|---|---|---|
| Claude Code | `UserPromptSubmit` | eklenti ya da `~/.claude/settings.json` (`--ortam claude` ile) | kanca biçimi ve eklenti kancaları testle doğrulandı; 0.3 eklenti kurulumu denenmedi |
| Codex CLI | `UserPromptSubmit` | `~/.codex/hooks.json` (ilk çalıştırmada `/hooks` ile onaylanır) | belgelere göre, denenmedi |
| Gemini CLI | `BeforeAgent` | `~/.gemini/settings.json` | belgelere göre, denenmedi |
| Antigravity (agy) | `PreInvocation` | `~/.gemini/config/hooks.json` | belgelere göre, denenmedi |
| Hermes Agent | `pre_llm_call` | `~/.hermes/config.yaml` (parça elle eklenir) | belgelere göre, denenmedi |
| Qwen Code | `UserPromptSubmit` | `~/.qwen/settings.json` | belgelere göre, denenmedi |
| Factory Droid | `UserPromptSubmit` | `~/.factory/settings.json` | belgelere göre, denenmedi |
| Windsurf / Devin | `UserPromptSubmit` | Devin kullanıcı `config.json` | belgelere göre, denenmedi |
| OpenCode, Amp, Cline, Kilo | TypeScript eklenti API'si | `node kur.js --agents-md` bloğu | yalnız talimat dosyası |
| Cursor, GitHub Copilot, Goose | Kanca bağlam ekleyemiyor | `node kur.js --agents-md` bloğu | yalnız talimat dosyası |

"Belgelere göre" satırları ortamların Aralık 2026 belgelerindeki kanca biçimine göre yazıldı ve testlerde o biçimle denetleniyor; bu sürümde o ortamların kendisinde çalıştırılmadı. Kanca biçimleri her ortamın resmî belgelerinden alındı. Sorun görürseniz issue açın.

Kancası olmayan ortamlarda `node kur.js --agents-md` çıktısını `AGENTS.md` dosyanıza ekleyin. Ajan, Türkçe bir işte hangi skill'in uyduğunu sormak için `cli.js`'yi kendisi çalıştırır. Bu yol kanca kadar güvenilir değildir, çünkü ajanın komutu çalıştırmayı seçmesine bağlıdır.

### Yapay zekâ ajanınla kur

Aşağıdaki metni ajanınıza olduğu gibi yapıştırın:

```text
https://github.com/vandrak/turkce-tetik istem kancasını bu makineye kur (Rust-first).
1. Rust binary (öncelikli): depoyu klonla, `cd rust && cargo build --release --locked` çalıştır;
   binary'yi `./target/release/turkce-tetik-rs --ortam <ortam>` olarak hook'a bağla (claude|codex|gemini|antigravity|hermes|devin|qwen|droid). Rust ≥ 1.85 gerekir.
2. Node.js alternatifi (18+): Claude Code'daysan `claude plugin marketplace add vandrak/turkce-tetik` ve
   `claude plugin install turkce-tetik@turkce-tetik`; başka ortamdaysan `node kur.js` çalıştır, çıktıyı göster,
   onaylarsam `node kur.js --ortam <ortam> --yaz` ile kur (codex, gemini, antigravity, qwen, droid, devin).
3. Doğrula: `turkce-tetik-rs "metni sadeleştir"` (veya `node cli.js "metni sadeleştir"`) eşleşeni yazar; boş çıktı normaldir.
4. Neyi nereye yazdığını ve yedek dosyalarının yolunu bana bildir.
```

Ajanlar için özet: [llms.txt](llms.txt).

## Tetikler

Tetikler iki yerden gelir ve birleştirilir:

**1. Skill'in kendisi.** Skill yazarı Türkçe tetikleri `SKILL.md` önbilgisindeki `metadata` alanına `;` ile ayırarak yazabilir. Bu alan Agent Skills standardının parçasıdır; öbür ajanlar onu yok sayar, skill her yerde aynı çalışır.

```yaml
---
name: turkcelint
description: ...
metadata:
  turkce-tetik: "metni sadeleştir; çeviri kokuyor; doğal türkçe yap"
---
```

**2. Sizin dosyanız.** Kendi ifadelerinizi veri klasörüne `triggers.json` olarak yazın (`~/.turkce-tetik/`, Claude Code eklentisinde eklentinin veri klasörü). Yoksa `triggers.example.json` kullanılır. Buradaki ifadeler skill'in kendi tetiklerine eklenir, onları silmez.

```json
{
  "code-review": { "tetik": ["kodu gözden geçir", "diff kontrol et"], "nasil": "değişiklikleri incele, sonra özetle" },
  "turkcelint": ["şu yazıyı toparla"]
}
```

Skill klasörüne yeni bir skill eklenince ya da `triggers.json` değişince dizin bir sonraki istemde kendiliğinden yenilenir. Var olan bir `SKILL.md`'yi düzenlediyseniz `node build.js` çalıştırın.

`build.js` şu kullanıcı klasörlerini tarar: `~/.agents/skills` (ortak yol) ve `~/.claude`, `~/.codex`, `~/.gemini` (+ `config`, `antigravity`), `~/.config/opencode`, `~/.hermes` (kategori alt klasörleri dahil), `~/.cursor`, `~/.copilot`, `~/.qwen`, `~/.factory`, `~/.kiro`, `~/.config/devin`, `~/.cline`, `~/.roo`, `~/.kilo`, `~/.config/agents` altındaki `skills` klasörleri, ayrıca Claude Code eklentileriyle gelen skill'ler. Ek klasör için `TURKCE_TETIK_DIZINLER` (yol ayırıcısıyla) ya da `node build.js <klasör>`.

## Nasıl eşleştirir

- Türkçe karakterli ve karaktersiz yazım aynı sayılır.
- Sözcükler ek almış hâlleriyle sırasız eşleşir. Ek soyma ünlü uyumunu denetler (`kalemler` kalem'e bağlanır, `kalemlar` bağlanmaz) ve ünsüz yumuşamasını bilir (`kitabı` kitap'a, `kanadı` kanat'a bağlanır). Kısa köklerde benzer sözcük tutmaz: `kodak`, `kod` tetiğini çalıştırmaz.
- Çok sözcüklü tetiğin hepsi varsa 7, en az üçte ikisi varsa 4 puan verilir. Tek sözcüklü tetikler de çalışır.
- Pek çok skill'in tetiğinde geçen sözcükler ayırt edici sayılmaz (dizin kurulurken kendiliğinden ayıklanır).
- İstemde `skill: ad` yazarsanız o skill öne alınır.
- Skill adı ve açıklaması da puana katılır. Puanı eşiği geçenler arasından en çok 3 öneri, puan sırasıyla verilir; lider puanın yarısından azı elenir.
- `/` komutlarını, `<` ile başlayan sistem metinlerini ve 600 karakterden uzun istemleri atlar.
- Antigravity'de kanca her model çağrısından önce çalışır; aynı istem için öneri bir kez eklenir.

Eklenen metin ortamdan bağımsızdır: ajana skill'i kendi aracıyla çağırmasını ya da `SKILL.md` dosyasını okuyup uygulamasını söyler.

## Güven düzeyi ve eşik

Her öneri satırının sonunda puana bağlı bir güven düzeyi yazar: `[güven: yüksek]` (15 ve üstü), `orta` (10 ve üstü), `düşük`. Varsayılan eşik 7'dir. Çok öneri geliyorsa `TURKCE_TETIK_ESIK=10` gibi bir değerle yükseltin; öneri azalır, ama daha emin olanlar kalır.

## Neden bu skill? (`--acikla`)

Bir istemin hangi skill'i neden önerdiğini ya da neden önermediğini görmek için:

```bash
node cli.js --acikla "commit mesajını yazar mısın"
```

Çıktı, en çok puan alan beş skill'i ve her puanın kaynağını (tetik, ad, açıklama) listeler. Eşiğin altında kalanlar da görünür. Eşleşmeyi değiştirmez, yalnız okur.

![Terminalde --acikla ve --yanlis çıktısı](docs/img/demo.svg)

## Yanlış eşleşmeyi düzeltme

Bir istem yanlış skill'e gittiyse:

```bash
node cli.js --yanlis ornek-commit "commit mesajını yazar mısın"
```

İstemin ayırt edici sözcükleri veri klasöründeki `yanlis.json` dosyasına, o skill'in olumsuz ifadesi olarak yazılır (skill başına son 50). Bu sözcüklerin hepsini içeren istemlerde skill bir daha önerilmez. İstem metni yalnız bu komutu siz çalıştırırsanız ve yalnız yerelde saklanır.

## Olumsuz tetik

Bir skill'in belli sözcükler varken önerilmemesini isterseniz olumsuz ifade yazın. Skill'in kendi `SKILL.md` önbilgisinde:

```yaml
metadata:
  turkce-tetik: "rapor hazırla"
  turkce-tetik-olumsuz: "taslak; deneme"
```

ya da `triggers.json` içinde:

```json
{ "rapor": { "tetik": ["rapor hazırla"], "olumsuz": ["taslak"] } }
```

İfadedeki bütün sözcükler (ekli hâlleriyle) istemde geçiyorsa skill elenir.

## Rust portu (`turkce-tetik-rs`)

Node.js kurulumu istemeyen ortamlar için `rust/` altında saf `std` Rust portu bulunur: harici crate yok, ağ çağrısı yok, Node hook ile birebir diferansiyel parite (`rust/tests/differential.js`, 159/159 vaka). `edition = "2024"` olduğu için derleme için **Rust ≥ 1.85** gerekir.

```bash
cd rust
cargo build --release --locked
# Windows: target\release\turkce-tetik-rs.exe
# Linux:   target/release/turkce-tetik-rs
echo '{"prompt":"metni sadeleştir"}' | ./target/release/turkce-tetik-rs --ortam claude
```

Statik binary'ler `v0.6.0` Releases sayfasında indirilebilir: Windows (`+crt-static`, `x86_64-pc-windows-msvc`) ve Linux (`x86_64-unknown-linux-musl`), `SHA256SUMS.txt` ile birlikte. `TURKCE_TETIK_HOME` ve `TURKCE_TETIK_ESIK` ortam değişkenleri Node sürümüyle aynı çalışır.

![Node.js vs Rust soğuk başlatma ve tepe bellek](docs/img/benchmark-rust.svg)

## Hız

Her istemde bir kez çalışır ve ağa çıkmaz. Bu depodaki testte 1.000 skill ve skill başına 5 tetikle istem başına ölçülen süre bir geliştirme makinesinde yaklaşık 75–95 ms'dir; skill sayısı birkaç yüzü geçmeyen kurulumlarda bunun çok altında kalır. Test sınırı yavaş CI makineleri için 400 ms'dir. `rust/tests/benchmark.ps1 -Runs 25` ölçümünde Node 18+ → Rust soğuk başlatma medyanı **68,96 → 15,68 ms (4,40x)**, tepe bellek **63,91 → 3,17 MiB (20,2x)**; release binary **394 KB**.

## Gizlilik

Ağ çağrısı yapmaz, model çağırmaz. Varsayılan olarak istemlerinizi kaydetmez.

İsteğe bağlı: `TURKCE_TETIK_KACAN=1` ortam değişkeniyle, eşleşme bulunamayan istemler veri klasöründeki `kacan.log` dosyasına yazılır (son 300 satır, 150 karakterle kesilmiş). Böylece hangi ifadelere tetik eklemeniz gerektiğini görürsünüz. Anahtar, parola, e-posta ya da uzun rastgele dizgeye benzeyen istemler yazılmaz. Bu süzgeç kusursuz değildir; gizli bilgi yazdığınız ortamlarda açmayın.

## Sınırlar

- Kural tabanlıdır, anlamı kavramaz. İlgisiz öneri çıkabilir; `--acikla` nedenini gösterir, `--yanlis` o istemi susturur.
- Ek soyma sık kullanılan ekleri kapsar. İstisnalı ünlü uyumu (`saatler`, `rollerin`) tutmayabilir; böyle durumda tetiğe ekli hâlini de yazın.
- Tetik yazmadığınız İngilizce skill'ler Türkçe istemde çoğunlukla eşleşmez.
- Claude Code dışındaki ortamlarda yalnız belgelenmiş kanca biçimine göre test edildi.

## Sık Sorulan Sorular

**turkce-tetik skill'i kendisi mi çalıştırır?**
Hayır. Eşleşen en fazla 3 `SKILL.md` yolunu bağlama ekler. Uygulamaya ajan karar verir.

**Eşleşme olmadığında token harcar mı?**
Hayır. Hiçbir şey yazmaz.

**Kanca hata verirse istemim engellenir mi?**
Hayır. Hata durumunda stderr'e yazar ve boş çıkar (çıkış kodu 0).

**0.3'ten geçiş?**
Bir şey yapmanız gerekmez. `triggers.example.json` artık turkcelint satırını içermiyor, çünkü turkcelint 0.3.2 ve sonrası tetiklerini kendisi taşıyor. Eski bir turkcelint kullanıyorsanız ifadeleri `triggers.json` dosyanıza ekleyin.

**0.2'den geçiş?**
Claude Code eklentisinde bir şey yapmanız gerekmez. Elle kurulumda dizin artık `~/.turkce-tetik/` altında; eski klasördeki `triggers.json` dosyanızı oraya taşıyın. `hook.js` aynı şekilde çalışmaya devam eder.

**0.4'ten geçiş?**
Bir şey yapmanız gerekmez. Eşleşme kuralları ek soymaya geçti: kısa köklerde eskisinden az, ekli fiil ve yumuşayan köklerde daha çok eşleşme çıkar. Beklenmedik bir öneri görürseniz `--acikla` ile nedenine bakın.

**Test nasıl çalıştırılır?**
`node --test test.js`

## Katkı

"Denenmedi" yazan bir ortamda denediyseniz ya da bir istek yanlış skill'e gittiyse [issue formlarından](https://github.com/vandrak/turkce-tetik/issues/new/choose) birini doldurun. Kendi skill'inize Türkçe tetik eklemek için SKILL.md'ye `metadata: turkce-tetik: "ifade; ifade"` yazmanız yeterli. Kod katkısı için [CONTRIBUTING.md](CONTRIBUTING.md) ve [AGENTS.md](AGENTS.md).

## İlgili projeler

- [turkcelint](https://github.com/vandrak/turkcelint): Türkçe metni sadeleştirip anlam kaybını betikle denetleyen skill. Türkçe tetiklerini kendi `SKILL.md`'sinde taşır. İkisini aynı ajana kurmanız yeterli, ek ayar gerekmez: "metni sadeleştir" gibi bir istekte turkce-tetik turkcelint'i önerir, kullanıp kullanmamaya ajan karar verir. Ayrı ayrı da çalışırlar: turkce-tetik başka skill'leri yönlendirir, turkcelint tek başına bir skill ve komut satırı aracıdır.
- [2gb-vram-llm-orchestrator](https://github.com/vandrak/2gb-vram-llm-orchestrator): düşük VRAM'de yerel model kurulumu. turkce-tetik model çağırmadığı için böyle makinelerde istem başına ek yük getirmez.
- [hata-hafizasi-agent-memory](https://github.com/vandrak/hata-hafizasi-agent-memory): Ajanlar için yerel hata hafızası: hata, kök neden ve çözümü kaydeder, aynı hata dönünce gösterir.
- [oturum-devir-agent-handoff](https://github.com/vandrak/oturum-devir-agent-handoff): Bir ajan oturumunun kaldığı yerden başka oturumun ya da aracın HANDOFF.md ile devam etmesi.
- [t3-orkestra-multi-agent](https://github.com/vandrak/t3-orkestra-multi-agent): Maliyet bilinçli çok ajanlı orkestrasyon: devir kuralları, yedek zincirleri, plan denetimi, worktree şeritleri.
- [skill-evrim-agent-skills](https://github.com/vandrak/skill-evrim-agent-skills): Kanıttan SKILL.md taslağı çıkarır; belirtim, sır ve bağlantı denetimi yapar, sürümlü paket üretir.
- [bayt-kanitli-re-reverse-engineering](https://github.com/vandrak/bayt-kanitli-re-reverse-engineering): Ajanların tersine mühendislik iddialarını (offset, struct, sağlama toplamı) dosya baytlarıyla doğrular.
- [kisa-video-kurgu-ffmpeg-shorts](https://github.com/vandrak/kisa-video-kurgu-ffmpeg-shorts): ffmpeg ile GPU gerektirmeden dikey kısa video (Shorts, Reels) kurgulayan skill ve CLI.

## Geliştiren

[Süleyman Arif Gürü](https://www.sektorpostasi.com/yazarlar/suleyman-arif-guru/), dijital pazarlama ve SEO uzmanı. Türkçe SEO, yapay zekâ araması ve ölçümleme üzerine yazılarını [Sektör Postası](https://www.sektorpostasi.com/)'nda yayımlıyor; diğer araçları için [github.com/vandrak](https://github.com/vandrak).

## Lisans

[MIT Lisansı](LICENSE) © 2026 vandrak. Kodu ticari projeler dahil özgürce kullanabilir, değiştirebilir ve dağıtabilirsiniz; telif ve lisans bildirimini korumanız yeterli. Yazılım "olduğu gibi", garantisiz sunulur.
