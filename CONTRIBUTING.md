# Katkı

turkce-tetik'e en çok iki şey yardımcı olur:

1. **Ortam raporu.** README'deki tabloda "belgelere göre, denenmedi" yazan bir ajanda (Codex, Gemini CLI, Antigravity, Qwen Code, Droid, Devin…) denediyseniz [ortam raporu](https://github.com/vandrak/turkce-tetik/issues/new?template=ortam-raporu.yml) açın. Doğrulanan satır "denendi" olur.
2. **Tetik önerisi.** Bir Türkçe istek beklediğiniz skill'e gitmediyse ya da yanlış skill'e gittiyse [tetik önerisi](https://github.com/vandrak/turkce-tetik/issues/new?template=tetik-onerisi.yml) formunu doldurun. Kendi skill'inizi yazıyorsanız tetikleri doğrudan SKILL.md'ye ekleyebilirsiniz:

```yaml
metadata:
  turkce-tetik: "metni sadeleştir; çeviri kokuyor"
```

## Kod katkısı

- Önce [AGENTS.md](AGENTS.md)'yi okuyun: yapı, test komutu, yeni ortam ekleme adımları orada.
- Bağımlılık eklemeyin.
- `node test.js` geçmeden çekme isteği açmayın.
- Türkçe ve İngilizce README birlikte güncellenir.

---

## Contributing (English)

The two most useful contributions are an **agent report** (you ran the hook on Codex, Gemini CLI, Antigravity, Qwen Code, Droid or Devin and it worked or failed) and a **trigger suggestion** (a Turkish prompt went to the wrong skill or to none). Skill authors can ship their own triggers in SKILL.md under `metadata.turkce-tetik`. For code, read [AGENTS.md](AGENTS.md), keep it dependency-free, run `node test.js`, and update both READMEs.
