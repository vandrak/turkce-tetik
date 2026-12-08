<img src="docs/img/logo.svg" width="96" alt="turkce-tetik logo">

# turkce-tetik

**A dependency-free UserPromptSubmit hook that routes Turkish prompts to the right agent skill.**

[Türkçe](README.md)

Skill descriptions are usually written in English, so a Turkish prompt may not select the right one. This hook compares your prompt with Turkish trigger phrases you define and tells the agent which `SKILL.md` to read. With no match it adds nothing.

![Flow: the prompt is matched locally and up to 3 SKILL.md paths are returned](docs/img/overview.svg)

## Install

### Claude Code plugin (recommended)

```text
/plugin install turkce-tetik --marketplace vandrak/turkce-tetik
```

Answer `y` to add the marketplace, then pick a scope. Requires Node.js 18+.

At every session start the plugin rescans `~/.claude/skills`, `~/.agents/skills` and plugin-provided skills. The index and your trigger file live in the plugin's data folder (`~/.claude/plugins/data/` altındaki `turkce-tetik` klasörü), which survives updates. Put your own phrases there as `triggers.json` (format: `triggers.example.json`); they apply from the next session.

### Manual install

```bash
git clone https://github.com/vandrak/turkce-tetik ~/.claude/turkce-tetik
cd ~/.claude/turkce-tetik
cp triggers.example.json triggers.json
node build.js
```

Add to `~/.claude/settings.json`:

```json
{
  "hooks": {
    "UserPromptSubmit": [
      { "hooks": [{ "type": "command", "command": "node \"$HOME/.claude/turkce-tetik/hook.js\"" }] }
    ]
  }
}
```

Run `node build.js` again after changing skills or triggers.

On Windows, if `$HOME` is not expanded, use the full path to `hook.js`.

## How it matches

- Turkish characters and their ASCII forms are treated as equal.
- Trigger words still match when suffixed.
- Skill name and description also score. At most 3 suggestions.

## Privacy

No network calls, no model calls, prompts are never stored.

## Limits

Rule based: it does not understand meaning and can suggest irrelevant skills. Written for the Claude Code hook format; other tools are untested.

## FAQ

**Does it execute skills automatically?**
No. It adds up to 3 matching `SKILL.md` paths to `additionalContext`; the agent decides.

**Does it consume tokens when nothing matches?**
No. On no match, `/` commands, `<` system blocks or prompts over 600 characters it outputs nothing.

**Is prompt data sent anywhere?**
No. It runs locally on Node.js 18+ with no network calls and no logging.

## License

MIT
