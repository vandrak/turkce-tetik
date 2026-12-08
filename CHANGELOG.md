# Değişiklikler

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
