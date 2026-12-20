# claude-skills

Claude Code skills, one folder each.

| Skill | What it does |
|---|---|
| [liquid-glass-nextjs](liquid-glass-nextjs/SKILL.md) | Adds the Liquid Glass UI components to a Next.js site with its own CSS, converts controls to glass, and fixes the usual rendering bugs |

## Install

Into one project (`.claude/skills/` there) or for every project (`~/.claude/skills/`):

```bash
git clone https://github.com/CodyBrat/claude-skills.git
cp -R claude-skills/liquid-glass-nextjs ~/.claude/skills/
```

Or with the skills CLI:

```bash
npx skills add https://github.com/CodyBrat/claude-skills --skill liquid-glass-nextjs
```

Claude picks a skill up automatically when a request matches its description.
