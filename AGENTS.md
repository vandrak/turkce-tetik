# AGENTS.md

Bu dosya bu depoda **değişiklik yapan** ajanlar ve katkıcılar içindir. `node kur.js --agents-md` komutunun ürettiği, kullanıcıların kendi AGENTS.md dosyasına eklediği blok bu değildir. turkce-tetik'i kullanmak için [README.md](README.md) yeterli.

## Yapı

- `cli.js`: tek giriş noktası. `ORTAMLAR` tablosu her ajanın istem alanını ve çıktı biçimini tutar. Kanca hiçbir zaman istemi engellemez: hata stderr'e, çıkış kodu 0.
- `build.js`: skill klasörlerini tarar, `index.json` üretir. `ORTAM_KLASORLERI` bilinen kullanıcı düzeyi skill yollarıdır. `dizinEski` dizinin yenilenmesi gerekip gerekmediğine karar verir.
- `tetik.js`: eşleştirme, puanlama, güven düzeyi, `--acikla` ve `yanlis.json`. `normalize.js`: Türkçe karakter katlama. `ek.js`: ünlü uyumu ve ünsüz yumuşamasına bakan ek soyma.
- `kur.js`: ajan yapılandırmalarına kanca ekler. `--yaz` verilmezse dosyaya dokunmaz; yazmadan önce `.bak-turkce-tetik` yedeği alır; yorumlu JSON ve YAML'a yazmaz.
- `hook.js`, `hooks/hooks.json`: Claude Code eklenti kancaları.
- `examples/`: `dene.js` ve iki örnek skill. Kullanıcının dizinine dokunmadan deneme içindir.
- `test.js`: Node'un yerleşik test koşucusu.

## Komutlar

```bash
node test.js                                   # bütün testler
node examples/dene.js "metni sadeleştir"       # kurulumsuz deneme
node cli.js "istem"                            # gerçek dizinle elle deneme
```

## Kurallar

- Bağımlılık eklemeyin; Node 18 ile çalışmalı.
- Eşleşme yoksa çıktı boş kalır. Ağ çağrısı yapmayın, istemi kaydetmeyin (`TURKCE_TETIK_KACAN=1` ile açılan günlük dışında).
- Yeni bir ajan ortamı eklerken: `cli.js` `ORTAMLAR`, `kur.js`, `build.js` `ORTAM_KLASORLERI`, README'deki iki tablo ve `test.js`'e o ortamın kanca biçimini denetleyen bir test. Kanca biçiminin kaynağını (ortamın resmi belgesi) çekme isteğinde verin.
- Sürüm üç yerde aynı tutulur: `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`, `CHANGELOG.md`.
- `README.md` (Türkçe) ve `README.en.md` (İngilizce) birlikte güncellenir.
