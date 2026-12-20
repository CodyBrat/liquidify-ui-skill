# liquidify-ui-skill

Claude Code skills, one folder each.

| Skill | What it does |
|---|---|
| [liquid-glass-theme](liquid-glass-theme/SKILL.md) | Gives any React app (Next.js, Vite, React Router/Remix, Astro) a refracting Liquid Glass theme: the component library, a colour theme with a tint for each role, every control converted, and fixes for the usual rendering bugs |

## Install

Into one project (`.claude/skills/` there) or for every project (`~/.claude/skills/`):

```bash
git clone https://github.com/CodyBrat/liquidify-ui-skill.git
cp -R liquidify-ui-skill/liquid-glass-theme ~/.claude/skills/
```

Or with the skills CLI:

```bash
npx skills add https://github.com/CodyBrat/liquidify-ui-skill --skill liquid-glass-theme
```

Then ask Claude for "the glass theme" or to "use the liquid-glass-theme skill". It also picks the skill up when a request matches its description.
