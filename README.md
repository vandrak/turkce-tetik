<img src="docs/img/logo.svg" width="96" alt="turkce-tetik logo">

# turkce-tetik

**Türkçe istemleri eşleşen `SKILL.md` dosyalarına yönlendiren, bağımlılıksız Claude Code `UserPromptSubmit` hook'u.**
*A dependency-free Claude Code UserPromptSubmit hook that routes Turkish prompts to matching `SKILL.md` files.*

[English](README.en.md)

Ajan skill açıklamaları çoğunlukla İngilizce olduğu için Türkçe istekte doğru skill seçilmeyebilir. `turkce-tetik`, tanımladığınız Türkçe tetik ifadelerini karakter katlama ve basit kök/ek payıyla yerelde eşleştirir. Yalnız eşleşme olduğunda ilgili `SKILL.md` yolunu ajana bildirir. Eşleşme yoksa hiçbir çıktı üretmez; ağ veya model çağrısı yapmaz.

![Akış: istem yerelde eşleşir, en çok 3 SKILL.md yolu döner](docs/img/overview.svg)

## Kurulum

### Claude Code eklentisi (önerilen)

```text
/plugin install turkce-tetik --marketplace vandrak/turkce-tetik
```

Pazar yerini eklemek için `y`, sonra kapsamı seçin. Node.js 18 veya üstü gerekir.

Eklenti her oturum açılışında `~/.claude/skills`, `~/.agents/skills` ve eklentilerle gelen skill'leri tarayıp dizini yeniler. Dizin ve tetik dosyası eklentinin veri klasöründe durur (`~/.claude/plugins/data/` altındaki `turkce-tetik` klasörü), güncellemede silinmez. Kendi tetiklerinizi oraya `triggers.json` olarak yazın (biçim: `triggers.example.json`); bir sonraki oturumda geçerli olur.

### Elle kurulum

```bash
git clone https://github.com/vandrak/turkce-tetik ~/.claude/turkce-tetik
cd ~/.claude/turkce-tetik
cp triggers.example.json triggers.json   # kendi ifadelerinizi yazın
node build.js                            # ~/.claude/skills, ~/.agents/skills ve eklenti skill'leri taranır
```

`~/.claude/settings.json` dosyasına ekleyin:

```json
{
  "hooks": {
    "UserPromptSubmit": [
      { "hooks": [{ "type": "command", "command": "node \"$HOME/.claude/turkce-tetik/hook.js\"" }] }
    ]
  }
}
```

Windows'ta `$HOME` genişlemezse tam yolu yazın: `node "C:/Users/<kullanıcı>/.claude/turkce-tetik/hook.js"`.

Dosyada `hooks` bölümü varsa yalnız `UserPromptSubmit` girdisini ekleyin. Skill veya tetik değişince `node build.js` komutunu yeniden çalıştırın.

## Nasıl eşleştirir

- Türkçe karakterli ve karaktersiz yazım aynı sayılır.
- Tetik ifadesinin sözcükleri ek alsa da kökten eşleşir.
- Skill adı ve açıklaması da puana katılır.
- En çok 3 öneri verir.
- `/` komutlarını, `<` ile başlayan sistem metinlerini ve 600 karakterden uzun istemleri atlar.

## Gizlilik

Ağ çağrısı yapmaz, model çağırmaz, istemlerinizi kaydetmez.

## Sınırlar

- Kural tabanlıdır, anlamı kavramaz. İlgisiz öneri çıkabilir.
- Tetik yazmadığınız İngilizce skill'ler Türkçe istemde çoğunlukla eşleşmez.
- Claude Code hook biçimiyle yazıldı. Diğer araçlarda denenmedi.

## Sık Sorulan Sorular

**turkce-tetik skill'i kendisi mi çalıştırır?**
Hayır. Eşleşen en fazla 3 `SKILL.md` yolunu bağlama ekler. Uygulamaya ajan karar verir.

**Eşleşme olmadığında token harcar mı?**
Hayır. Boş döner. `/` komutlarını, `<` ile başlayan sistem metinlerini ve 600 karakterden uzun istemleri atlar.

**İstemlerim kaydedilir mi veya internete gider mi?**
Hayır. Yerel Node.js (18+) ile çalışır; ağ çağrısı, model çağrısı veya günlük kaydı yapmaz.

**Claude Code dışında çalışır mı?**
Claude Code `UserPromptSubmit` biçimiyle yazıldı. Diğer araçlarda denenmedi.

**Test nasıl çalıştırılır?**
`node --test test.js`

## Lisans

MIT
