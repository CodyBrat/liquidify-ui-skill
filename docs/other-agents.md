# Using /liquidify with other AI coding agents

The install that works for Cursor, Codex, Copilot, Gemini CLI, opencode, and anything else the
[skills CLI](https://github.com/vercel-labs/skills) supports:

```bash
npx skills add https://github.com/CodyBrat/liquidify-ui-skill --skill liquidify
```

Add `-g` to install it for every project. Codex and Claude Code can also install it as a plugin;
see the [README](../README.md).

## If your agent has no skill installer

### Paste into custom instructions

Paste the full contents of [`skills/liquidify/SKILL.md`](../skills/liquidify/SKILL.md). The
skill reads its `references/` files as it goes, so give the agent access to those too: paste
them, or keep the folder in the project and point at it.

### Point at the file

If the agent can load instructions from a path:

```text
path/to/skills/liquidify/SKILL.md
```

### Copy the folder

```bash
cp -R skills/liquidify/ ~/.your-agent/skills/liquidify/
```

## Google Antigravity

Antigravity discovers skills without pasting them:

- Project: `skills/liquidify/` is already linked at `.agents/skills/liquidify/`.
- Global: copy `skills/liquidify/` to `~/.gemini/config/skills/liquidify/`.
