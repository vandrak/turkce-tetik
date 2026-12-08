# Değişiklikler

## 0.2.0 — 2026-12-08

- Claude Code eklentisi olarak kurulabilir: `/plugin install turkce-tetik --marketplace vandrak/turkce-tetik`.
- Eklentide dizin her oturum açılışında kendiliğinden yenilenir (SessionStart).
- `index.json` ve `triggers.json` eklenti veri klasöründe (`CLAUDE_PLUGIN_DATA`) tutulur, güncellemede silinmez. Elle kurulumda eskisi gibi depo klasöründe.
- `build.js` eklentilerle gelen skill'leri de tarar (her eklentinin en yeni sürümü).
- Dizindeki skill yolları mutlak yazılır.
- `triggers.json` yoksa `triggers.example.json` kullanılır; eklenti kurulur kurulmaz çalışır.

## 0.1.0

- İlk sürüm.
