# Değişiklikler

## [0.6.0] - 2026-12-25

- `rust/` altına saf `std` Rust portu (`turkce-tetik-rs`) eklendi: harici crate yok, ağ çağrısı yok, Node hook ile birebir diferansiyel parite (`rust/tests/differential.js`, 159/159 vaka). `edition = "2024"` gereği Rust ≥ 1.85.
- `rust/Cargo.toml` sürümü `0.6.0`, `license = "MIT"` ve `repository` alanları tamamlandı; `Cargo.lock` senkron.
- `rust/tests/benchmark.ps1 -Runs 25` ölçümü: soğuk başlatma medyanı 68,96 → 15,68 ms (4,40x), tepe bellek 63,91 → 3,17 MiB (20,2x), release binary 394 KB. `docs/img/benchmark-rust.svg` her iki README'ye eklendi.
- `.github/workflows/rust.yml` (Ubuntu + Windows, `cargo test`, `clippy`, `build --release`) ve `.github/workflows/release.yml` (Linux musl + Windows `+crt-static`, `--locked`, `SHA256SUMS.txt`) eklendi.
- README (TR, EN) `Rust CI` + `Rust std-only` rozetleri ve Rust portu bölümüyle güncellendi.

## 0.5.0 — 2026-12-10

- Ek soyma (`ek.js`): sözcükler ünlü uyumunu denetleyen ek zincirinden soyulur ve ünsüz yumuşaması bilinir (kitabı ~ kitap, kanadı ~ kanat, kalemler ~ kalem; kalemlar ~ kalem değil). Kısa köklerde benzer sözcük artık tutmaz (kodak ~ kod değil). Eski kök payı yalnız 7+ harfli köklerde yedek olarak kaldı.
- Güven düzeyi: öneri satırları `[güven: yüksek|orta|düşük]` taşır. Eşik `TURKCE_TETIK_ESIK` ile ayarlanır (varsayılan 7).
- `node cli.js --acikla "istem"`: puanın kaynağını (tetik, ad, açıklama) ve eşik durumunu yazar.
- Olumsuz tetik: `SKILL.md` içinde `metadata: turkce-tetik-olumsuz: "ifade; ifade"` ya da `triggers.json` içinde `"olumsuz": [...]`. İfadenin sözcükleri istemde varsa skill önerilmez.
- `node cli.js --yanlis skill-adi "istem"`: yanlış eşleşmeyi veri klasöründeki `yanlis.json` dosyasına olumsuz ifade olarak yazar.
- Eşleştirme ölçeği testi: 1.000 skill ve skill başına 5 tetikte istem başına yaklaşık 75–95 ms (geliştirme makinesi); test sınırı 400 ms.
- Testler 24'ten 35'e çıktı.
- README: kanca biçimlerinin kaynağı uyumluluk tablosunun altındaki nota yazıldı. Paylaşım görseli, akış şeması ve terminal örneği yenilendi.

## 0.4.0 — 2026-12-08

- Skill'ler Türkçe tetiklerini kendi `SKILL.md` önbilgisinde taşıyabilir: `metadata: turkce-tetik: "ifade; ifade"`. `triggers.json` bu tetiklere eklenir, onları silmez. Bir skill'e tetik eklemek için turkce-tetik'te değişiklik gerekmez.
- Dizin, bir skill klasörüne skill eklenince ya da `triggers.json` değişince bir sonraki istemde kendiliğinden yenilenir (önceden yalnız dizin hiç yokken kuruluyordu).
- `triggers.example.json` turkcelint satırını içermez; turkcelint 0.3.2 tetiklerini kendisi taşır.

## 0.3.0 — 2026-12-08

- Claude Code dışındaki ajan ortamları: yeni `cli.js --ortam <ad>` tek giriş noktası; Codex (`UserPromptSubmit`), Gemini CLI (`BeforeAgent`), Antigravity (`PreInvocation`, aynı istem için bir kez), Hermes (`pre_llm_call`), Qwen Code, Factory Droid ve Windsurf/Devin biçimlerini yazar.
- `kur.js`: kurulu ortamları bulur, kancayı yapılandırmaya yedekli ve tek sefer ekler. Varsayılan kuru çalışmadır. Kancası bağlam ekleyemeyen ortamlar (Cursor, Copilot, Goose) ve TypeScript eklentisi isteyenler (OpenCode, Amp, Cline, Kilo) için `--agents-md` bloğu.
- `build.js` bütün ortamların kullanıcı skill klasörlerini tarar (ortak `~/.agents/skills` önce), Hermes kategori alt klasörleri dahil. `TURKCE_TETIK_DIZINLER` ile ek klasör.
- Eşleştirme: tek sözcüklü tetikler, çok sözcüklü tetikte üçte iki kısmi puan, çok yaygın tetik sözcüklerinin kendiliğinden ayıklanması, `skill: ad` ile zorlama.
- Tetik girdisi nesne olabilir: `{ "tetik": [...], "nasil": "..." }`.
- Eklenen metin ortamdan bağımsız (Claude Code'a özgü araç adı yok).
- İsteğe bağlı kaçan istem günlüğü (`TURKCE_TETIK_KACAN=1`), gizli bilgiye benzeyen istemleri yazmaz. Varsayılan kapalı.
- Dizin yoksa ilk istemde kendiliğinden kurulur. Kanca hatası istemi engellemez.
- Elle kurulumda veri klasörü `~/.turkce-tetik/` (değiştirmek için `TURKCE_TETIK_HOME`). Claude Code eklentisinde değişiklik yok; `hook.js` çalışmaya devam eder.
- Dizin biçimi `{ surum, kayitlar, durdur }`; 0.2'nin düz dizi biçimi de okunur.

## 0.2.0 — 2026-12-08

- Claude Code eklentisi olarak kurulabilir: `/plugin install turkce-tetik --marketplace vandrak/turkce-tetik`.
- Eklentide dizin her oturum açılışında kendiliğinden yenilenir (SessionStart).
- `index.json` ve `triggers.json` eklenti veri klasöründe (`CLAUDE_PLUGIN_DATA`) tutulur, güncellemede silinmez. Elle kurulumda eskisi gibi depo klasöründe.
- `build.js` eklentilerle gelen skill'leri de tarar (her eklentinin en yeni sürümü).
- Dizindeki skill yolları mutlak yazılır.
- `triggers.json` yoksa `triggers.example.json` kullanılır; eklenti kurulur kurulmaz çalışır.

## 0.1.0

- İlk sürüm.
