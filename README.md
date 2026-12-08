<img src="docs/img/logo.svg" width="96" alt="turkce-tetik logo">

# turkce-tetik

**Türkçe istemleri eşleşen `SKILL.md` dosyalarına yönlendiren, bağımlılıksız istem kancası. Claude Code, Codex, Gemini CLI, Antigravity, Hermes, Qwen Code, Factory Droid ve Windsurf/Devin ile çalışır.**
*A dependency-free prompt hook that routes Turkish prompts to matching `SKILL.md` files, for Claude Code, Codex, Gemini CLI, Antigravity, Hermes and more.*

[English](README.en.md)

Ajan skill açıklamaları çoğunlukla İngilizce olduğu için Türkçe istekte doğru skill seçilmeyebilir. `turkce-tetik`, tanımladığınız Türkçe tetik ifadelerini karakter katlama ve basit kök/ek payıyla yerelde eşleştirir. Yalnız eşleşme olduğunda ilgili `SKILL.md` yolunu ajana bildirir. Eşleşme yoksa hiçbir çıktı üretmez; ağ veya model çağrısı yapmaz.

![Akış: istem yerelde eşleşir, en çok 3 SKILL.md yolu döner](docs/img/overview.svg)

## Kurulum

Node.js 18 veya üstü gerekir, başka bağımlılık yok.

### Claude Code eklentisi

```text
/plugin marketplace add vandrak/turkce-tetik
/plugin install turkce-tetik@turkce-tetik
```

Eklenti her oturum açılışında skill dizinini yeniler. Dizin ve tetik dosyası eklentinin veri klasöründe durur (`~/.claude/plugins/data/` altında), güncellemede silinmez.

### Diğer ortamlar: `kur.js`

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

"Belgelere göre" satırları ortamların Aralık 2026 belgelerindeki kanca biçimine göre yazıldı ve testlerde o biçimle denetleniyor; bu sürümde o ortamların kendisinde çalıştırılmadı. Sorun görürseniz issue açın.

Kancası olmayan ortamlarda `node kur.js --agents-md` çıktısını `AGENTS.md` dosyanıza ekleyin. Ajan, Türkçe bir işte hangi skill'in uyduğunu sormak için `cli.js`'yi kendisi çalıştırır. Bu yol kanca kadar güvenilir değildir, çünkü ajanın komutu çalıştırmayı seçmesine bağlıdır.

### Elle deneme

```bash
node cli.js "şu metni anlamını bozmadan sadeleştir"
echo '{"prompt":"metni sadeleştir"}' | node cli.js --ortam gemini
```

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
- Tetik ifadesinin sözcükleri ek alsa da kökten, sırasız eşleşir. Çok sözcüklü tetiğin en az üçte ikisi tutarsa kısmi puan verir.
- Tek sözcüklü tetikler de çalışır; uzun köklerde ekli hâl tutar.
- Pek çok skill'in tetiğinde geçen sözcükler ayırt edici sayılmaz (dizin kurulurken kendiliğinden ayıklanır).
- İstemde `skill: ad` yazarsanız o skill öne alınır.
- Skill adı ve açıklaması da puana katılır. En çok 3 öneri verir.
- `/` komutlarını, `<` ile başlayan sistem metinlerini ve 600 karakterden uzun istemleri atlar.
- Antigravity'de kanca her model çağrısından önce çalışır; aynı istem için öneri bir kez eklenir.

Eklenen metin ortamdan bağımsızdır: ajana skill'i kendi aracıyla çağırmasını ya da `SKILL.md` dosyasını okuyup uygulamasını söyler.

## Gizlilik

Ağ çağrısı yapmaz, model çağırmaz. Varsayılan olarak istemlerinizi kaydetmez.

İsteğe bağlı: `TURKCE_TETIK_KACAN=1` ortam değişkeniyle, eşleşme bulunamayan istemler veri klasöründeki `kacan.log` dosyasına yazılır (son 300 satır, 150 karakterle kesilmiş). Böylece hangi ifadelere tetik eklemeniz gerektiğini görürsünüz. Anahtar, parola, e-posta ya da uzun rastgele dizgeye benzeyen istemler yazılmaz. Bu süzgeç kusursuz değildir; gizli bilgi yazdığınız ortamlarda açmayın.

## Sınırlar

- Kural tabanlıdır, anlamı kavramaz. İlgisiz öneri çıkabilir.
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

**Test nasıl çalıştırılır?**
`node --test test.js`

## İlgili projeler

- [turkcelint](https://github.com/vandrak/turkcelint): Türkçe metni sadeleştirip anlam kaybını betikle denetleyen skill. Türkçe tetiklerini kendi `SKILL.md`'sinde taşır. İkisini aynı ajana kurmanız yeterli, ek ayar gerekmez: "metni sadeleştir" gibi bir istekte turkce-tetik turkcelint'i önerir, kullanıp kullanmamaya ajan karar verir. Ayrı ayrı da çalışırlar: turkce-tetik başka skill'leri yönlendirir, turkcelint tek başına bir skill ve komut satırı aracıdır.
- [2gb-vram-llm-orchestrator](https://github.com/vandrak/2gb-vram-llm-orchestrator): düşük VRAM'de yerel model kurulumu. turkce-tetik model çağırmadığı için böyle makinelerde istem başına ek yük getirmez.

## Teşekkür

0.3'teki ifade/kök eşleştirme, ayırt edici olmayan sözcük ayıklama ve kaçan istem günlüğü, yazarın kişisel kurulumunda kullanılan bir yönlendiriciden genelleştirildi. Ortam kanca biçimleri her ortamın resmi belgelerinden alındı.

## Lisans

[MIT Lisansı](LICENSE) © 2026 vandrak. Kodu ticari projeler dahil özgürce kullanabilir, değiştirebilir ve dağıtabilirsiniz; telif ve lisans bildirimini korumanız yeterli. Yazılım "olduğu gibi", garantisiz sunulur.
