<img src="docs/img/logo.svg" width="96" alt="turkce-tetik logo">

# turkce-tetik

**A std-only Rust binary & zero-dependency Node.js hook that routes Turkish prompts to the right agent skill. Works with Claude Code, Codex, Gemini CLI, Antigravity, Hermes, Qwen Code, Factory Droid and Windsurf/Devin.**

[![Release](https://img.shields.io/github/v/release/vandrak/turkce-tetik)](https://github.com/vandrak/turkce-tetik/releases) [![Rust CI](https://github.com/vandrak/turkce-tetik/actions/workflows/rust.yml/badge.svg)](https://github.com/vandrak/turkce-tetik/actions/workflows/rust.yml) [![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE) ![Rust std-only](https://img.shields.io/badge/rust-std--only-DEA584) ![Node 18+](https://img.shields.io/badge/node-18%2B-339933) ![Zero dependencies](https://img.shields.io/badge/dependencies-0-brightgreen) ![No network calls](https://img.shields.io/badge/network%20calls-none-brightgreen)

[Türkçe](README.md)

Skill descriptions are usually written in English, so a Turkish prompt may not select the right one. This hook compares your prompt with Turkish trigger phrases you define and tells the agent which `SKILL.md` to read. It strips Turkish suffixes with vowel harmony and consonant softening in mind (kitabı matches kitap, kalemler matches kalem). With no match it adds nothing. No network or model calls.

**Rust-first:** `turkce-tetik-rs` (`v0.6.0`) is std-only, 0 dependencies, `159/159` Node parity; cold start `68.96 -> 15.68 ms` (4.40x), peak memory `63.91 -> 3.17 MiB` (20.2x). The Node.js hook remains as an equivalent alternative.

![Flow: the prompt is matched locally and up to 3 SKILL.md paths are returned](docs/img/overview.en.svg)

## Try it in 10 seconds

No install, and your real skill index is not touched (Rust ≥ 1.85):

```bash
git clone https://github.com/vandrak/turkce-tetik && cd turkce-tetik
cargo run --quiet --manifest-path rust/Cargo.toml -- "şu metni sadeleştirir misin"
```

```text
Türkçe tetik eşleşmesi. İstek bu işe uyuyorsa ilgili skill'i kullan: ...
- ornek-sadelestir → .../examples/skills/ornek-sadelestir/SKILL.md
```

`cargo run --quiet --manifest-path rust/Cargo.toml -- "bugün hava nasıl"` finds no match and adds nothing: the hook only speaks when there is work for a skill.

<details>
<summary>Node.js alternative</summary>

```bash
node examples/dene.js "şu metni sadeleştirir misin"
```
</details>

## Install (Rust-first)

### Rust binary (primary, `turkce-tetik-rs` v0.6.0)

No external crates, no network calls; `159/159` differential parity with the Node hook.

```bash
cd rust
cargo build --release --locked
# Windows: target\release\turkce-tetik-rs.exe
# Linux:   target/release/turkce-tetik-rs
echo '{"prompt":"metni sadeleştir"}' | ./target/release/turkce-tetik-rs --ortam claude
```

Static binaries are on the `v0.6.0` [Releases](https://github.com/vandrak/turkce-tetik/releases) page (Windows `x86_64-pc-windows-msvc`, Linux `x86_64-unknown-linux-musl`, with `SHA256SUMS.txt`).

Manual test:

```bash
./target/release/turkce-tetik-rs "şu metni anlamını bozmadan sadeleştir"
echo '{"prompt":"metni sadeleştir"}' | ./target/release/turkce-tetik-rs --ortam gemini
```

### Node.js hook (alternative)

Requires Node.js 18+, nothing else.

```text
/plugin marketplace add vandrak/turkce-tetik
/plugin install turkce-tetik@turkce-tetik
```

The plugin rebuilds the skill index at every session start. Index and triggers live in the plugin data folder and survive updates.

Other agents: `kur.js`

```bash
git clone https://github.com/vandrak/turkce-tetik ~/.turkce-tetik-kod
cd ~/.turkce-tetik-kod
node kur.js                       # finds installed agents, shows what it would add (touches nothing)
node kur.js --ortam codex --yaz   # writes the config, backing it up to .bak-turkce-tetik first
```

`kur.js` never adds the same hook twice. It does not write to commented (non-plain-JSON) files or YAML; it prints the snippet instead.

| Agent | Hook | Config | Status |
|---|---|---|---|
| Claude Code | `UserPromptSubmit` | plugin or `~/.claude/settings.json` (via `--ortam claude`) | hook format and plugin hooks verified by tests; 0.3 plugin install not run |
| Codex CLI | `UserPromptSubmit` | `~/.codex/hooks.json` (approve once with `/hooks`) | per docs, untested |
| Gemini CLI | `BeforeAgent` | `~/.gemini/settings.json` | per docs, untested |
| Antigravity (agy) | `PreInvocation` | `~/.gemini/config/hooks.json` | per docs, untested |
| Hermes Agent | `pre_llm_call` | `~/.hermes/config.yaml` (snippet added by hand) | per docs, untested |
| Qwen Code | `UserPromptSubmit` | `~/.qwen/settings.json` | per docs, untested |
| Factory Droid | `UserPromptSubmit` | `~/.factory/settings.json` | per docs, untested |
| Windsurf / Devin | `UserPromptSubmit` | Devin user `config.json` | per docs, untested |
| OpenCode, Amp, Cline, Kilo | TypeScript plugin API | `node kur.js --agents-md` block | instructions file only |
| Cursor, GitHub Copilot, Goose | Hook cannot inject context | `node kur.js --agents-md` block | instructions file only |

"Per docs" rows follow each agent's December 2026 hook format and are checked against that format in tests; this release was not run inside those agents themselves. Hook formats come from each agent's official docs. Please open an issue if something breaks.

For agents without a hook, append the output of `node kur.js --agents-md` to your `AGENTS.md`. The agent runs `cli.js` itself to ask which skill fits a Turkish task. This is less reliable than a hook because it depends on the agent choosing to run the command.

### Install with your AI agent

Paste this into your agent as is:

```text
Install the turkce-tetik prompt hook from https://github.com/vandrak/turkce-tetik on this machine (Rust-first).
1. Rust binary (primary): clone the repo, run `cd rust && cargo build --release --locked`;
   wire the binary as `./target/release/turkce-tetik-rs --ortam <agent>` (claude|codex|gemini|antigravity|hermes|devin|qwen|droid). Requires Rust ≥ 1.85.
2. Node.js alternative (18+): if Claude Code, run `claude plugin marketplace add vandrak/turkce-tetik` and
   `claude plugin install turkce-tetik@turkce-tetik`; otherwise run `node kur.js`, show me the output, and after I approve
   install with `node kur.js --ortam <agent> --yaz` (codex, gemini, antigravity, qwen, droid, devin).
3. Verify: `turkce-tetik-rs "metni sadeleştir"` (or `node cli.js "metni sadeleştir"`) prints the match; empty output is fine.
4. Tell me what you wrote where and the paths of the backup files.
```

Summary for agents: [llms.txt](llms.txt).

## Triggers

Triggers come from two places and are merged:

**1. The skill itself.** A skill author can list Turkish triggers in the `metadata` field of the `SKILL.md` front matter, separated by `;`. The field is part of the Agent Skills standard; other agents ignore it, so the skill works the same everywhere.

```yaml
---
name: turkcelint
description: ...
metadata:
  turkce-tetik: "metni sadeleştir; çeviri kokuyor; doğal türkçe yap"
---
```

**2. Your file.** Put your own phrases in `triggers.json` in the data folder (`~/.turkce-tetik/`, or the plugin data folder in Claude Code). Without it, `triggers.example.json` is used. These phrases are added to the skill's own triggers; they never remove them.

```json
{
  "code-review": { "tetik": ["kodu gözden geçir", "diff kontrol et"], "nasil": "review the changes, then summarise" },
  "turkcelint": ["şu yazıyı toparla"]
}
```

When a new skill is added to a skills folder or `triggers.json` changes, the index rebuilds itself on the next prompt. If you edited an existing `SKILL.md`, run `node build.js`.

`build.js` scans `~/.agents/skills` (the shared path) and the `skills` folders under `~/.claude`, `~/.codex`, `~/.gemini` (+ `config`, `antigravity`), `~/.config/opencode`, `~/.hermes` (including category subfolders), `~/.cursor`, `~/.copilot`, `~/.qwen`, `~/.factory`, `~/.kiro`, `~/.config/devin`, `~/.cline`, `~/.roo`, `~/.kilo`, `~/.config/agents`, plus skills shipped with Claude Code plugins. Add folders with `TURKCE_TETIK_DIZINLER` (path-separator list) or `node build.js <folder>`.

## How it matches

- Turkish characters and their ASCII forms count as the same.
- Words match in their inflected forms, in any order. Suffix stripping checks vowel harmony (`kalemler` maps to kalem, `kalemlar` does not) and knows consonant softening (`kitabı` maps to kitap, `kanadı` to kanat). Short stems do not match look-alikes: `kodak` does not fire a `kod` trigger.
- A multi-word trigger scores 7 when all its words are present and 4 when at least two thirds are. Single-word triggers work too.
- Words that appear in many skills' triggers are dropped as non-distinctive when the index is built.
- Writing `skill: name` in the prompt puts that skill first.
- Skill name and description also count. Up to 3 suggestions above the threshold, in score order; anything below half the leader's score is dropped.
- Skips `/` commands, system text starting with `<`, and prompts over 600 characters.
- In Antigravity the hook runs before every model call; the suggestion is added once per prompt.

The injected text is agent-neutral: it tells the agent to call the skill with its own tool or read the `SKILL.md` and follow it.

## Confidence and threshold

Each suggestion ends with a confidence label based on its score: `[güven: yüksek]` (high, 15 and up), `orta` (medium, 10 and up), `düşük` (low). The default threshold is 7. If too many suggestions appear, raise it with `TURKCE_TETIK_ESIK=10`; fewer suggestions remain, but surer ones.

## Why this skill? (`--acikla`)

To see why a prompt suggests a skill, or why it does not:

```bash
node cli.js --acikla "commit mesajını yazar mısın"
```

It lists the five best-scoring skills with the source of every point (trigger, name, description), including those below the threshold. It only reads; matching is unchanged.

![Terminal output of --acikla and --yanlis](docs/img/demo.svg)

## Fixing a wrong match

If a prompt went to the wrong skill:

```bash
node cli.js --yanlis ornek-commit "commit mesajını yazar mısın"
```

The distinctive words of the prompt are written to `yanlis.json` in the data folder as a negative phrase for that skill (last 50 per skill). A prompt containing all of those words no longer suggests the skill. The prompt text is stored only when you run this command, and only locally.

## Negative triggers

To keep a skill from being suggested when certain words are present, add negative phrases. In the skill's own `SKILL.md` front matter:

```yaml
metadata:
  turkce-tetik: "rapor hazırla"
  turkce-tetik-olumsuz: "taslak; deneme"
```

or in `triggers.json`:

```json
{ "rapor": { "tetik": ["rapor hazırla"], "olumsuz": ["taslak"] } }
```

If every word of a phrase (in any inflected form) is in the prompt, the skill is dropped.

## Rust port (`turkce-tetik-rs`)

For environments without Node.js, `rust/` holds a std-only Rust port: no external crates, no network calls, exact differential parity with the Node hook (`rust/tests/differential.js`, 159/159 cases). Because it uses `edition = "2024"`, building requires **Rust ≥ 1.85**.

```bash
cd rust
cargo build --release --locked
# Windows: target\release\turkce-tetik-rs.exe
# Linux:   target/release/turkce-tetik-rs
echo '{"prompt":"metni sadeleştir"}' | ./target/release/turkce-tetik-rs --ortam claude
```

Static binaries are downloadable from the `v0.6.0` Releases page: Windows (`+crt-static`, `x86_64-pc-windows-msvc`) and Linux (`x86_64-unknown-linux-musl`), with `SHA256SUMS.txt`. `TURKCE_TETIK_HOME` and `TURKCE_TETIK_ESIK` work the same as in the Node version.

![Node.js vs Rust cold start and peak memory](docs/img/benchmark-rust.svg)

## Speed

It runs once per prompt and makes no network calls. In this repository's test, with 1,000 skills and 5 triggers each, a prompt took roughly 75 to 95 ms on a development machine; installs with a few hundred skills or fewer are well below that. The test limit is 400 ms to tolerate slow CI machines. In `rust/tests/benchmark.ps1 -Runs 25`, Node 18+ → Rust cold-start median was **68.96 → 15.68 ms (4.40x)** and peak memory **63.91 → 3.17 MiB (20.2x)**; release binary **394 KB**.

## Privacy

No network calls, no model calls. By default your prompts are not stored.

Optional: with `TURKCE_TETIK_KACAN=1`, prompts that matched nothing are written to `kacan.log` in the data folder (last 300 lines, cut at 150 characters) so you can see which phrases need triggers. Prompts that look like keys, passwords, emails or long random strings are skipped. The filter is not perfect; do not enable it where you type secrets.

## Limits

- Rule-based; it does not understand meaning. Irrelevant suggestions can appear; `--acikla` shows why and `--yanlis` silences that prompt.
- Suffix stripping covers common suffixes. Vowel-harmony exceptions (`saatler`, `rollerin`) may miss; add the inflected form to the trigger.
- English-only skills without Turkish triggers rarely match a Turkish prompt.
- Outside Claude Code it is tested only against the documented hook format.

## FAQ

**Does it run the skill itself?** No. It adds up to 3 `SKILL.md` paths to the context; the agent decides.

**Does it cost tokens with no match?** No. It writes nothing.

**Can a hook error block my prompt?** No. Errors go to stderr and the hook exits 0 with no output.

**Upgrading from 0.4?** Nothing to do. Matching now uses suffix stripping: fewer hits on short stems, more on inflected verbs and softened stems. If you see an unexpected suggestion, run `--acikla`.

**Upgrading from 0.3?** Nothing to do. `triggers.example.json` no longer has a turkcelint line, because turkcelint 0.3.2 and later carries its own triggers. With an older turkcelint, add the phrases to your `triggers.json`.

**Upgrading from 0.2?** Nothing to do for the Claude Code plugin. For manual installs the index now lives in `~/.turkce-tetik/`; move your old `triggers.json` there. `hook.js` keeps working.

**Tests:** `node --test test.js`

## Contributing

If you ran it on an agent marked "not tested", or a prompt went to the wrong skill, fill in one of the [issue forms](https://github.com/vandrak/turkce-tetik/issues/new/choose). To give your own skill Turkish triggers, add `metadata: turkce-tetik: "phrase; phrase"` to its SKILL.md. For code, see [CONTRIBUTING.md](CONTRIBUTING.md) and [AGENTS.md](AGENTS.md).

## Related projects

- [turkcelint](https://github.com/vandrak/turkcelint): a skill that simplifies Turkish text and checks with a script that the meaning survived. It carries its own Turkish triggers in its `SKILL.md`. Install both for the same agent and nothing else is needed: for a request like "metni sadeleştir", turkce-tetik suggests turkcelint and the agent decides whether to use it. Each also works alone: turkce-tetik routes any other skill, and turkcelint is a standalone skill and command-line tool.
- [2gb-vram-llm-orchestrator](https://github.com/vandrak/2gb-vram-llm-orchestrator): local models on low VRAM. turkce-tetik makes no model calls, so it adds no per-prompt load on such machines.
- [hata-hafizasi-agent-memory](https://github.com/vandrak/hata-hafizasi-agent-memory): Local error memory for agents: records error, root cause and fix, shows them when the error returns.
- [oturum-devir-agent-handoff](https://github.com/vandrak/oturum-devir-agent-handoff): Lets another session or agent tool pick up where one stopped, through HANDOFF.md.
- [t3-orkestra-multi-agent](https://github.com/vandrak/t3-orkestra-multi-agent): Cost-aware multi-agent orchestration: delegation rules, fallback chains, plan check, worktree lanes.
- [skill-evrim-agent-skills](https://github.com/vandrak/skill-evrim-agent-skills): Drafts SKILL.md from evidence, lints it against the spec, secrets and links, and packs a versioned zip.
- [bayt-kanitli-re-reverse-engineering](https://github.com/vandrak/bayt-kanitli-re-reverse-engineering): Verifies agents' reverse-engineering claims (offsets, structs, checksums) against the file's bytes.
- [kisa-video-kurgu-ffmpeg-shorts](https://github.com/vandrak/kisa-video-kurgu-ffmpeg-shorts): Skill and CLI that edit vertical shorts (Shorts, Reels) with ffmpeg, no GPU needed.

## Author

Built by [Süleyman Arif Gürü](https://www.sektorpostasi.com/yazarlar/suleyman-arif-guru/), a digital marketing and SEO specialist. He writes about Turkish SEO, AI search and measurement on [Sektör Postası](https://www.sektorpostasi.com/); more tools at [github.com/vandrak](https://github.com/vandrak).

## License

[MIT License](LICENSE) © 2026 vandrak. You may use, modify and distribute the code, including commercially, as long as the copyright and license notice are kept. The software is provided "as is", without warranty.
